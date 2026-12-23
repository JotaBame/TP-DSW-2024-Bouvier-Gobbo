// Carga datos de ejemplo para probar la app: nutrientes, alimentos y un usuario
// con comidas y una dieta. Los valores nutricionales son aproximados (solo para demo).
// Se puede correr varias veces: lo que ya existe no se duplica.
import 'dotenv/config';
import { iniciarOrm, cerrarOrm, orm } from '../shared/db/orm.js';
import { conContexto } from '../shared/db/con-contexto.js';
import { Nutriente, TipoNutriente } from '../modules/nutriente/nutriente.entity.js';
import { Alimento, UnidadAlimento } from '../modules/alimento/alimento.entity.js';
import { AlimentoNutriente } from '../modules/alimento/alimento-nutriente.entity.js';
import { NivelActividad, Rol, Sexo, Usuario } from '../modules/usuario/usuario.entity.js';
import { Comida } from '../modules/comida/comida.entity.js';
import { ComidaAlimento } from '../modules/comida/comida-alimento.entity.js';
import { Dieta } from '../modules/dieta/dieta.entity.js';
import { ComidaDieta, DIAS_EN_ORDEN } from '../modules/dieta/comida-dieta.entity.js';
import { crearUsuario } from '../modules/usuario/usuario.service.js';
import { hoyIso } from '../shared/fechas.js';

const USUARIO_DEMO = { email: 'demo@bizzfitness.local', password: 'demo12345' };

const NUTRIENTES: [string, string, TipoNutriente][] = [
  ['Proteínas', 'g', TipoNutriente.MACRO],
  ['Carbohidratos', 'g', TipoNutriente.MACRO],
  ['Grasas', 'g', TipoNutriente.MACRO],
  ['Fibra', 'g', TipoNutriente.MACRO],
  ['Calcio', 'mg', TipoNutriente.MICRO],
  ['Hierro', 'mg', TipoNutriente.MICRO],
  ['Vitamina C', 'mg', TipoNutriente.MICRO],
  ['Potasio', 'mg', TipoNutriente.MICRO],
];

// nombre, marca, unidad, kcal por base, vegetariano, vegano, { nutriente: cantidad por base }
const ALIMENTOS: [string, string, UnidadAlimento, number, boolean, boolean, Record<string, number>][] = [
  ['Avena arrollada', 'Quaker', UnidadAlimento.GRAMO, 389, true, true, { Proteínas: 16.9, Carbohidratos: 66.3, Grasas: 6.9, Fibra: 10.6, Hierro: 4.7 }],
  ['Leche descremada', 'La Serenísima', UnidadAlimento.MILILITRO, 35, true, false, { Proteínas: 3.4, Carbohidratos: 5, Grasas: 0.1, Calcio: 125 }],
  ['Huevo', 'Genérico', UnidadAlimento.UNIDAD, 72, true, false, { Proteínas: 6.3, Grasas: 4.8, Hierro: 0.9 }],
  ['Banana', 'Genérico', UnidadAlimento.GRAMO, 89, true, true, { Proteínas: 1.1, Carbohidratos: 22.8, Fibra: 2.6, Potasio: 358, 'Vitamina C': 8.7 }],
  ['Pechuga de pollo', 'Genérico', UnidadAlimento.GRAMO, 165, false, false, { Proteínas: 31, Grasas: 3.6 }],
  ['Arroz blanco cocido', 'Gallo', UnidadAlimento.GRAMO, 130, true, true, { Proteínas: 2.7, Carbohidratos: 28.2, Grasas: 0.3 }],
  ['Lentejas cocidas', 'Genérico', UnidadAlimento.GRAMO, 116, true, true, { Proteínas: 9, Carbohidratos: 20.1, Fibra: 7.9, Hierro: 3.3 }],
  ['Yogur natural', 'Ser', UnidadAlimento.GRAMO, 61, true, false, { Proteínas: 3.5, Carbohidratos: 4.7, Grasas: 3.3, Calcio: 121 }],
  ['Manzana', 'Genérico', UnidadAlimento.UNIDAD, 95, true, true, { Carbohidratos: 25, Fibra: 4.4, 'Vitamina C': 8.4 }],
  ['Aceite de oliva', 'Cocinero', UnidadAlimento.MILILITRO, 820, true, true, { Grasas: 91 }],
];

// nombre de la comida, descripción, [alimento, cantidad]
const COMIDAS: [string, string, [string, number][]][] = [
  ['Desayuno de avena', 'Avena con leche y banana', [['Avena arrollada', 50], ['Leche descremada', 250], ['Banana', 100]]],
  ['Pollo con arroz', 'Almuerzo alto en proteínas', [['Pechuga de pollo', 150], ['Arroz blanco cocido', 200], ['Aceite de oliva', 10]]],
  ['Merienda liviana', 'Yogur con manzana', [['Yogur natural', 200], ['Manzana', 1]]],
  ['Guiso de lentejas', 'Cena vegana', [['Lentejas cocidas', 250], ['Arroz blanco cocido', 100], ['Aceite de oliva', 5]]],
];

// comida, hora (se repiten todos los días)
const PLAN_DIARIO: [string, string][] = [
  ['Desayuno de avena', '08:00'],
  ['Pollo con arroz', '13:00'],
  ['Merienda liviana', '17:30'],
  ['Guiso de lentejas', '21:00'],
];

await iniciarOrm();
try {
  await conContexto(async () => {
    const em = orm().em;

    const nutrientes = new Map<string, Nutriente>();
    for (const [nombre, unidadMedida, tipo] of NUTRIENTES) {
      nutrientes.set(nombre, (await em.findOne(Nutriente, { nombre })) ?? em.create(Nutriente, { nombre, unidadMedida, tipo }));
    }

    const alimentos = new Map<string, Alimento>();
    for (const [nombre, marca, unidadMedida, kcalPorBase, esVegetariano, esVegano, valores] of ALIMENTOS) {
      let alimento = await em.findOne(Alimento, { nombre, marca });
      if (!alimento) {
        alimento = em.create(Alimento, { nombre, marca, unidadMedida, kcalPorBase, esVegetariano, esVegano });
        for (const [nutriente, cantidadPorBase] of Object.entries(valores)) {
          em.create(AlimentoNutriente, { alimento, nutriente: nutrientes.get(nutriente)!, cantidadPorBase });
        }
      }
      alimentos.set(nombre, alimento);
    }
    await em.flush();

    if (await em.count(Usuario, { email: USUARIO_DEMO.email })) {
      console.log('El usuario demo ya existía: se cargaron solo los alimentos que faltaban.');
      return;
    }
    const usuario = await crearUsuario({
      ...USUARIO_DEMO,
      rol: Rol.USUARIO,
      nombres: 'Juana',
      apellido: 'Demo',
      sexo: Sexo.FEMENINO,
      nivelActividad: NivelActividad.MODERADO,
      peso: 62,
      altura: 165,
      fechaNacimiento: '2000-05-15',
    });

    const comidas = new Map<string, Comida>();
    for (const [nombre, descripcion, items] of COMIDAS) {
      const comida = em.create(Comida, { nombre, descripcion, usuario });
      for (const [alimento, cantidad] of items) em.create(ComidaAlimento, { comida, alimento: alimentos.get(alimento)!, cantidad });
      comidas.set(nombre, comida);
    }

    const dieta = em.create(Dieta, { nombre: 'Plan semanal', fechaInicio: hoyIso(), objetivo: 'Comer ordenado', pesoObjetivo: 60, usuario });
    for (const diaSemana of DIAS_EN_ORDEN) {
      for (const [comida, horaAproximada] of PLAN_DIARIO) {
        em.create(ComidaDieta, { dieta, comida: comidas.get(comida)!, diaSemana, horaAproximada });
      }
    }
    await em.flush();
    console.log(`Datos demo cargados. Usuario: ${USUARIO_DEMO.email} / ${USUARIO_DEMO.password}`);
  });
} finally {
  await cerrarOrm();
}
