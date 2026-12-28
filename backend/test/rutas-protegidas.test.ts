// Test de integración: levanta la app real contra la base de pruebas (MySQL) y recorre
// el login, los permisos, los alimentos con sus tipos, las comidas, las dietas y el seguimiento.
// Necesita DATABASE_URL_TEST en el .env (una base vacía que se puede borrar).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { iniciarOrm, cerrarOrm, orm } from '../src/shared/db/orm.js';
import { conContexto } from '../src/shared/db/con-contexto.js';
import { crearApp } from '../src/app.js';
import { conRevision } from './revisar-respuestas.js';
import { crearUsuario } from '../src/modules/usuario/usuario.service.js';
import { NivelActividad, Sexo } from '../src/modules/usuario/usuario.entity.js';
import { ComidaDieta } from '../src/modules/dieta/comida-dieta.entity.js';
import { EstadoSeguimiento, SeguimientoDiario } from '../src/modules/seguimiento/seguimiento-diario.entity.js';
import { borrarSeguimientosViejos } from '../src/modules/seguimiento/seguimiento.service.js';
import { fechaHoraLocal, hoyIso, sumarDias } from '../src/shared/fechas.js';

let app: Express;
let revision: ReturnType<typeof conRevision>;
const persona = {
  nombres: 'Ana',
  apellido: 'Prueba',
  sexo: Sexo.FEMENINO,
  nivelActividad: NivelActividad.BAJO,
  peso: 60,
  altura: 165,
  fechaNacimiento: '1999-03-10',
};
const ZONA = 'America/Argentina/Buenos_Aires';
const hoy = () => hoyIso(ZONA);

async function login(email: string, contraseña: string) {
  const res = await request(app).post('/api/auth/login').send({ email, contraseña }).expect(200);
  return { Authorization: `Bearer ${res.body.datos.token}`, 'X-Zona-Horaria': ZONA };
}

const ids: Record<string, number> = {};

beforeAll(async () => {
  const orm = await iniciarOrm();
  // Base limpia y migraciones desde cero: así también se prueba que las migraciones andan.
  // Se borran todas las tablas que haya, también las de versiones viejas del modelo.
  const conexion = orm.em.getConnection();
  const tablas: { nombre: string }[] = await conexion.execute('select table_name as nombre from information_schema.tables where table_schema = database()');
  await conexion.execute('set foreign_key_checks = 0');
  for (const { nombre } of tablas) await conexion.execute(`drop table if exists \`${nombre}\``);
  await conexion.execute('set foreign_key_checks = 1');
  await orm.getMigrator().up();
  await conContexto(() => crearUsuario({ ...persona, email: 'admin@test.com', contraseña: 'Admin12345', esAdmin: true }, hoy()));
  revision = conRevision(crearApp());
  app = revision.app;
});

afterAll(cerrarOrm);

describe('rutas protegidas', () => {
  it('sin token o con un token falso responde 401', async () => {
    await request(app).get('/api/comidas').expect(401);
    await request(app).get('/api/comidas').set('Authorization', 'Bearer no-es-un-token').expect(401);
  });

  it('alimentos, sus tipos y los nutrientes se ven sin cuenta, pero cargarlos la pide', async () => {
    await request(app).get('/api/alimentos').expect(200);
    await request(app).get('/api/tipos-alimento').expect(200);
    await request(app).get('/api/nutrientes').expect(200);
    // Un token falso en una ruta pública no la hace fallar: sigue como visitante.
    await request(app).get('/api/alimentos').set('Authorization', 'Bearer no-es-un-token').expect(200);
    await request(app).post('/api/tipos-alimento').send({ nombre: 'Avena', unidadMedida: 'g', esVegetariano: true, esVegano: true }).expect(401);
  });

  it('el registro público no permite crearse admin y guarda el primer peso', async () => {
    const res = await request(app)
      .post('/api/auth/registro')
      .send({ ...persona, email: 'usuario@test.com', contraseña: 'Usuario12345', esAdmin: true })
      .expect(201);
    expect(res.body.datos.usuario).toMatchObject({ esAdmin: false, peso: 60 });
    expect(res.body.datos.usuario).not.toHaveProperty('contraseña');
    await request(app).post('/api/auth/registro').send({ ...persona, email: 'otro@test.com', contraseña: 'Otro123456' }).expect(201);
  });

  it('un usuario común no puede cargar tipos de alimento ni alimentos (403) y un admin sí', async () => {
    const usuario = await login('usuario@test.com', 'Usuario12345');
    const admin = await login('admin@test.com', 'Admin12345');
    const avena = { nombre: 'Avena', unidadMedida: 'g', esVegetariano: true, esVegano: true };
    await request(app).post('/api/tipos-alimento').set(usuario).send(avena).expect(403);

    const tipo = await request(app).post('/api/tipos-alimento').set(admin).send(avena).expect(201);
    expect(tipo.body.datos.porcionReferencia).toBe(100);
    ids.tipoAvena = tipo.body.datos.id;

    const variedad = { tipoAlimentoId: ids.tipoAvena, variedad: 'Arrollada', kcalPor100g: 389, nutrientes: [] };
    await request(app).post('/api/alimentos').set(usuario).send(variedad).expect(403);
    const alimento = await request(app).post('/api/alimentos').set(admin).send(variedad).expect(201);
    expect(alimento.body.datos).toMatchObject({ nombre: 'Avena', variedad: 'Arrollada', kcalPorPorcion: 389 });
    ids.avena = alimento.body.datos.id;

    // Por unidad: un huevo pesa unos 50 g.
    const huevo = await request(app)
      .post('/api/tipos-alimento')
      .set(admin)
      .send({ nombre: 'Huevo', unidadMedida: 'unidad', porcionReferencia: 50, esVegetariano: true, esVegano: false })
      .expect(201);
    const deGallina = await request(app)
      .post('/api/alimentos')
      .set(admin)
      .send({ tipoAlimentoId: huevo.body.datos.id, variedad: 'De gallina', kcalPor100g: 144, nutrientes: [] })
      .expect(201);
    expect(deGallina.body.datos.kcalPorPorcion).toBe(72);
    ids.huevo = deGallina.body.datos.id;
  });
});

describe('caso de uso: usuario arma comida', () => {
  it('calcula las calorías de cada alimento y el total, y nadie más puede verla', async () => {
    const usuario = await login('usuario@test.com', 'Usuario12345');
    const comida = await request(app)
      .post('/api/comidas')
      .set(usuario)
      .send({ nombre: 'Desayuno', descripcion: '', alimentos: [{ alimentoId: ids.avena, cantidadAlimento: 50 }, { alimentoId: ids.huevo, cantidadAlimento: 2 }] })
      .expect(201);
    // 50 g de avena (195) + 2 huevos de 50 g (144)
    expect(comida.body.datos.calorias).toBe(339);
    expect(comida.body.datos.alimentos.map((a: { calorias: number }) => a.calorias)).toEqual([195, 144]);
    expect(comida.body.datos.codigoCompartir).toMatch(/^[A-Z0-9]{8}$/);
    ids.desayuno = comida.body.datos.id;
    ids.codigoDesayuno = comida.body.datos.codigoCompartir;

    const otro = await login('otro@test.com', 'Otro123456');
    await request(app).get(`/api/comidas/${ids.desayuno}`).set(otro).expect(404);
  });

  it('otro usuario la copia con su código y le queda como propia', async () => {
    const otro = await login('otro@test.com', 'Otro123456');
    const copia = await request(app).post('/api/comidas/copiar').set(otro).send({ codigo: String(ids.codigoDesayuno).toLowerCase() }).expect(201);
    expect(copia.body.datos).toMatchObject({ nombre: 'Desayuno', calorias: 339 });
    expect(copia.body.datos.codigoCompartir).not.toBe(ids.codigoDesayuno);
    await request(app).post('/api/comidas/copiar').set(otro).send({ codigo: 'ZZZZZZZZ' }).expect(404);
  });

  it('no deja poner más de 100 unidades de un alimento por unidad', async () => {
    const usuario = await login('usuario@test.com', 'Usuario12345');
    const comida = (cantidadAlimento: number) => ({ nombre: `Huevos ${cantidadAlimento}`, descripcion: '', alimentos: [{ alimentoId: ids.huevo, cantidadAlimento }] });
    await request(app).post('/api/comidas').set(usuario).send(comida(101)).expect(400);
    await request(app).post('/api/comidas').set(usuario).send(comida(100)).expect(201);
  });
});

describe('casos de uso: dieta y seguimiento', () => {
  it('arma una dieta, avisa si un día se aleja de las kcalDiarias y la sigue', async () => {
    const usuario = await login('usuario@test.com', 'Usuario12345');
    const dieta = await request(app)
      .post('/api/dietas')
      .set(usuario)
      .send({ pesoObjetivo: 58, objetivoDieta: 'Bajar', comidas: [{ comidaId: ids.desayuno, diaSemana: 'todos', horario: '08:00' }] })
      .expect(201);
    ids.dieta = dieta.body.datos.id;
    expect(dieta.body.datos.cantidadComidas).toBe(7);
    expect(dieta.body.datos.seguida).toBe(false);
    // 339 kcal por día queda muy lejos de lo que necesita: avisa los 7 días (sin impedir guardarla).
    expect(dieta.body.datos.kcalDiarias).toBeGreaterThan(1000);
    expect(dieta.body.datos.avisos).toHaveLength(7);

    const seguida = await request(app).post(`/api/dietas/${ids.dieta}/seguir`).set(usuario).expect(200);
    expect(seguida.body.datos.seguida).toBe(true);
  });

  it('crea el pendiente de hoy, lo marca como consumido y lo puede desmarcar', async () => {
    const usuario = await login('usuario@test.com', 'Usuario12345');
    const dia = await request(app).get('/api/seguimiento').set(usuario).expect(200);
    expect(dia.body.datos.comidas).toHaveLength(1);
    expect(dia.body.datos.comidas[0].estado).toBe('pendiente');
    ids.seguimientoHoy = dia.body.datos.comidas[0].seguimientoId;

    await request(app).put(`/api/seguimiento/${ids.seguimientoHoy}`).set(usuario).send({ consumida: true }).expect(200);
    const despues = await request(app).get('/api/seguimiento').set(usuario).expect(200);
    expect(despues.body.datos).toMatchObject({ caloriasConsumidas: 339, comidasConsumidas: 1, porcentajeDeComidas: 100 });
    expect(despues.body.datos.kcalDiarias).toBeGreaterThan(1000);

    await request(app).put(`/api/seguimiento/${ids.seguimientoHoy}`).set(usuario).send({ consumida: false }).expect(200);
    const desmarcado = await request(app).get('/api/seguimiento').set(usuario).expect(200);
    expect(desmarcado.body.datos.caloriasConsumidas).toBe(0);
    await request(app).put(`/api/seguimiento/${ids.seguimientoHoy}`).set(usuario).send({ consumida: true }).expect(200);

    // Otro usuario no puede marcarlo.
    const otro = await login('otro@test.com', 'Otro123456');
    await request(app).put(`/api/seguimiento/${ids.seguimientoHoy}`).set(otro).send({ consumida: false }).expect(404);
  });

  it('lo pendiente de días anteriores pasa a omitido y se completan los días que faltan', async () => {
    const usuario = await login('usuario@test.com', 'Usuario12345');
    const em = orm().em.fork();
    const cd = await em.findOneOrFail(ComidaDieta, { dieta: ids.dieta, diaSemana: (await import('../src/shared/fechas.js')).diaSemanaDe(sumarDias(hoy(), -3)) });
    // Simula que hace 3 días quedó un pendiente y que no abrió la app desde entonces.
    em.create(SeguimientoDiario, { comidaDieta: cd, fechaHora: fechaHoraLocal(sumarDias(hoy(), -3), '08:00'), estado: EstadoSeguimiento.PENDIENTE });
    await em.flush();

    await request(app).get('/api/seguimiento').set(usuario).expect(200);
    for (const dias of [-3, -2, -1]) {
      const res = await request(app).get(`/api/seguimiento?fecha=${sumarDias(hoy(), dias)}`).set(usuario).expect(200);
      expect(res.body.datos.comidas.map((c: { estado: string }) => c.estado)).toEqual(['omitido']);
    }
    // Solo se pueden marcar las de hoy.
    const ayer = await request(app).get(`/api/seguimiento?fecha=${sumarDias(hoy(), -1)}`).set(usuario).expect(200);
    await request(app).put(`/api/seguimiento/${ayer.body.datos.comidas[0].seguimientoId}`).set(usuario).send({ consumida: true }).expect(400);
  });

  it('pide confirmar antes de editar una comida ya consumida', async () => {
    const usuario = await login('usuario@test.com', 'Usuario12345');
    const cambio = { alimentos: [{ alimentoId: ids.avena, cantidadAlimento: 80 }] };
    const aviso = await request(app).patch(`/api/comidas/${ids.desayuno}`).set(usuario).send(cambio).expect(409);
    expect(aviso.body.detalles).toEqual({ requiereConfirmacion: true });
    // Cambiar solo el nombre no altera los días pasados: no pide confirmación.
    await request(app).patch(`/api/comidas/${ids.desayuno}`).set(usuario).send({ nombre: 'Desayuno de avena' }).expect(200);
    const editada = await request(app).patch(`/api/comidas/${ids.desayuno}?confirmar=true`).set(usuario).send(cambio).expect(200);
    expect(editada.body.datos.calorias).toBe(311);
    // Los días ya consumidos se calculan con la comida como está ahora.
    const dia = await request(app).get('/api/seguimiento').set(usuario).expect(200);
    expect(dia.body.datos.caloriasConsumidas).toBe(311);
  });

  it('al cambiar de dieta se borran los pendientes de hoy de la anterior y los cumplidos se quedan', async () => {
    const usuario = await login('usuario@test.com', 'Usuario12345');
    const otraComida = await request(app)
      .post('/api/comidas')
      .set(usuario)
      .send({ nombre: 'Huevos', descripcion: '', alimentos: [{ alimentoId: ids.huevo, cantidadAlimento: 3 }] })
      .expect(201);
    const nueva = await request(app)
      .post('/api/dietas')
      .set(usuario)
      .send({ pesoObjetivo: 58, objetivoDieta: 'Otra', duracionEnDias: 30, comidas: [{ comidaId: otraComida.body.datos.id, diaSemana: 'todos', horario: '23:59' }] })
      .expect(201);
    ids.dietaNueva = nueva.body.datos.id;
    expect(nueva.body.datos.duracionEnDias).toBe(30);
    await request(app).post(`/api/dietas/${ids.dietaNueva}/seguir`).set(usuario).expect(200);

    const dia = await request(app).get('/api/seguimiento').set(usuario).expect(200);
    // El desayuno cumplido de la dieta vieja sigue; el pendiente nuevo es de la dieta nueva.
    expect(dia.body.datos.comidas.map((c: { nombre: string; estado: string }) => [c.nombre, c.estado])).toEqual([
      ['Desayuno de avena', 'cumplido'],
      ['Huevos', 'pendiente'],
    ]);
    const seguida = await request(app).get('/api/dietas/seguida').set(usuario).expect(200);
    expect(seguida.body.datos.id).toBe(ids.dietaNueva);
  });

  it('la duración de la dieta es opcional, en días enteros, y se puede sacar', async () => {
    const usuario = await login('usuario@test.com', 'Usuario12345');
    const sinDuracion = await request(app).get(`/api/dietas/${ids.dieta}`).set(usuario).expect(200);
    expect(sinDuracion.body.datos.duracionEnDias).toBeNull();
    for (const mala of [0, 2.5, 3651]) {
      const r = await request(app).patch(`/api/dietas/${ids.dieta}`).set(usuario).send({ duracionEnDias: mala }).expect(400);
      expect(r.body.detalles[0].campo).toBe('duracionEnDias');
    }
    const con = await request(app).patch(`/api/dietas/${ids.dieta}`).set(usuario).send({ duracionEnDias: 90 }).expect(200);
    expect(con.body.datos.duracionEnDias).toBe(90);
    const sacada = await request(app).patch(`/api/dietas/${ids.dieta}`).set(usuario).send({ duracionEnDias: null }).expect(200);
    expect(sacada.body.datos.duracionEnDias).toBeNull();
  });

  it('borrar una dieta con cumplidos pide confirmación y se los lleva', async () => {
    const usuario = await login('usuario@test.com', 'Usuario12345');
    await request(app).delete(`/api/dietas/${ids.dieta}`).set(usuario).expect(409);
    await request(app).delete(`/api/dietas/${ids.dieta}?confirmar=true`).set(usuario).expect(204);
    const dia = await request(app).get('/api/seguimiento').set(usuario).expect(200);
    expect(dia.body.datos.comidas.map((c: { nombre: string }) => c.nombre)).toEqual(['Huevos']);
  });

  it('otro usuario copia la dieta con su código, con sus comidas como propias', async () => {
    const usuario = await login('usuario@test.com', 'Usuario12345');
    const original = await request(app).get(`/api/dietas/${ids.dietaNueva}`).set(usuario).expect(200);
    const otro = await login('otro@test.com', 'Otro123456');
    const copia = await request(app).post('/api/dietas/copiar').set(otro).send({ codigo: original.body.datos.codigoCompartir }).expect(201);
    expect(copia.body.datos).toMatchObject({ objetivoDieta: 'Otra', duracionEnDias: 30, cantidadComidas: 7, seguida: false });
    const comidaCopiada = copia.body.datos.semana[0].comidas[0].comidaId;
    await request(app).get(`/api/comidas/${comidaCopiada}`).set(otro).expect(200);
  });

  it('el servidor borra los seguimientos de más de 3 meses', async () => {
    const em = orm().em.fork();
    const cd = await em.findOneOrFail(ComidaDieta, { dieta: ids.dietaNueva }, { orderBy: { id: 'asc' } });
    em.create(SeguimientoDiario, { comidaDieta: cd, fechaHora: fechaHoraLocal(sumarDias(hoy(), -100), '23:59'), estado: EstadoSeguimiento.CUMPLIDO });
    await em.flush();
    expect(await borrarSeguimientosViejos(em)).toBe(1);
  });
});

describe('tipos de alimento: baja y reactivación', () => {
  it('dar de baja un tipo usado da de baja sus variedades, y reactivarlo las reactiva', async () => {
    const admin = await login('admin@test.com', 'Admin12345');
    const baja = await request(app).delete(`/api/tipos-alimento/${ids.tipoAvena}`).set(admin).expect(200);
    expect(baja.body.datos.activo).toBe(false);
    expect(baja.body.datos.alimentos.every((a: { activo: boolean }) => !a.activo)).toBe(true);
    await request(app).post(`/api/alimentos/${ids.avena}/reactivar`).set(admin).expect(400);

    const usuario = await login('usuario@test.com', 'Usuario12345');
    const listado = await request(app).get('/api/alimentos?nombre=avena').set(usuario).expect(200);
    expect(listado.body.datos).toEqual([]);

    const alta = await request(app).post(`/api/tipos-alimento/${ids.tipoAvena}/reactivar`).set(admin).expect(200);
    expect(alta.body.datos.alimentos.every((a: { activo: boolean }) => a.activo)).toBe(true);
  });
});

describe('perfil e historial de peso', () => {
  it('cambiar el peso agrega una entrada al historial', async () => {
    const usuario = await login('usuario@test.com', 'Usuario12345');
    const perfil = await request(app).patch('/api/usuarios/perfil').set(usuario).send({ peso: 59.5 }).expect(200);
    expect(perfil.body.datos.peso).toBe(59.5);
    const historial = await request(app).get('/api/usuarios/perfil/historial-peso').set(usuario).expect(200);
    expect(historial.body.datos.map((h: { peso: number }) => h.peso)).toEqual([59.5, 60]);
  });

  it('el admin puede borrar a un usuario que sigue una dieta', async () => {
    const admin = await login('admin@test.com', 'Admin12345');
    const usuarios = await request(app).get('/api/usuarios?esAdmin=false').set(admin).expect(200);
    const id = usuarios.body.datos.find((u: { email: string }) => u.email === 'usuario@test.com').id;
    await request(app).delete(`/api/usuarios/${id}`).set(admin).expect(204);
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
    const otro = await login('otro@test.com', 'Otro123456');
    await request(app)
      .put('/api/auth/contrasena')
      .set(otro)
      .send({ contraseñaActual: 'Otro123456', contraseñaNueva: 'Otro123456' })
      .expect(400);
  });

  it('rechaza un peso menor a 20 kg', async () => {
    await request(app).post('/api/auth/registro').send({ ...persona, peso: 19, email: 'liviano@test.com', contraseña: 'Liviano123' }).expect(400);
  });

  it('rechaza calorías con decimales o que no son un número', async () => {
    const admin = await login('admin@test.com', 'Admin12345');
    const base = { tipoAlimentoId: ids.tipoAvena, variedad: 'Instantánea', nutrientes: [] };
    await request(app).post('/api/alimentos').set(admin).send({ ...base, kcalPor100g: 250.5 }).expect(400);
    await request(app).post('/api/alimentos').set(admin).send({ ...base, kcalPor100g: 'abc' }).expect(400);
  });
});

describe('filtro de alimentos por nutriente', () => {
  it('muestra los que tienen el nutriente, de los que más tienen cada 100 g a los que menos, con los demás filtros', async () => {
    const auth = await login('admin@test.com', 'Admin12345');
    const nutriente = await request(app).post('/api/nutrientes').set(auth).send({ nombre: 'Hierro', unidadMedida: 'mg', tipo: 'micro' }).expect(201);
    const hierro = nutriente.body.datos.id;
    const lentejas = await request(app).post('/api/tipos-alimento').set(auth).send({ nombre: 'Lentejas', unidadMedida: 'g', esVegetariano: true, esVegano: true }).expect(201);
    const carne = await request(app).post('/api/tipos-alimento').set(auth).send({ nombre: 'Hígado', unidadMedida: 'g', esVegetariano: false, esVegano: false }).expect(201);
    const cargar = (tipoAlimentoId: number, variedad: string, cantidad: number) =>
      request(app)
        .post('/api/alimentos')
        .set(auth)
        .send({ tipoAlimentoId, variedad, kcalPor100g: 100, nutrientes: [{ nutrienteId: hierro, cantidadPor100g: cantidad }] })
        .expect(201);
    const cocidas = (await cargar(lentejas.body.datos.id, 'Cocidas', 3.3)).body.datos.id;
    const secas = (await cargar(lentejas.body.datos.id, 'Secas', 7.5)).body.datos.id;
    const sinDato = (await cargar(lentejas.body.datos.id, 'Sin dato', 0)).body.datos.id;
    const vacuno = (await cargar(carne.body.datos.id, 'Vacuno', 6.2)).body.datos.id;
    ids.hierro = hierro;
    Object.assign(ids, { cocidas, secas, sinDato, vacuno });

    const nombres = (res: request.Response) => res.body.datos.map((a: { nombre: string; variedad: string }) => `${a.nombre} ${a.variedad}`);
    const todos = await request(app).get(`/api/alimentos?nutriente=${hierro}`).expect(200);
    expect(nombres(todos)).toEqual(['Lentejas Secas', 'Hígado Vacuno', 'Lentejas Cocidas']);
    const veganos = await request(app).get(`/api/alimentos?nutriente=${hierro}&vegano=true`).expect(200);
    expect(nombres(veganos)).toEqual(['Lentejas Secas', 'Lentejas Cocidas']);
    const porNombre = await request(app).get(`/api/alimentos?nutriente=${hierro}&nombre=coc`).expect(200);
    expect(nombres(porNombre)).toEqual(['Lentejas Cocidas']);
  });

  it('ordena las comidas por cuánto tienen del nutriente cada 100 g de comida y deja afuera las que no tienen', async () => {
    const auth = await login('admin@test.com', 'Admin12345');
    const armar = (nombre: string, alimentos: { alimentoId: number; cantidadAlimento: number }[]) =>
      request(app).post('/api/comidas').set(auth).send({ nombre, descripcion: '', alimentos }).expect(201);
    // Guiso: 100 g con 7,5 mg y 100 g con 3,3 mg → 5,4 mg cada 100 g. Hígado: 6,2 mg cada 100 g.
    await armar('Guiso', [
      { alimentoId: ids.secas, cantidadAlimento: 100 },
      { alimentoId: ids.cocidas, cantidadAlimento: 100 },
    ]);
    await armar('Hígado', [{ alimentoId: ids.vacuno, cantidadAlimento: 100 }]);
    await armar('Sin hierro', [{ alimentoId: ids.sinDato, cantidadAlimento: 100 }]);

    const res = await request(app).get(`/api/comidas?nutriente=${ids.hierro}`).set(auth).expect(200);
    expect(res.body.datos.map((c: { nombre: string }) => c.nombre)).toEqual(['Hígado', 'Guiso']);
  });
});

describe('admin borra un nutriente que usan alimentos', () => {
  it('pide confirmación, muestra los alimentos y con la confirmación lo saca de todos y lo borra', async () => {
    const auth = await login('admin@test.com', 'Admin12345');
    const nutriente = await request(app).post('/api/nutrientes').set(auth).send({ nombre: 'Zinc', unidadMedida: 'mg', tipo: 'micro' }).expect(201);
    const zinc = nutriente.body.datos.id;
    const tipo = await request(app).post('/api/tipos-alimento').set(auth).send({ nombre: 'Garbanzos', unidadMedida: 'g', esVegetariano: true, esVegano: true }).expect(201);
    const alimento = await request(app)
      .post('/api/alimentos')
      .set(auth)
      .send({ tipoAlimentoId: tipo.body.datos.id, variedad: 'Secos', kcalPor100g: 364, nutrientes: [{ nutrienteId: zinc, cantidadPor100g: 3.4 }] })
      .expect(201);

    await request(app).delete(`/api/nutrientes/${zinc}`).set(auth).expect(409);
    const usos = await request(app).get(`/api/nutrientes/${zinc}/alimentos`).set(auth).expect(200);
    expect(usos.body.datos.map((a: { nombre: string; variedad: string }) => `${a.nombre} ${a.variedad}`)).toEqual(['Garbanzos Secos']);

    await request(app).delete(`/api/nutrientes/${zinc}?sacarDeAlimentos=true`).set(auth).expect(204);
    await request(app).get(`/api/nutrientes/${zinc}`).set(auth).expect(404);
    const detalle = await request(app).get(`/api/alimentos/${alimento.body.datos.id}`).set(auth).expect(200);
    expect(detalle.body.datos.nutrientes).toEqual([]);
  });
});

describe('zona horaria del cliente', () => {
  it('la fecha de creación de una dieta usa el día de la zona que manda el front', async () => {
    const otro = await login('otro@test.com', 'Otro123456');
    const comidas = await request(app).get('/api/comidas').set(otro).expect(200);
    const crear = (zona: string) =>
      request(app)
        .post('/api/dietas')
        .set({ ...otro, 'X-Zona-Horaria': zona })
        .send({ pesoObjetivo: 60, objetivoDieta: zona, comidas: [{ comidaId: comidas.body.datos[0].id, diaSemana: 'lunes', horario: '08:00' }] })
        .expect(201);
    // Kiritimati está en UTC+14 y Pago Pago en UTC-11: casi siempre tienen distinto día.
    const adelante = await crear('Pacific/Kiritimati');
    const atras = await crear('Pacific/Pago_Pago');
    expect(adelante.body.datos.fechaCreacion).toBe(hoyIso('Pacific/Kiritimati'));
    expect(atras.body.datos.fechaCreacion).toBe(hoyIso('Pacific/Pago_Pago'));
  });
});

describe('el resto de las rutas', () => {
  it('sesión: quién soy, perfil y cambio de contraseña', async () => {
    const otro = await login('otro@test.com', 'Otro123456');
    await request(app).get('/api/auth/yo').set(otro).expect(200);
    await request(app).get('/api/usuarios/perfil').set(otro).expect(200);
    await request(app).put('/api/auth/contrasena').set(otro).send({ contraseñaActual: 'Otro123456', contraseñaNueva: 'Nueva12345' }).expect(204);
    await login('otro@test.com', 'Nueva12345');
  });

  it('un admin da de alta, ve y modifica usuarios', async () => {
    const admin = await login('admin@test.com', 'Admin12345');
    const alta = await request(app).post('/api/usuarios').set(admin).send({ ...persona, email: 'alta@test.com', contraseña: 'Alta123456', esAdmin: false }).expect(201);
    const ruta = `/api/usuarios/${alta.body.datos.id}`;
    await request(app).get(ruta).set(admin).expect(200);
    await request(app).put(ruta).set(admin).send({ ...persona, email: 'alta@test.com', esAdmin: true }).expect(200);
    const cambiado = await request(app).patch(ruta).set(admin).send({ altura: 170 }).expect(200);
    expect(cambiado.body.datos).toMatchObject({ altura: 170, esAdmin: true });
  });

  it('un admin modifica nutrientes, tipos y alimentos, y los reactiva', async () => {
    const admin = await login('admin@test.com', 'Admin12345');
    const nutriente = { nombre: 'Vitamina K', unidadMedida: 'mg', tipo: 'micro' };
    const { id: idNutriente } = (await request(app).post('/api/nutrientes').set(admin).send(nutriente).expect(201)).body.datos;
    await request(app).get(`/api/nutrientes/${idNutriente}`).expect(200);
    await request(app).put(`/api/nutrientes/${idNutriente}`).set(admin).send({ ...nutriente, unidadMedida: 'µg' }).expect(200);
    await request(app).patch(`/api/nutrientes/${idNutriente}`).set(admin).send({ nombre: 'Vitamina K1' }).expect(200);

    const tipo = { nombre: 'Banana', unidadMedida: 'unidad', porcionReferencia: 120, esVegetariano: true, esVegano: true };
    const { id: idTipo } = (await request(app).post('/api/tipos-alimento').set(admin).send(tipo).expect(201)).body.datos;
    await request(app).get(`/api/tipos-alimento/${idTipo}`).expect(200);
    await request(app).put(`/api/tipos-alimento/${idTipo}`).set(admin).send({ ...tipo, porcionReferencia: 110 }).expect(200);
    await request(app).patch(`/api/tipos-alimento/${idTipo}`).set(admin).send({ nombre: 'Bananas' }).expect(200);

    const alimento = { tipoAlimentoId: idTipo, variedad: 'Ecuador', kcalPor100g: 89, nutrientes: [{ nutrienteId: idNutriente, cantidadPor100g: 0.5 }] };
    const { id: idAlimento } = (await request(app).post('/api/alimentos').set(admin).send(alimento).expect(201)).body.datos;
    ids.banana = idAlimento;
    await request(app).put(`/api/alimentos/${idAlimento}`).set(admin).send({ ...alimento, kcalPor100g: 90 }).expect(200);
    const cambiado = await request(app).patch(`/api/alimentos/${idAlimento}`).set(admin).send({ kcalPor100g: 92 }).expect(200);
    expect(cambiado.body.datos).toMatchObject({ kcalPor100g: 92, nutrientes: [{ cantidadPorPorcion: 0.55 }] });

    // Mientras una comida lo usa, borrarlo lo da de baja, y se puede reactivar.
    const comida = await request(app)
      .post('/api/comidas')
      .set(admin)
      .send({ nombre: 'Colación', descripcion: '', alimentos: [{ alimentoId: idAlimento, cantidadAlimento: 1 }] })
      .expect(201);
    ids.colacion = comida.body.datos.id;
    const baja = await request(app).delete(`/api/alimentos/${idAlimento}`).set(admin).expect(200);
    expect(baja.body.datos.activo).toBe(false);
    await request(app).post(`/api/alimentos/${idAlimento}/reactivar`).set(admin).expect(200);
  });

  it('reemplaza y borra comidas, lista dietas y deja de seguir una', async () => {
    const admin = await login('admin@test.com', 'Admin12345');
    const comida = { nombre: 'Colación', descripcion: 'A media mañana', alimentos: [{ alimentoId: ids.banana, cantidadAlimento: 2 }] };
    await request(app).put(`/api/comidas/${ids.colacion}`).set(admin).send(comida).expect(200);

    const dieta = { pesoObjetivo: 60, objetivoDieta: 'Mantener', comidas: [{ comidaId: ids.colacion, diaSemana: 'lunes', horario: '10:00' }] };
    const { id } = (await request(app).post('/api/dietas').set(admin).send(dieta).expect(201)).body.datos;
    await request(app).put(`/api/dietas/${id}`).set(admin).send({ ...dieta, duracionEnDias: 30 }).expect(200);
    const listado = await request(app).get('/api/dietas').set(admin).expect(200);
    expect(listado.body.datos).toHaveLength(1);
    await request(app).post(`/api/dietas/${id}/seguir`).set(admin).expect(200);
    await request(app).post('/api/dietas/dejar-de-seguir').set(admin).expect(204);
    expect((await request(app).get('/api/dietas/seguida').set(admin).expect(200)).body.datos).toBeNull();

    // No se puede borrar una comida que está en una dieta.
    await request(app).delete(`/api/comidas/${ids.colacion}`).set(admin).expect(409);
    await request(app).delete(`/api/dietas/${id}`).set(admin).expect(204);
    await request(app).delete(`/api/comidas/${ids.colacion}`).set(admin).expect(204);
  });
});

// Va al final: mira todas las respuestas de los tests de arriba.
describe('documentación', () => {
  it('cada respuesta coincide con lo que dice su documentación', () => {
    expect(revision.problemas).toEqual([]);
  });
});
