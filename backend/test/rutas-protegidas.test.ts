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
import { EstadoSeguimiento, SeguimientoComida } from '../src/modules/seguimiento/seguimiento-comida.entity.js';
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
    expect(comida.body.datos.codigoCompartir).toMatch(/^C1\.[A-Za-z0-9_-]+$/);
    ids.desayuno = comida.body.datos.id;
    ids.codigoDesayuno = comida.body.datos.codigoCompartir;

    const otro = await login('otro@test.com', 'Otro123456');
    await request(app).get(`/api/comidas/${ids.desayuno}`).set(otro).expect(404);
  });

  it('otro usuario la copia con su código y le queda como propia', async () => {
    const otro = await login('otro@test.com', 'Otro123456');
    const copia = await request(app).post('/api/comidas/copiar').set(otro).send({ codigo: ids.codigoDesayuno }).expect(201);
    expect(copia.body.datos).toMatchObject({ nombre: 'Desayuno', calorias: 339 });
    expect(copia.body.datos.id).not.toBe(ids.desayuno);
    // Misma comida, mismo contenido: el código es el mismo.
    expect(copia.body.datos.codigoCompartir).toBe(ids.codigoDesayuno);
    await request(app).post('/api/comidas/copiar').set(otro).send({ codigo: 'ZZZZZZZZ' }).expect(400);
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
    em.create(SeguimientoComida, { comidaDieta: cd, fechaHora: fechaHoraLocal(sumarDias(hoy(), -3), '08:00'), diaSemana: cd.diaSemana, horario: '08:00', estado: EstadoSeguimiento.PENDIENTE });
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
    em.create(SeguimientoComida, { comidaDieta: cd, fechaHora: fechaHoraLocal(sumarDias(hoy(), -100), '23:59'), diaSemana: cd.diaSemana, horario: '23:59', estado: EstadoSeguimiento.CUMPLIDO });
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

  it('el usuario cambia y borra sus pesos, pero no los de otro ni el único que le queda', async () => {
    const usuario = await login('usuario@test.com', 'Usuario12345');
    const otro = await login('otro@test.com', 'Otro123456');
    const historial = async () =>
      (await request(app).get('/api/usuarios/perfil/historial-peso').set(usuario).expect(200)).body.datos as { id: number; fecha: string; peso: number }[];
    const [nuevo, viejo] = await historial();
    const ruta = (id: number) => `/api/usuarios/perfil/historial-peso/${id}`;

    // El de otro usuario responde como si no existiera.
    await request(app).patch(ruta(viejo.id)).set(otro).send({ peso: 80 }).expect(404);
    await request(app).delete(ruta(viejo.id)).set(otro).expect(404);

    // Solo cambia el peso: la fecha queda como estaba.
    const cambiado = await request(app).patch(ruta(viejo.id)).set(usuario).send({ peso: 61, fecha: '2026-06-01' }).expect(200);
    expect(cambiado.body.datos).toEqual({ id: viejo.id, fecha: viejo.fecha, peso: 61 });
    await request(app).patch(ruta(viejo.id)).set(usuario).send({}).expect(400);
    await request(app).patch(ruta(viejo.id)).set(usuario).send({ peso: 5 }).expect(400);

    // Borrar el más nuevo deja como peso actual el anterior.
    await request(app).delete(ruta(nuevo.id)).set(usuario).expect(204);
    expect((await historial()).map((h) => [h.fecha, h.peso])).toEqual([[viejo.fecha, 61]]);
    expect((await request(app).get('/api/usuarios/perfil').set(usuario).expect(200)).body.datos.peso).toBe(61);
    await request(app).delete(ruta(viejo.id)).set(usuario).expect(409);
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

describe('búsqueda por partes de palabra', () => {
  it('busca por partes de palabra sin importar tildes, con los tipos que coinciden primero', async () => {
    const auth = await login('admin@test.com', 'Admin12345');
    const nutriente = await request(app).post('/api/nutrientes').set(auth).send({ nombre: 'Hierro', unidadMedida: 'mg', tipo: 'micro' }).expect(201);
    const hierro = nutriente.body.datos.id;
    const lentejas = await request(app).post('/api/tipos-alimento').set(auth).send({ nombre: 'Prueba lentejas', unidadMedida: 'g', esVegetariano: true, esVegano: true }).expect(201);
    const carne = await request(app).post('/api/tipos-alimento').set(auth).send({ nombre: 'Prueba hígado', unidadMedida: 'g', esVegetariano: false, esVegano: false }).expect(201);
    const cargar = (tipoAlimentoId: number, variedad: string, cantidad: number) =>
      request(app)
        .post('/api/alimentos')
        .set(auth)
        .send({ tipoAlimentoId, variedad, kcalPor100g: 100, nutrientes: [{ nutrienteId: hierro, cantidadPor100g: cantidad }] })
        .expect(201);
    await cargar(lentejas.body.datos.id, 'Cocidas', 3.3);
    await cargar(lentejas.body.datos.id, 'Secas', 7.5);
    await cargar(lentejas.body.datos.id, 'Sin dato', 0);
    await cargar(carne.body.datos.id, 'Vacuno', 6.2);

    const nombres = (res: request.Response) => res.body.datos.map((a: { nombre: string; variedad: string }) => `${a.nombre} ${a.variedad}`);
    // Sin texto de búsqueda no se lista nada.
    expect((await request(app).get('/api/alimentos').expect(200)).body).toEqual({ datos: [], hayMas: false, pagina: 1 });
    // Los tipos que coinciden por nombre van primero, y dentro de cada tipo, sus variedades en orden.
    const todos = await request(app).get('/api/alimentos?nombre=prueba').expect(200);
    expect(nombres(todos)).toEqual(['Prueba hígado Vacuno', 'Prueba lentejas Cocidas', 'Prueba lentejas Secas', 'Prueba lentejas Sin dato']);
    const veganos = await request(app).get('/api/alimentos?vegano=true&nombre=prueba').expect(200);
    expect(nombres(veganos)).toEqual(['Prueba lentejas Cocidas', 'Prueba lentejas Secas', 'Prueba lentejas Sin dato']);
    // Partes de palabra, sin tildes, en cualquier orden y repartidas entre el tipo y la variedad.
    expect(nombres(await request(app).get('/api/alimentos?nombre=HIGA').expect(200))).toEqual(['Prueba hígado Vacuno']);
    expect(nombres(await request(app).get('/api/alimentos?nombre=sec lent').expect(200))).toEqual(['Prueba lentejas Secas']);

    // En el buscador de tipos, el que aparece por una variedad trae la que mejor coincide.
    const tipos = await request(app).get('/api/tipos-alimento?nombre=prueba vacu').expect(200);
    expect(tipos.body.datos.map((t: { nombre: string; coincidencia?: { variedad: string } }) => [t.nombre, t.coincidencia?.variedad])).toEqual([
      ['Prueba hígado', 'Vacuno'],
    ]);
    const porNombreDeTipo = await request(app).get('/api/tipos-alimento?nombre=lente').expect(200);
    expect(porNombreDeTipo.body.datos.map((t: { nombre: string }) => t.nombre)).toEqual(['Prueba lentejas']);
    expect(porNombreDeTipo.body.datos[0]).not.toHaveProperty('coincidencia');

    // Cuántas variedades coinciden y sus kcal, y el orden por nombre.
    const resumen = (res: request.Response) =>
      res.body.datos.map((t: { nombre: string; cantidadVariedades: number; kcalMinima: number; kcalMaxima: number }) => [
        t.nombre,
        t.cantidadVariedades,
        t.kcalMinima,
        t.kcalMaxima,
      ]);
    expect(resumen(await request(app).get('/api/tipos-alimento?nombre=prueba').expect(200))).toEqual([
      ['Prueba hígado', 1, 100, 100],
      ['Prueba lentejas', 3, 100, 100],
    ]);
    expect(resumen(await request(app).get('/api/tipos-alimento?nombre=prueba&orden=desc').expect(200)).map((t: string[]) => t[0])).toEqual([
      'Prueba lentejas',
      'Prueba hígado',
    ]);
    expect(resumen(await request(app).get('/api/tipos-alimento?nombre=prueba se').expect(200))).toEqual([['Prueba lentejas', 1, 100, 100]]);
    await request(app).get('/api/tipos-alimento?orden=al-reves').expect(400);
  });

  it('un tipo sin variedades no sale en el buscador, salvo para el admin', async () => {
    const admin = await login('admin@test.com', 'Admin12345');
    await request(app).post('/api/tipos-alimento').set(admin).send({ nombre: 'Prueba vacío', unidadMedida: 'g', esVegetariano: true, esVegano: true }).expect(201);
    const nombres = (res: request.Response) => res.body.datos.map((t: { nombre: string }) => t.nombre);
    expect(nombres(await request(app).get('/api/tipos-alimento?nombre=prueba').expect(200))).toEqual(['Prueba hígado', 'Prueba lentejas']);
    expect(nombres(await request(app).get('/api/tipos-alimento?nombre=prueba').set(admin).expect(200))).toEqual([
      'Prueba vacío',
      'Prueba hígado',
      'Prueba lentejas',
    ]);
    const vacio = (await request(app).get('/api/tipos-alimento?nombre=vacío').set(admin).expect(200)).body.datos[0];
    expect(vacio).toMatchObject({ nombre: 'Prueba vacío', cantidadVariedades: 0, kcalMinima: null, kcalMaxima: null });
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

describe('usuario nuevo para lo que sigue', () => {
  it('se registra y arma una comida', async () => {
    await request(app).post('/api/auth/registro').send({ ...persona, email: 'nuevo@test.com', contraseña: 'Nuevo12345' }).expect(201);
    const nuevo = await login('nuevo@test.com', 'Nuevo12345');
    const comida = await request(app)
      .post('/api/comidas')
      .set(nuevo)
      .send({ nombre: 'Avena con huevo', descripcion: '', alimentos: [{ alimentoId: ids.avena, cantidadAlimento: 50 }, { alimentoId: ids.huevo, cantidadAlimento: 1 }] })
      .expect(201);
    ids.comidaNuevo = comida.body.datos.id;
  });
});

describe('búsqueda de alimentos y "activo" solo para el admin', () => {
  it('si el texto coincide con una variedad sale su tipo, y quien no es admin no ve las dadas de baja ni "activo"', async () => {
    const admin = await login('admin@test.com', 'Admin12345');
    const usuario = await login('nuevo@test.com', 'Nuevo12345');
    const tipo = await request(app).post('/api/tipos-alimento').set(admin).send({ nombre: 'Yerba', unidadMedida: 'g', esVegetariano: true, esVegano: true }).expect(201);
    const variedad = (nombre: string) =>
      request(app).post('/api/alimentos').set(admin).send({ tipoAlimentoId: tipo.body.datos.id, variedad: nombre, kcalPor100g: 10, nutrientes: [] }).expect(201);
    await variedad('Mate cocido');
    const conPalo = (await variedad('Con palo')).body.datos.id;
    // Una comida la usa, así que borrarla la da de baja.
    await request(app).post('/api/comidas').set(usuario).send({ nombre: 'Mate', descripcion: '', alimentos: [{ alimentoId: conPalo, cantidadAlimento: 50 }] }).expect(201);
    await request(app).delete(`/api/alimentos/${conPalo}`).set(admin).expect(200);

    const nombresTipos = (res: request.Response) => res.body.datos.map((t: { nombre: string }) => t.nombre);
    expect(nombresTipos(await request(app).get('/api/tipos-alimento?nombre=cocido').expect(200))).toEqual(['Yerba']);
    expect(nombresTipos(await request(app).get('/api/tipos-alimento?nombre=palo').expect(200))).toEqual([]);
    expect(nombresTipos(await request(app).get('/api/tipos-alimento?nombre=palo&incluirInactivos=true').set(admin).expect(200))).toEqual(['Yerba']);

    const detalle = await request(app).get(`/api/tipos-alimento/${tipo.body.datos.id}`).set(usuario).expect(200);
    expect(detalle.body.datos).not.toHaveProperty('activo');
    expect(detalle.body.datos.alimentos).toEqual([expect.not.objectContaining({ activo: expect.anything() })]);
    expect(detalle.body.datos.alimentos.map((a: { variedad: string }) => a.variedad)).toEqual(['Mate cocido']);
    const detalleAdmin = await request(app).get(`/api/tipos-alimento/${tipo.body.datos.id}`).set(admin).expect(200);
    expect(detalleAdmin.body.datos.alimentos.map((a: { variedad: string; activo: boolean }) => [a.variedad, a.activo])).toEqual([
      ['Con palo', false],
      ['Mate cocido', true],
    ]);

    const listado = await request(app).get('/api/alimentos?nombre=yerba').expect(200);
    expect(listado.body.datos).toHaveLength(1);
    expect(listado.body.datos[0]).not.toHaveProperty('activo');
    const ficha = await request(app).get(`/api/alimentos/${listado.body.datos[0].id}`).expect(200);
    expect(ficha.body.datos).not.toHaveProperty('activo');

    // Dentro de su propia comida el usuario sigue viendo que el alimento ya no está.
    const comidas = await request(app).get('/api/comidas?nombre=Mate').set(usuario).expect(200);
    expect(comidas.body.datos[0].tieneAlimentosDadosDeBaja).toBe(true);

    // La ficha de un alimento o tipo dado de baja la ve solo el admin.
    await request(app).get(`/api/alimentos/${conPalo}`).set(usuario).expect(404);
    await request(app).get(`/api/alimentos/${conPalo}`).set(admin).expect(200);
    await request(app).delete(`/api/tipos-alimento/${tipo.body.datos.id}`).set(admin).expect(200);
    await request(app).get(`/api/tipos-alimento/${tipo.body.datos.id}`).expect(404);
    await request(app).get(`/api/tipos-alimento/${tipo.body.datos.id}`).set(admin).expect(200);
  });

  it('sin al menos 2 letras o un tipo no lista nada, y devuelve de a 20 por página avisando si hay más', async () => {
    const admin = await login('admin@test.com', 'Admin12345');
    expect((await request(app).get('/api/alimentos?nombre=y').expect(200)).body).toEqual({ datos: [], hayMas: false, pagina: 1 });
    const tipo = await request(app).post('/api/tipos-alimento').set(admin).send({ nombre: 'Galletita', unidadMedida: 'g', esVegetariano: true, esVegano: false }).expect(201);
    for (let i = 1; i <= 51; i++) {
      await request(app)
        .post('/api/alimentos')
        .set(admin)
        .send({ tipoAlimentoId: tipo.body.datos.id, variedad: `Marca ${String(i).padStart(2, '0')}`, kcalPor100g: 450, nutrientes: [] })
        .expect(201);
    }
    const variedades = (res: request.Response) => res.body.datos.map((a: { variedad: string }) => a.variedad);
    const porTipo = await request(app).get(`/api/alimentos?tipoAlimento=${tipo.body.datos.id}`).expect(200);
    expect(porTipo.body.datos).toHaveLength(20);
    expect(porTipo.body).toMatchObject({ hayMas: true, pagina: 1 });
    const tercera = await request(app).get(`/api/alimentos?tipoAlimento=${tipo.body.datos.id}&pagina=3`).expect(200);
    expect(variedades(tercera)).toEqual(Array.from({ length: 11 }, (_, i) => `Marca ${41 + i}`));
    expect(tercera.body).toMatchObject({ hayMas: false, pagina: 3 });
    await request(app).get(`/api/alimentos?tipoAlimento=${tipo.body.datos.id}&pagina=0`).expect(400);
    // "5" como parte de palabra: primero donde empieza una palabra, después donde está en el medio.
    const acotado = await request(app).get('/api/alimentos?nombre=marca 5').expect(200);
    expect(variedades(acotado)).toEqual(['Marca 50', 'Marca 51', 'Marca 05', 'Marca 15', 'Marca 25', 'Marca 35', 'Marca 45']);
    expect(acotado.body.hayMas).toBe(false);
  });

  it('el admin cambia un alimento ya usado sin confirmación, y se avisa a quien lo tiene en una comida hasta que la abre', async () => {
    const admin = await login('admin@test.com', 'Admin12345');
    const nuevo = await login('nuevo@test.com', 'Nuevo12345');
    const sinAvisos = { alimentosModificados: 0, comidas: [] };
    expect((await request(app).get('/api/comidas/avisos').set(nuevo).expect(200)).body.datos).toEqual(sinAvisos);

    // Guardarlo sin cambiar su valor nutricional no avisa.
    const actual = await request(app).get(`/api/alimentos/${ids.avena}`).set(admin).expect(200);
    await request(app).patch(`/api/alimentos/${ids.avena}`).set(admin).send({ kcalPor100g: actual.body.datos.kcalPor100g, nutrientes: [] }).expect(200);
    expect((await request(app).get('/api/comidas/avisos').set(nuevo).expect(200)).body.datos).toEqual(sinAvisos);

    await request(app).patch(`/api/alimentos/${ids.avena}`).set(admin).send({ kcalPor100g: 380 }).expect(200);
    const avisos = await request(app).get('/api/comidas/avisos').set(nuevo).expect(200);
    expect(avisos.body.datos).toEqual({ alimentosModificados: 1, comidas: [{ id: ids.comidaNuevo, nombre: 'Avena con huevo' }] });
    const listado = await request(app).get('/api/comidas').set(nuevo).expect(200);
    expect(listado.body.datos.find((c: { id: number }) => c.id === ids.comidaNuevo).tieneAlimentosModificados).toBe(true);

    // Al abrirla ve cuál cambió, y el aviso se limpia.
    const abierta = await request(app).get(`/api/comidas/${ids.comidaNuevo}`).set(nuevo).expect(200);
    expect(abierta.body.datos.alimentos.map((a: { alimentoId: number; alimentoModificado: boolean }) => [a.alimentoId, a.alimentoModificado])).toEqual(
      expect.arrayContaining([
        [ids.avena, true],
        [ids.huevo, false],
      ]),
    );
    expect((await request(app).get('/api/comidas/avisos').set(nuevo).expect(200)).body.datos).toEqual(sinAvisos);

    // Cambiar la porción de un tipo también avisa.
    await request(app).patch(`/api/tipos-alimento/${ids.tipoAvena}`).set(admin).send({ porcionReferencia: 40 }).expect(200);
    expect((await request(app).get('/api/comidas/avisos').set(nuevo).expect(200)).body.datos.alimentosModificados).toBe(1);
  });
});

describe('armado de dieta y dietas de cada usuario para el admin', () => {
  it('sin objetivo se llama "Dieta N" y deja dos comidas a la misma hora el mismo día', async () => {
    const usuario = await login('nuevo@test.com', 'Nuevo12345');
    const base = { pesoObjetivo: 60, comidas: [{ comidaId: ids.comidaNuevo, diaSemana: 'lunes', horario: '09:00' }] };
    const primera = await request(app).post('/api/dietas').set(usuario).send(base).expect(201);
    expect(primera.body.datos.objetivoDieta).toBe('Dieta 1');
    const segunda = await request(app).post('/api/dietas').set(usuario).send({ ...base, objetivoDieta: '  ' }).expect(201);
    expect(segunda.body.datos.objetivoDieta).toBe('Dieta 2');
    // Si se le saca el nombre a una dieta genérica, lo conserva.
    const sinNombre = await request(app).patch(`/api/dietas/${primera.body.datos.id}`).set(usuario).send({ objetivoDieta: '' }).expect(200);
    expect(sinNombre.body.datos.objetivoDieta).toBe('Dieta 1');

    const juntas = await request(app)
      .post('/api/dietas')
      .set(usuario)
      .send({
        pesoObjetivo: 60,
        comidas: [
          { comidaId: ids.comidaNuevo, diaSemana: 'miercoles', horario: '08:00' },
          { comidaId: ids.comidaNuevo, diaSemana: 'todos', horario: '08:00' },
        ],
      })
      .expect(201);
    // Con las kcal diarias vienen los gramos de cada macronutriente.
    const { kcalDiarias, macrosDiarios } = juntas.body.datos;
    const perfil = (await request(app).get('/api/usuarios/perfil').set(usuario).expect(200)).body.datos;
    expect(macrosDiarios.proteinas).toBe(Math.round(1.6 * perfil.peso));
    expect(macrosDiarios.grasas).toBe(Math.round((kcalDiarias * 0.3) / 9));
    expect(macrosDiarios.carbohidratos).toBeGreaterThan(0);
    const miercoles = juntas.body.datos.semana.find((d: { diaSemana: string }) => d.diaSemana === 'miercoles');
    expect(miercoles.comidas.map((c: { horario: string }) => c.horario)).toEqual(['08:00', '08:00']);
    ids.dietaGenerica = primera.body.datos.id;
  });

  it('el admin ve las dietas de cada usuario, y un usuario común no', async () => {
    const usuario = await login('nuevo@test.com', 'Nuevo12345');
    const admin = await login('admin@test.com', 'Admin12345');
    const perfil = await request(app).get('/api/usuarios/perfil').set(usuario).expect(200);
    const idUsuario = perfil.body.datos.id;

    await request(app).get(`/api/usuarios/${idUsuario}/dietas`).set(usuario).expect(403);
    const dietas = await request(app).get(`/api/usuarios/${idUsuario}/dietas`).set(admin).expect(200);
    expect(dietas.body.datos.map((d: { objetivoDieta: string }) => d.objetivoDieta)).toEqual(expect.arrayContaining(['Dieta 1', 'Dieta 2']));

    const dieta = await request(app).get(`/api/usuarios/${idUsuario}/dietas/${ids.dietaGenerica}`).set(admin).expect(200);
    expect(dieta.body.datos.objetivoDieta).toBe('Dieta 1');
    expect(dieta.body.datos.semana).toHaveLength(7);

    const otro = await request(app).get('/api/usuarios/perfil').set(await login('otro@test.com', 'Otro123456')).expect(200);
    await request(app).get(`/api/usuarios/${otro.body.datos.id}/dietas/${ids.dietaGenerica}`).set(admin).expect(404);
    await request(app).get('/api/usuarios/999999/dietas').set(admin).expect(404);
  });
});

describe('códigos para compartir que rearman la comida o la dieta', () => {
  it('una comida se importa aunque la original se haya borrado, y un alimento borrado queda afuera con aviso', async () => {
    const admin = await login('admin@test.com', 'Admin12345');
    const nuevo = await login('nuevo@test.com', 'Nuevo12345');
    const tipo = await request(app).post('/api/tipos-alimento').set(admin).send({ nombre: 'Manzana', unidadMedida: 'g', esVegetariano: true, esVegano: true }).expect(201);
    const roja = await request(app).post('/api/alimentos').set(admin).send({ tipoAlimentoId: tipo.body.datos.id, variedad: 'Roja', kcalPor100g: 52, nutrientes: [] }).expect(201);
    const comida = await request(app)
      .post('/api/comidas')
      .set(nuevo)
      .send({ nombre: 'Merienda', descripcion: 'Con manzana', alimentos: [{ alimentoId: ids.avena, cantidadAlimento: 30 }, { alimentoId: roja.body.datos.id, cantidadAlimento: 150 }] })
      .expect(201);
    const codigo = comida.body.datos.codigoCompartir;

    // Se borra la comida, y después el admin borra la manzana (ya nadie la usa, así que se borra del todo).
    await request(app).delete(`/api/comidas/${comida.body.datos.id}`).set(nuevo).expect(204);
    await request(app).delete(`/api/alimentos/${roja.body.datos.id}`).set(admin).expect(204);

    const otro = await login('otro@test.com', 'Otro123456');
    const copia = await request(app).post('/api/comidas/copiar').set(otro).send({ codigo }).expect(201);
    expect(copia.body.datos).toMatchObject({ nombre: 'Merienda', descripcion: 'Con manzana' });
    expect(copia.body.datos.alimentos.map((a: { alimentoId: number }) => a.alimentoId)).toEqual([ids.avena]);
    expect(copia.body.mensaje).toBe('1 alimento ya no existe y no se copió.');
  });

  it('una dieta se importa con sus comidas, días y horarios, y un código roto o de otra cosa no sirve', async () => {
    const nuevo = await login('nuevo@test.com', 'Nuevo12345');
    const original = await request(app)
      .post('/api/dietas')
      .set(nuevo)
      .send({
        pesoObjetivo: 62,
        objetivoDieta: 'Para compartir',
        duracionEnDias: 15,
        comidas: [
          { comidaId: ids.comidaNuevo, diaSemana: 'lunes', horario: '08:00' },
          { comidaId: ids.comidaNuevo, diaSemana: 'jueves', horario: '20:30' },
        ],
      })
      .expect(201);
    const codigo = original.body.datos.codigoCompartir;
    expect(codigo).toMatch(/^D1\./);
    await request(app).delete(`/api/dietas/${original.body.datos.id}`).set(nuevo).expect(204);

    const otro = await login('otro@test.com', 'Otro123456');
    const copia = await request(app).post('/api/dietas/copiar').set(otro).send({ codigo }).expect(201);
    expect(copia.body.datos).toMatchObject({ objetivoDieta: 'Para compartir', pesoObjetivo: 62, duracionEnDias: 15, cantidadComidas: 2 });
    const conComidas = copia.body.datos.semana
      .filter((d: { comidas: unknown[] }) => d.comidas.length)
      .map((d: { diaSemana: string; comidas: { horario: string; comidaId: number }[] }) => [d.diaSemana, d.comidas[0].horario]);
    expect(conComidas).toEqual([
      ['lunes', '08:00'],
      ['jueves', '20:30'],
    ]);
    // Una sola comida, usada dos veces.
    const idsComidas = new Set(copia.body.datos.semana.flatMap((d: { comidas: { comidaId: number }[] }) => d.comidas.map((c) => c.comidaId)));
    expect(idsComidas.size).toBe(1);

    await request(app).post('/api/comidas/copiar').set(otro).send({ codigo }).expect(400);
    await request(app).post('/api/dietas/copiar').set(otro).send({ codigo: codigo.slice(0, -5) }).expect(400);
  });
});

describe('SeguimientoComida guarda su día y horario', () => {
  it('si después se cambia el horario en la dieta, el seguimiento cumplido queda como fue', async () => {
    const nuevo = await login('nuevo@test.com', 'Nuevo12345');
    const dieta = await request(app)
      .post('/api/dietas')
      .set(nuevo)
      .send({ pesoObjetivo: 60, objetivoDieta: 'Seguimiento', comidas: [{ comidaId: ids.comidaNuevo, diaSemana: 'todos', horario: '00:00' }] })
      .expect(201);
    await request(app).post(`/api/dietas/${dieta.body.datos.id}/seguir`).set(nuevo).expect(200);
    const dia = await request(app).get('/api/seguimiento').set(nuevo).expect(200);
    expect(dia.body.datos.comidas).toHaveLength(1);
    expect(dia.body.datos.comidas[0].horario).toBe('00:00');
    await request(app).put(`/api/seguimiento/${dia.body.datos.comidas[0].seguimientoId}`).set(nuevo).send({ consumida: true }).expect(200);

    // Se mueve la comida de hoy a las 00:30: el cumplido de hoy sigue diciendo 00:00.
    const actual = await request(app).get(`/api/dietas/${dieta.body.datos.id}`).set(nuevo).expect(200);
    const comidas = actual.body.datos.semana.flatMap((d: { diaSemana: string; comidas: { id: number; comidaId: number }[] }) =>
      d.comidas.map((c) => ({ id: c.id, comidaId: c.comidaId, diaSemana: d.diaSemana, horario: d.diaSemana === dia.body.datos.diaSemana ? '00:30' : '00:00' })),
    );
    await request(app).patch(`/api/dietas/${dieta.body.datos.id}`).set(nuevo).send({ comidas }).expect(200);
    const despues = await request(app).get('/api/seguimiento').set(nuevo).expect(200);
    expect(despues.body.datos.comidas.map((c: { horario: string; estado: string }) => [c.horario, c.estado])).toContainEqual(['00:00', 'cumplido']);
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
