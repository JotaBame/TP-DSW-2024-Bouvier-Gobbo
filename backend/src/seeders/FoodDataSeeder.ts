// Carga los alimentos de ARGENFOODS (Universidad Nacional de Luján) desde data/argenfoods.json.
// El JSON lo arma backend/scripts/import-food-data.py a partir de los PDF de la tabla; los valores van tal cual la tabla.
// Las únicas cifras que no son de la tabla son las kcal de las variedades que dicen "(kcal estimadas)"
// y los nutrientes de las variedades que dicen "(... de USDA)": la tabla trae un valor imposible y se usa el de USDA.
// Se puede correr varias veces: lo que ya existe no se duplica.
import { readFileSync } from 'node:fs';
import type { EntityManager } from '@mikro-orm/core';
import { Seeder } from '@mikro-orm/seeder';
import { Nutriente, TipoNutriente } from '../modules/nutriente/nutriente.entity.js';
import { TipoAlimento, UnidadAlimento } from '../modules/tipo-alimento/tipo-alimento.entity.js';
import { Alimento } from '../modules/alimento/alimento.entity.js';
import { NutrienteAlimento } from '../modules/alimento/nutriente-alimento.entity.js';

const ARCHIVO_DATOS = new URL('./data/argenfoods.json', import.meta.url);

interface DatosArgenfoods {
  fuente: { nombre: string; titular: string; autores: string; url: string; licencia: string; fuentes: string[]; nota: string };
  nutrientes: { nombre: string; unidadMedida: string; tipo: TipoNutriente }[];
  tiposAlimento: {
    nombre: string;
    unidadMedida: UnidadAlimento;
    porcionReferencia: number;
    esVegetariano: boolean;
    esVegano: boolean;
    variedades: {
      variedad: string;
      kcalPor100g: number;
      /** Nombre del nutriente y su cantidad cada 100 g. */
      nutrientes: Record<string, number>;
      /** De dónde sale en la tabla (grupo y número). No se guarda. */
      argenfoods: { grupo: string; numero: number };
      /** Solo en las filas sin kcal en la tabla: cómo se estimaron. No se guarda; la variedad dice "(kcal estimadas)". */
      kcalEstimadas?: { metodo: string; detalle: string };
      /** Nutrientes cuyo valor de la tabla no es posible: el que se carga es de otra fuente. */
      nutrientesCorregidos?: Record<string, { tabla: number; valor: number; fuente: string }>;
    }[];
  }[];
}

export class FoodDataSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    const datos = JSON.parse(readFileSync(ARCHIVO_DATOS, 'utf-8')) as DatosArgenfoods;

    const nutrientes = new Map<string, Nutriente>();
    for (const n of datos.nutrientes) {
      const existente = await em.findOne(Nutriente, { nombre: n.nombre });
      if (existente && existente.unidadMedida !== n.unidadMedida) {
        throw new Error(`El nutriente "${n.nombre}" ya existe medido en ${existente.unidadMedida}, y ARGENFOODS lo trae en ${n.unidadMedida}.`);
      }
      nutrientes.set(n.nombre, existente ?? em.create(Nutriente, n));
    }

    for (const { variedades, ...datosTipo } of datos.tiposAlimento) {
      const existente = await em.findOne(TipoAlimento, { nombre: datosTipo.nombre }, { populate: ['alimentos'] });
      if (existente && existente.unidadMedida !== datosTipo.unidadMedida) {
        // Por ejemplo, un tipo demo medido en ml: los valores de la tabla son cada 100 g y no se mezclan.
        console.warn(`No se cargó "${datosTipo.nombre}" de ARGENFOODS: ese tipo ya existe medido en ${existente.unidadMedida}.`);
        continue;
      }
      if (existente && (existente.esVegano !== datosTipo.esVegano || existente.esVegetariano !== datosTipo.esVegetariano)) {
        throw new Error(`El tipo "${datosTipo.nombre}" ya existe con otro valor de vegano o vegetariano.`);
      }
      const tipoAlimento = existente ?? em.create(TipoAlimento, datosTipo);
      const yaCargadas = new Set(existente ? existente.alimentos.getItems().map((a) => a.variedad) : []);

      for (const { nutrientes: valores, argenfoods: _origen, kcalEstimadas: _estimadas, nutrientesCorregidos: _corregidos, ...datosAlimento } of variedades) {
        if (yaCargadas.has(datosAlimento.variedad)) continue;
        const alimento = em.create(Alimento, { ...datosAlimento, tipoAlimento });
        for (const [nutriente, cantidadPor100g] of Object.entries(valores)) {
          em.create(NutrienteAlimento, { alimento, nutriente: nutrientes.get(nutriente)!, cantidadPor100g });
        }
      }
    }
    await em.flush();
  }
}
