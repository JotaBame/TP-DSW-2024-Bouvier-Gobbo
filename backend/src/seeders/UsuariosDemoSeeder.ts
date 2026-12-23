// Carga los usuarios demo con sus comidas y su dieta (seleccionada).
// Usa los alimentos que cargó CatalogoSeeder. Si un usuario ya existe, no lo toca.
import type { EntityManager } from '@mikro-orm/core';
import { Seeder } from '@mikro-orm/seeder';
import { Alimento } from '../modules/alimento/alimento.entity.js';
import { Rol, Usuario } from '../modules/usuario/usuario.entity.js';
import { hashearContraseña } from '../modules/usuario/usuario.service.js';
import { Comida } from '../modules/comida/comida.entity.js';
import { AlimentoComida } from '../modules/comida/alimento-comida.entity.js';
import { Dieta } from '../modules/dieta/dieta.entity.js';
import { ComidaDieta, type DiaSemana } from '../modules/dieta/comida-dieta.entity.js';
import { USUARIOS_DEMO, type ComidaDelDia, type UsuarioDemo } from './datos-demo.js';

export class UsuariosDemoSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    const alimentos = new Map((await em.find(Alimento, {})).map((a) => [a.nombre, a]));
    for (const demo of USUARIOS_DEMO) await this.cargarUsuario(em, demo, alimentos);
  }

  private async cargarUsuario(em: EntityManager, demo: UsuarioDemo, alimentos: Map<string, Alimento>): Promise<void> {
    if (await em.count(Usuario, { email: demo.email })) {
      console.log(`${demo.email} ya existía: no se cambió.`);
      return;
    }
    const { comidas: comidasDemo, semana, dieta: datosDieta, contraseña, ...datosUsuario } = demo;
    const usuario = em.create(Usuario, { ...datosUsuario, rol: Rol.USUARIO, contraseña: await hashearContraseña(contraseña) });

    const comidas = new Map<string, Comida>();
    for (const [nombre, { descripcion, alimentos: items }] of Object.entries(comidasDemo)) {
      const comida = em.create(Comida, { nombre, descripcion, usuario });
      for (const [alimento, cantidadUnidad] of items) {
        em.create(AlimentoComida, { comida, alimento: alimentos.get(alimento)!, cantidadUnidad });
      }
      comidas.set(nombre, comida);
    }

    const dieta = em.create(Dieta, { ...datosDieta, seleccionada: true, usuario });
    for (const [diaSemana, delDia] of Object.entries(semana) as [DiaSemana, ComidaDelDia[]][]) {
      for (const [comida, horario] of delDia) {
        em.create(ComidaDieta, { dieta, comida: comidas.get(comida)!, diaSemana, horario });
      }
    }
    await em.flush();
    console.log(`Cargado: ${demo.email} / ${contraseña} (dieta ${datosDieta.objetivoDieta})`);
  }
}
