// Test de integración: levanta la app real contra la base de pruebas y recorre
// el login, los permisos por rol y el caso de uso "Usuario arma comida".
// Necesita DATABASE_URL_TEST en el .env (una base vacía que se puede borrar).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { iniciarOrm, cerrarOrm } from '../src/shared/db/orm.js';
import { conContexto } from '../src/shared/db/con-contexto.js';
import { crearApp } from '../src/app.js';
import { crearUsuario } from '../src/modules/usuario/usuario.service.js';
import { NivelActividad, Rol, Sexo } from '../src/modules/usuario/usuario.entity.js';
import { hoyIso } from '../src/shared/fechas.js';

let app: Express;
const persona = {
  nombres: 'Ana',
  apellido: 'Prueba',
  sexo: Sexo.FEMENINO,
  nivelActividad: NivelActividad.BAJO,
  peso: 60,
  altura: 165,
  fechaNacimiento: '1999-03-10',
};

async function login(email: string, contraseña: string): Promise<string> {
  const res = await request(app).post('/api/auth/login').send({ email, contraseña }).expect(200);
  return res.body.datos.token;
}

beforeAll(async () => {
  const orm = await iniciarOrm();
  // Base limpia y migraciones desde cero: así también se prueba que las migraciones andan.
  await orm.schema.dropSchema({ dropMigrationsTable: true });
  await orm.getMigrator().up();
  await conContexto(() => crearUsuario({ ...persona, email: 'admin@test.com', contraseña: 'Admin12345', rol: Rol.ADMIN }));
  app = crearApp();
});

afterAll(cerrarOrm);

describe('rutas protegidas', () => {
  it('sin token responde 401', async () => {
    await request(app).get('/api/comidas').expect(401);
  });

  it('con un token falso responde 401', async () => {
    await request(app).get('/api/comidas').set('Authorization', 'Bearer no-es-un-token').expect(401);
  });

  it('sin token no se puede cargar un alimento (401)', async () => {
    await request(app).post('/api/alimentos').send({}).expect(401);
  });

  it('un usuario común no puede crear alimentos (403) y un admin sí (201)', async () => {
    const registro = await request(app)
      .post('/api/auth/registro')
      .send({ ...persona, email: 'usuario@test.com', contraseña: 'Usuario12345' })
      .expect(201);
    expect(registro.body.datos.usuario.rol).toBe('usuario');
    expect(registro.body.datos.usuario).not.toHaveProperty('contraseña');

    const alimento = { nombre: 'Avena', marca: 'X', unidadMedida: 'g', kcalCada100g: 389, esVegetariano: true, esVegano: true, nutrientes: [] };
    const tokenUsuario = registro.body.datos.token;
    await request(app).post('/api/alimentos').set('Authorization', `Bearer ${tokenUsuario}`).send(alimento).expect(403);

    const tokenAdmin = await login('admin@test.com', 'Admin12345');
    await request(app).post('/api/alimentos').set('Authorization', `Bearer ${tokenAdmin}`).send(alimento).expect(201);
  });

  it('el registro público no permite crearse admin', async () => {
    const res = await request(app)
      .post('/api/auth/registro')
      .send({ ...persona, email: 'vivo@test.com', contraseña: 'Vivo123456', rol: 'admin' })
      .expect(201);
    expect(res.body.datos.usuario.rol).toBe('usuario');
  });
});

describe('alimentos sin cuenta', () => {
  it('cualquiera puede ver el listado, el detalle y los nutrientes, pero no los dados de baja', async () => {
    const listado = await request(app).get('/api/alimentos?nombre=avena').expect(200);
    expect(listado.body.datos.map((a: { nombre: string }) => a.nombre)).toEqual(['Avena']);
    await request(app).get(`/api/alimentos/${listado.body.datos[0].id}`).expect(200);
    await request(app).get('/api/nutrientes').expect(200);
    // Un token vencido o falso no rompe una ruta pública: se ve como visitante.
    await request(app).get('/api/alimentos').set('Authorization', 'Bearer no-es-un-token').expect(200);

    const tokenAdmin = await login('admin@test.com', 'Admin12345');
    const auth = { Authorization: `Bearer ${tokenAdmin}` };
    const viejo = await request(app)
      .post('/api/alimentos')
      .set(auth)
      .send({ nombre: 'Galletita vieja', marca: 'X', unidadMedida: 'g', kcalCada100g: 450, esVegetariano: true, esVegano: false, nutrientes: [] })
      .expect(201);
    const comidaQueLoUsa = await request(app)
      .post('/api/comidas')
      .set(auth)
      .send({ nombre: 'Merienda vieja', descripcion: '', alimentos: [{ alimentoId: viejo.body.datos.id, cantidadUnidad: 30 }] })
      .expect(201);
    await request(app).delete(`/api/alimentos/${viejo.body.datos.id}`).set(auth).expect(200);

    const visitante = await request(app).get('/api/alimentos?nombre=galletita&incluirInactivos=true').expect(200);
    expect(visitante.body.datos).toEqual([]);
    const admin = await request(app).get('/api/alimentos?nombre=galletita&incluirInactivos=true').set(auth).expect(200);
    expect(admin.body.datos).toHaveLength(1);
    await request(app).delete(`/api/comidas/${comidaQueLoUsa.body.datos.id}`).set(auth).expect(204);
  });
});

describe('caso de uso: usuario arma comida', () => {
  it('calcula las calorías y nadie más puede verla', async () => {
    const token = await login('usuario@test.com', 'Usuario12345');
    const alimentos = await request(app).get('/api/alimentos?nombre=avena').set('Authorization', `Bearer ${token}`).expect(200);
    const avenaId = alimentos.body.datos[0].id;

    const comida = await request(app)
      .post('/api/comidas')
      .set('Authorization', `Bearer ${token}`)
      .send({ nombre: 'Desayuno', descripcion: '', alimentos: [{ alimentoId: avenaId, cantidadUnidad: 50 }] })
      .expect(201);
    expect(comida.body.datos.calorias).toBe(195);

    const otro = await login('vivo@test.com', 'Vivo123456');
    await request(app).get(`/api/comidas/${comida.body.datos.id}`).set('Authorization', `Bearer ${otro}`).expect(404);
  });

  it('rechaza datos inválidos con 400', async () => {
    const token = await login('usuario@test.com', 'Usuario12345');
    const res = await request(app).post('/api/comidas').set('Authorization', `Bearer ${token}`).send({ nombre: '' }).expect(400);
    expect(res.body.detalles.length).toBeGreaterThan(0);
  });
});

describe('casos de uso: dieta y seguimiento', () => {
  it('arma una dieta para todos los días, la marca consumida y suma las calorías del día', async () => {
    const token = await login('usuario@test.com', 'Usuario12345');
    const comidas = await request(app).get('/api/comidas').set('Authorization', `Bearer ${token}`).expect(200);
    const comidaId = comidas.body.datos[0].id;

    const dieta = await request(app)
      .post('/api/dietas')
      .set('Authorization', `Bearer ${token}`)
      .send({ pesoObjetivo: 58, objetivoDieta: 'Bajar', comidas: [{ comidaId, diaSemana: 'todos', horario: '08:00' }] })
      .expect(201);
    expect(dieta.body.datos.cantidadComidas).toBe(7);
    await request(app).post(`/api/dietas/${dieta.body.datos.id}/seleccionar`).set('Authorization', `Bearer ${token}`).expect(200);

    // 2026-12-21 es lunes.
    const antes = await request(app).get('/api/seguimiento?fecha=2026-12-21').set('Authorization', `Bearer ${token}`).expect(200);
    expect(antes.body.datos.caloriasDiarias).toBe(195);
    const comidaDietaId = antes.body.datos.comidas[0].comidaDietaId;
    await request(app).put(`/api/seguimiento/${comidaDietaId}`).set('Authorization', `Bearer ${token}`).send({ consumida: true }).expect(200);
    const despues = await request(app).get('/api/seguimiento?fecha=2026-12-21').set('Authorization', `Bearer ${token}`).expect(200);
    expect(despues.body.datos.caloriasConsumidas).toBe(195);
    expect(despues.body.datos.porcentajeDeComidas).toBe(100);

    // Pantalla de inicio: dieta recién creada, 1 de 7 comidas marcadas y siempre hay una próxima comida.
    const inicio = await request(app).get('/api/inicio').set('Authorization', `Bearer ${token}`).expect(200);
    expect(inicio.body.datos.tieneDieta).toBe(true);
    expect(inicio.body.datos.dieta).toMatchObject({ semanasConLaDieta: 0, comidasMarcadasEnLaSemana: 1, comidasDeLaSemana: 7 });
    expect(inicio.body.datos.hoy.caloriasDiarias).toBe(195);
    expect(inicio.body.datos.proximaComida).toMatchObject({ horario: '08:00', calorias: 195 });
  });

  it('la pantalla de inicio sin dieta elegida avisa que no tiene dieta', async () => {
    const token = await login('vivo@test.com', 'Vivo123456');
    const inicio = await request(app).get('/api/inicio').set('Authorization', `Bearer ${token}`).expect(200);
    expect(inicio.body.datos).toMatchObject({ tieneDieta: false, dieta: null, proximaComida: null });
    expect(inicio.body.datos.hoy.comidas).toEqual([]);
    await request(app).get('/api/inicio').expect(401);
  });

  it('el admin puede borrar a un usuario que tiene comidas en una dieta', async () => {
    const tokenAdmin = await login('admin@test.com', 'Admin12345');
    const usuarios = await request(app).get('/api/usuarios?rol=usuario').set('Authorization', `Bearer ${tokenAdmin}`).expect(200);
    const id = usuarios.body.datos.find((u: { email: string }) => u.email === 'usuario@test.com').id;
    await request(app).delete(`/api/usuarios/${id}`).set('Authorization', `Bearer ${tokenAdmin}`).expect(204);
  });
});

describe('validaciones', () => {
  it('rechaza una contraseña sin mayúscula, minúscula y número', async () => {
    const res = await request(app)
      .post('/api/auth/registro')
      .send({ ...persona, email: 'debil@test.com', contraseña: 'solominusculas' })
      .expect(400);
    expect(res.body.detalles.some((d: { campo: string }) => d.campo === 'contraseña')).toBe(true);
  });

  it('no deja cambiar la contraseña por la misma', async () => {
    const token = await login('vivo@test.com', 'Vivo123456');
    await request(app)
      .put('/api/auth/contrasena')
      .set('Authorization', `Bearer ${token}`)
      .send({ contraseñaActual: 'Vivo123456', contraseñaNueva: 'Vivo123456' })
      .expect(400);
  });

  it('rechaza un peso menor a 20 kg', async () => {
    await request(app)
      .post('/api/auth/registro')
      .send({ ...persona, peso: 19, email: 'liviano@test.com', contraseña: 'Liviano123' })
      .expect(400);
  });

  it('rechaza calorías con decimales o que no son un número', async () => {
    const tokenAdmin = await login('admin@test.com', 'Admin12345');
    const base = { nombre: 'Pan', marca: 'X', unidadMedida: 'g', esVegetariano: true, esVegano: true, nutrientes: [] };
    await request(app).post('/api/alimentos').set('Authorization', `Bearer ${tokenAdmin}`).send({ ...base, kcalCada100g: 250.5 }).expect(400);
    await request(app).post('/api/alimentos').set('Authorization', `Bearer ${tokenAdmin}`).send({ ...base, kcalCada100g: 'abc' }).expect(400);
  });

  it('no deja poner más de 100 unidades de un alimento por unidad en una comida', async () => {
    const tokenAdmin = await login('admin@test.com', 'Admin12345');
    const huevo = await request(app)
      .post('/api/alimentos')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nombre: 'Huevo', marca: 'X', unidadMedida: 'unidad', kcalCada100g: 72, esVegetariano: true, esVegano: false, nutrientes: [] })
      .expect(201);
    const token = await login('vivo@test.com', 'Vivo123456');
    const comida = (cantidadUnidad: number) => ({ nombre: `Huevos ${cantidadUnidad}`, descripcion: '', alimentos: [{ alimentoId: huevo.body.datos.id, cantidadUnidad }] });
    await request(app).post('/api/comidas').set('Authorization', `Bearer ${token}`).send(comida(101)).expect(400);
    await request(app).post('/api/comidas').set('Authorization', `Bearer ${token}`).send(comida(100)).expect(201);
  });
});

describe('admin borra un nutriente que usan alimentos', () => {
  it('pide confirmación, muestra los alimentos y con la confirmación lo saca de todos y lo borra', async () => {
    const token = await login('admin@test.com', 'Admin12345');
    const auth = { Authorization: `Bearer ${token}` };
    const nutriente = await request(app).post('/api/nutrientes').set(auth).send({ nombre: 'Zinc', unidadMedida: 'mg', tipo: 'micro' }).expect(201);
    const zinc = nutriente.body.datos.id;
    const alimento = await request(app)
      .post('/api/alimentos')
      .set(auth)
      .send({ nombre: 'Garbanzos', marca: 'X', unidadMedida: 'g', kcalCada100g: 364, esVegetariano: true, esVegano: true, nutrientes: [{ nutrienteId: zinc, cantidadCada100g: 3.4 }] })
      .expect(201);

    await request(app).delete(`/api/nutrientes/${zinc}`).set(auth).expect(409);
    const usos = await request(app).get(`/api/nutrientes/${zinc}/alimentos`).set(auth).expect(200);
    expect(usos.body.datos.map((a: { nombre: string }) => a.nombre)).toEqual(['Garbanzos']);

    await request(app).delete(`/api/nutrientes/${zinc}?sacarDeAlimentos=true`).set(auth).expect(204);
    await request(app).get(`/api/nutrientes/${zinc}`).set(auth).expect(404);
    const detalle = await request(app).get(`/api/alimentos/${alimento.body.datos.id}`).set(auth).expect(200);
    expect(detalle.body.datos.nutrientes).toEqual([]);
  });
});

describe('zona horaria del cliente', () => {
  it('la fecha de creación de una dieta usa el día de la zona que manda el front', async () => {
    const token = await login('vivo@test.com', 'Vivo123456');
    const comidas = await request(app).get('/api/comidas').set('Authorization', `Bearer ${token}`).expect(200);
    const crear = (zona: string) =>
      request(app)
        .post('/api/dietas')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Zona-Horaria', zona)
        .send({ pesoObjetivo: 60, objetivoDieta: zona, comidas: [{ comidaId: comidas.body.datos[0].id, diaSemana: 'lunes', horario: '08:00' }] })
        .expect(201);
    // Kiritimati está en UTC+14 y Pago Pago en UTC-11: casi siempre tienen distinto día.
    const adelante = await crear('Pacific/Kiritimati');
    const atras = await crear('Pacific/Pago_Pago');
    expect(adelante.body.datos.fechaCreacion).toBe(hoyIso('Pacific/Kiritimati'));
    expect(atras.body.datos.fechaCreacion).toBe(hoyIso('Pacific/Pago_Pago'));
  });
});
