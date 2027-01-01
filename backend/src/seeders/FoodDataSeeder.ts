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
import { actualizarMedida, factorCantidad } from './actualizar-medida.js';
import { AlimentoComida } from '../modules/comida/alimento-comida.entity.js';

/** Fuentes que se cargan, en este orden. */
const ARCHIVOS_DATOS = ['argenfoods.json', 'openfoodfacts.json'];

/**
 * Variedades de ARGENFOODS que una carga anterior puso en otro tipo: [tipo viejo, variedad vieja, tipo nuevo, variedad nueva].
 * Las frutas frescas van por unidad, así que sus versiones secas o envasadas tienen su propio tipo; la clara, la yema,
 * la leche condensada y las galletitas también se separaron. Mover la variedad conserva las comidas que la usan.
 */
const VARIEDADES_MOVIDAS: [string, string, string, string][] = [
  ['Ciruela', 'pasa, cruda', 'Ciruela pasa', 'Ciruela, pasa, cruda'],
  ['Ciruela', 'pasa, hervida', 'Ciruela pasa', 'Ciruela, pasa, hervida'],
  ['Durazno', 'Durazno orejón, pulpa y piel, hervido', 'Orejones de durazno', 'Durazno orejón, pulpa y piel, hervido'],
  ['Durazno', 'pulpa, envasado al natural', 'Durazno envasado', 'Durazno, pulpa, envasado al natural'],
  ['Pera', 'Pera, orejón, crudo', 'Orejones de pera', 'Pera, orejón, crudo'],
  ['Huevo de gallina', 'clara, cocido', 'Clara de huevo', 'Huevo de gallina, clara, cocido'],
  ['Huevo de gallina', 'clara, cruda', 'Clara de huevo', 'Huevo de gallina, clara, cruda'],
  ['Huevo de gallina', 'yema, cruda', 'Yema de huevo', 'Huevo de gallina, yema, cruda'],
  ['Leche', 'condensada, Nestlé', 'Leche condensada', 'Leche, condensada, Nestlé'],
  ['Trigo', 'galletitas de agua "Express"', 'Galletitas', 'Trigo, galletitas de agua "Express"'],
  ['Trigo', 'galletitas de agua "Traviata"', 'Galletitas', 'Trigo, galletitas de agua "Traviata"'],
  ['Trigo', 'galletitas de harina blanca', 'Galletitas', 'Trigo, galletitas de harina blanca'],
  ['Trigo', 'galletitas de harina integral', 'Galletitas', 'Trigo, galletitas de harina integral'],
  ['Trigo', 'galletitas dulces "Manón"', 'Galletitas', 'Trigo, galletitas dulces "Manón"'],
  ['Trigo', 'galletitas dulces "Minue"', 'Galletitas', 'Trigo, galletitas dulces "Minue"'],
  ['Trigo', 'galletitas oblea "Opera"', 'Galletitas', 'Trigo, galletitas oblea "Opera"'],
];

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
    const fuentes = ARCHIVOS_DATOS.map(
      (archivo) => JSON.parse(readFileSync(new URL(`./data/${archivo}`, import.meta.url), 'utf-8')) as DatosFuente,
    );
    await this.moverVariedades(em, fuentes);
    for (const datos of fuentes) {
      await this.cargarFuente(em, datos);
    }
    await this.borrarTiposVacios(em, fuentes);
  }

  /** Pasa a su tipo nuevo las variedades de VARIEDADES_MOVIDAS que una carga anterior dejó en el viejo. */
  private async moverVariedades(em: EntityManager, fuentes: DatosFuente[]): Promise<void> {
    for (const [tipoViejo, variedadVieja, tipoNuevo, variedadNueva] of VARIEDADES_MOVIDAS) {
      const alimento = await em.findOne(Alimento, { variedad: variedadVieja, tipoAlimento: { nombre: tipoViejo } }, { populate: ['tipoAlimento'] });
      if (!alimento) continue;
      const datosTipo = fuentes.flatMap((f) => f.tiposAlimento).find((t) => t.nombre === tipoNuevo);
      if (!datosTipo) continue;
      const { variedades: _, ...campos } = datosTipo;
      const destino = (await em.findOne(TipoAlimento, { nombre: tipoNuevo })) ?? em.create(TipoAlimento, campos);
      if (await em.count(Alimento, { variedad: variedadNueva, tipoAlimento: destino })) {
        // Ya se cargó la variedad nueva: la vieja se da de baja, y sigue en las comidas que la usan.
        alimento.activo = false;
        continue;
      }
      const origen = alimento.tipoAlimento;
      const factor = factorCantidad(origen.unidadMedida, Number(origen.porcionReferencia), destino.unidadMedida, Number(destino.porcionReferencia));
      if (factor !== 1) {
        for (const uso of await em.find(AlimentoComida, { alimento })) {
          uso.cantidadAlimento = Math.max(0.01, Math.round(Number(uso.cantidadAlimento) * factor * 100) / 100);
        }
      }
      alimento.tipoAlimento = destino;
      alimento.variedad = variedadNueva;
    }
    await em.flush();
  }

  /**
   * Borra los tipos que quedaron sin variedades después de mover las de VARIEDADES_MOVIDAS (por ejemplo, "Leche", que
   * solo tenía la condensada). Solo los que ninguna fuente ni el catálogo demo traen: un tipo vacío no se muestra.
   */
  private async borrarTiposVacios(em: EntityManager, fuentes: DatosFuente[]): Promise<void> {
    const conDatos = new Set([...TIPOS_DEMO, ...fuentes.flatMap((f) => f.tiposAlimento.map((t) => t.nombre))]);
    const viejos = new Set(VARIEDADES_MOVIDAS.map(([tipoViejo]) => tipoViejo));
    for (const nombre of viejos) {
      if (conDatos.has(nombre)) continue;
      const tipo = await em.findOne(TipoAlimento, { nombre });
      if (tipo && (await em.count(Alimento, { tipoAlimento: tipo })) === 0) {
        em.remove(tipo);
        console.warn(`Se borró el tipo "${nombre}": sus variedades pasaron a otros tipos.`);
      }
    }
    await em.flush();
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
      if (existente && !TIPOS_DEMO.has(existente.nombre)) {
        await actualizarMedida(em, existente, datosTipo.unidadMedida, datosTipo.porcionReferencia);
      }
      const mismaUnidad = !existente || existente.unidadMedida === datosTipo.unidadMedida;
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
