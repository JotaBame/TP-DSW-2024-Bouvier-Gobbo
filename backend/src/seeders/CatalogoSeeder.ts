// Carga los nutrientes y los tipos de alimento con sus variedades. Lo que ya existe no se duplica.
import type { EntityManager } from '@mikro-orm/core';
import { Seeder } from '@mikro-orm/seeder';
import { Nutriente } from '../modules/nutriente/nutriente.entity.js';
import { PORCION_POR_DEFECTO, TipoAlimento } from '../modules/tipo-alimento/tipo-alimento.entity.js';
import { Alimento } from '../modules/alimento/alimento.entity.js';
import { NutrienteAlimento } from '../modules/alimento/nutriente-alimento.entity.js';
import { NUTRIENTES, TIPOS_ALIMENTO } from './datos-demo.js';

export class CatalogoSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    const nutrientes = new Map<string, Nutriente>();
    for (const n of NUTRIENTES) {
      nutrientes.set(n.nombre, (await em.findOne(Nutriente, { nombre: n.nombre })) ?? em.create(Nutriente, n));
    }

    for (const { variedades, ...datosTipo } of TIPOS_ALIMENTO) {
      if (await em.count(TipoAlimento, { nombre: datosTipo.nombre })) continue;
      const tipoAlimento = em.create(TipoAlimento, { ...datosTipo, porcionReferencia: datosTipo.porcionReferencia ?? PORCION_POR_DEFECTO });
      for (const { nutrientes: valores, ...datos } of variedades) {
        const alimento = em.create(Alimento, { ...datos, tipoAlimento });
        for (const [nutriente, cantidadPor100g] of Object.entries(valores)) {
          em.create(NutrienteAlimento, { alimento, nutriente: nutrientes.get(nutriente)!, cantidadPor100g });
        }
      }
    }
    await em.flush();
  }
}
