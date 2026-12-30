// Carga los alimentos de las fuentes de datos (data/*.json, ver ARCHIVOS_DATOS).
// ARGENFOODS (Universidad Nacional de Luján): data/argenfoods.json, lo arma backend/scripts/import-food-data.py
// a partir de los PDF de la tabla; los valores van tal cual la tabla.
// Las únicas cifras que no son de la tabla son las kcal de las variedades que dicen "(kcal estimadas)"
// y los nutrientes de las variedades que dicen "(... de USDA)": la tabla trae un valor imposible y se usa el de USDA.
// Open Food Facts (productos envasados de Argentina): data/openfoodfacts.json, lo arma backend/scripts/import-openfoodfacts.py
// a partir de las exportaciones del sitio: los valores del envase y, si el envase no trae las kcal, kcal estimadas
// (la variedad dice "(kcal estimadas)" y no trae nutrientes; ver data/openfoodfacts-informe.md).
// Se puede correr varias veces: lo que ya existe no se duplica, y los tipos ya cargados toman la unidad y la porción nuevas.
import { readFileSync } from 'node:fs';
import type { EntityManager } from '@mikro-orm/core';
import { Seeder } from '@mikro-orm/seeder';
import { Nutriente, TipoNutriente } from '../modules/nutriente/nutriente.entity.js';
import { TipoAlimento, UnidadAlimento } from '../modules/tipo-alimento/tipo-alimento.entity.js';
import { Alimento } from '../modules/alimento/alimento.entity.js';
import { NutrienteAlimento } from '../modules/alimento/nutriente-alimento.entity.js';
import { TIPOS_ALIMENTO } from './datos-demo.js';
import { actualizarMedida } from './actualizar-medida.js';

/** Fuentes que se cargan, en este orden. */
const ARCHIVOS_DATOS = ['argenfoods.json', 'openfoodfacts.json'];

/** Los tipos del catálogo demo mandan: su unidad y su porción las pone CatalogoSeeder. */
const TIPOS_DEMO = new Set(TIPOS_ALIMENTO.map((t) => t.nombre));

interface DatosFuente {
  /** Cita de la fuente. Cada fuente trae sus propios campos; el seeder solo usa el nombre. */
  fuente: { nombre: string };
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
      // Los demás campos (de dónde sale cada dato, kcal estimadas, nutrientes corregidos) son para leer el JSON
      // y no se guardan en la base.
    }[];
  }[];
}

export class FoodDataSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    for (const archivo of ARCHIVOS_DATOS) {
      const datos = JSON.parse(readFileSync(new URL(`./data/${archivo}`, import.meta.url), 'utf-8')) as DatosFuente;
      await this.cargarFuente(em, datos);
    }
  }

  private async cargarFuente(em: EntityManager, datos: DatosFuente): Promise<void> {
    const nutrientes = new Map<string, Nutriente>();
    for (const n of datos.nutrientes) {
      const existente = await em.findOne(Nutriente, { nombre: n.nombre });
      if (existente && existente.unidadMedida !== n.unidadMedida) {
        throw new Error(`El nutriente "${n.nombre}" ya existe medido en ${existente.unidadMedida}, y ${datos.fuente.nombre} lo trae en ${n.unidadMedida}.`);
      }
      nutrientes.set(n.nombre, existente ?? em.create(Nutriente, n));
    }

    for (const { variedades, ...datosTipo } of datos.tiposAlimento) {
      const existente = await em.findOne(TipoAlimento, { nombre: datosTipo.nombre }, { populate: ['alimentos'] });
      // Un tipo que cargó una corrida anterior toma la unidad y la porción nuevas (ver actualizarMedida).
      const mismaUnidad = existente
        ? !TIPOS_DEMO.has(existente.nombre)
          ? await actualizarMedida(em, existente, datosTipo.unidadMedida, datosTipo.porcionReferencia)
          : existente.unidadMedida === datosTipo.unidadMedida
        : true;
      if (existente && !mismaUnidad) {
        // Por ejemplo, un tipo demo medido en ml: los valores de la tabla son cada 100 g y no se mezclan.
        console.warn(`No se cargó "${datosTipo.nombre}" de ${datos.fuente.nombre}: ese tipo ya existe medido en ${existente.unidadMedida}.`);
        continue;
      }
      if (existente && (existente.esVegano !== datosTipo.esVegano || existente.esVegetariano !== datosTipo.esVegetariano)) {
        throw new Error(`El tipo "${datosTipo.nombre}" ya existe con otro valor de vegano o vegetariano.`);
      }
      const tipoAlimento = existente ?? em.create(TipoAlimento, datosTipo);
      const yaCargadas = new Set(existente ? existente.alimentos.getItems().map((a) => a.variedad) : []);

      for (const { variedad, kcalPor100g, nutrientes: valores } of variedades) {
        if (yaCargadas.has(variedad)) continue;
        yaCargadas.add(variedad);
        const alimento = em.create(Alimento, { variedad, kcalPor100g, tipoAlimento });
        for (const [nutriente, cantidadPor100g] of Object.entries(valores)) {
          em.create(NutrienteAlimento, { alimento, nutriente: nutrientes.get(nutriente)!, cantidadPor100g });
        }
      }
    }
    await em.flush();
  }
}
