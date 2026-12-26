// Carga los usuarios demo con su peso, sus comidas y su dieta (que siguen).
// Usa los alimentos que cargó CatalogoSeeder (la primera variedad de cada tipo). Si un usuario ya existe, no lo toca.
import type { EntityManager } from '@mikro-orm/core';
import { Seeder } from '@mikro-orm/seeder';
import { Alimento } from '../modules/alimento/alimento.entity.js';
import { Usuario } from '../modules/usuario/usuario.entity.js';
import { HistorialPesoUsuario } from '../modules/usuario/historial-peso-usuario.entity.js';
import { hashearContraseña } from '../modules/usuario/usuario.service.js';
import { Comida } from '../modules/comida/comida.entity.js';
import { AlimentoComida } from '../modules/comida/alimento-comida.entity.js';
import { Dieta } from '../modules/dieta/dieta.entity.js';
import { ComidaDieta, type DiaSemana } from '../modules/dieta/comida-dieta.entity.js';
import { generarCodigoCompartir } from '../shared/db/codigo-compartir.js';
import { hoyIso } from '../shared/fechas.js';
import { TIPOS_ALIMENTO, USUARIOS_DEMO, type ComidaDelDia, type UsuarioDemo } from './datos-demo.js';

export class UsuariosDemoSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    const alimentos = new Map<string, Alimento>();
    for (const tipo of TIPOS_ALIMENTO) {
      const primera = await em.findOne(Alimento, { tipoAlimento: { nombre: tipo.nombre }, variedad: tipo.variedades[0].variedad });
      if (primera) alimentos.set(tipo.nombre, primera);
    }
    for (const demo of USUARIOS_DEMO) await this.cargarUsuario(em, demo, alimentos);
  }

  private async cargarUsuario(em: EntityManager, demo: UsuarioDemo, alimentos: Map<string, Alimento>): Promise<void> {
    if (await em.count(Usuario, { email: demo.email })) {
      console.log(`${demo.email} ya existía: no se cambió.`);
      return;
    }
    const { comidas: comidasDemo, semana, dieta: datosDieta, contraseña, peso, ...datosUsuario } = demo;
    const usuario = em.create(Usuario, { ...datosUsuario, esAdmin: false, contraseña: await hashearContraseña(contraseña) });
    em.create(HistorialPesoUsuario, { usuario, fecha: hoyIso(), peso });

    const comidas = new Map<string, Comida>();
    for (const [nombre, { descripcion, alimentos: items }] of Object.entries(comidasDemo)) {
      const comida = em.create(Comida, { nombre, descripcion, usuario, codigoCompartir: await generarCodigoCompartir(em, Comida) });
      for (const [alimento, cantidadAlimento] of items) {
        em.create(AlimentoComida, { comida, alimento: alimentos.get(alimento)!, cantidadAlimento });
      }
      comidas.set(nombre, comida);
      // Se guarda de a una: así el siguiente código ya ve los anteriores y no se repite.
      await em.flush();
    }

    const dieta = em.create(Dieta, { ...datosDieta, usuario, codigoCompartir: await generarCodigoCompartir(em, Dieta) });
    for (const [diaSemana, delDia] of Object.entries(semana) as [DiaSemana, ComidaDelDia[]][]) {
      for (const [comida, horario] of delDia) {
        em.create(ComidaDieta, { dieta, comida: comidas.get(comida)!, diaSemana, horario });
      }
    }
    await em.flush();
    usuario.dietaActual = dieta;
    await em.flush();
    console.log(`Cargado: ${demo.email} / ${contraseña} (dieta ${datosDieta.objetivoDieta})`);
  }
}
