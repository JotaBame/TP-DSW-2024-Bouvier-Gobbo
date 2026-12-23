// Carga los nutrientes y los alimentos de la demo. Lo que ya existe no se duplica.
import type { EntityManager } from '@mikro-orm/core';
import { Seeder } from '@mikro-orm/seeder';
import { Nutriente } from '../modules/nutriente/nutriente.entity.js';
import { Alimento } from '../modules/alimento/alimento.entity.js';
import { AlimentoNutriente } from '../modules/alimento/alimento-nutriente.entity.js';
import { ALIMENTOS, NUTRIENTES } from './datos-demo.js';

export class CatalogoSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    const nutrientes = new Map<string, Nutriente>();
    for (const n of NUTRIENTES) {
      nutrientes.set(n.nombre, (await em.findOne(Nutriente, { nombre: n.nombre })) ?? em.create(Nutriente, n));
    }

    for (const { nutrientes: valores, ...datos } of ALIMENTOS) {
      if (await em.count(Alimento, { nombre: datos.nombre, marca: datos.marca })) continue;
      const alimento = em.create(Alimento, datos);
      for (const [nutriente, cantidadCada100g] of Object.entries(valores)) {
        em.create(AlimentoNutriente, { alimento, nutriente: nutrientes.get(nutriente)!, cantidadCada100g });
      }
    }
    await em.flush();
  }
}
