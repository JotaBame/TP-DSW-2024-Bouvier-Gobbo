// Todas las entidades de la app. MikroORM crea una tabla por cada una.
import { Usuario } from '../../modules/usuario/usuario.entity.js';
import { HistorialPesoUsuario } from '../../modules/usuario/historial-peso-usuario.entity.js';
import { Nutriente } from '../../modules/nutriente/nutriente.entity.js';
import { TipoAlimento } from '../../modules/tipo-alimento/tipo-alimento.entity.js';
import { Alimento } from '../../modules/alimento/alimento.entity.js';
import { NutrienteAlimento } from '../../modules/alimento/nutriente-alimento.entity.js';
import { Comida } from '../../modules/comida/comida.entity.js';
import { AlimentoComida } from '../../modules/comida/alimento-comida.entity.js';
import { Dieta } from '../../modules/dieta/dieta.entity.js';
import { ComidaDieta } from '../../modules/dieta/comida-dieta.entity.js';
import { SeguimientoDiario } from '../../modules/seguimiento/seguimiento-diario.entity.js';
import { EntidadBase } from './entidad-base.js';

export const entidades = [
  EntidadBase,
  Usuario,
  HistorialPesoUsuario,
  Nutriente,
  TipoAlimento,
  Alimento,
  NutrienteAlimento,
  Comida,
  AlimentoComida,
  Dieta,
  ComidaDieta,
  SeguimientoDiario,
];
