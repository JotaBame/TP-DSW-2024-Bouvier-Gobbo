// Todas las entidades de la app. MikroORM crea una tabla por cada una.
import { Usuario } from '../../modules/usuario/usuario.entity.js';
import { Nutriente } from '../../modules/nutriente/nutriente.entity.js';
import { Alimento } from '../../modules/alimento/alimento.entity.js';
import { AlimentoNutriente } from '../../modules/alimento/alimento-nutriente.entity.js';
import { Comida } from '../../modules/comida/comida.entity.js';
import { ComidaAlimento } from '../../modules/comida/comida-alimento.entity.js';
import { Dieta } from '../../modules/dieta/dieta.entity.js';
import { ComidaDieta } from '../../modules/dieta/comida-dieta.entity.js';
import { RegistroComida } from '../../modules/seguimiento/registro-comida.entity.js';
import { EntidadBase } from './entidad-base.js';

export const entidades = [
  EntidadBase,
  Usuario,
  Nutriente,
  Alimento,
  AlimentoNutriente,
  Comida,
  ComidaAlimento,
  Dieta,
  ComidaDieta,
  RegistroComida,
];
