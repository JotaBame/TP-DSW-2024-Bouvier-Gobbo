// La descripción de cada módulo, según el camino en el que se monta en app.ts.
// Al agregar un módulo nuevo se agrega acá su archivo *.docs.ts (si falta, falla el test de la documentación).
import type { DocsDeModulo } from './tipos.js';
import { docsAuth } from '../modules/auth/auth.docs.js';
import { docsUsuarios } from '../modules/usuario/usuario.docs.js';
import { docsNutrientes } from '../modules/nutriente/nutriente.docs.js';
import { docsTiposAlimento } from '../modules/tipo-alimento/tipo-alimento.docs.js';
import { docsAlimentos } from '../modules/alimento/alimento.docs.js';
import { docsComidas } from '../modules/comida/comida.docs.js';
import { docsDietas } from '../modules/dieta/dieta.docs.js';
import { docsSeguimiento } from '../modules/seguimiento/seguimiento.docs.js';

export const DESCRIPCIONES: Record<string, DocsDeModulo> = {
  '/api/auth': docsAuth,
  '/api/usuarios': docsUsuarios,
  '/api/nutrientes': docsNutrientes,
  '/api/tipos-alimento': docsTiposAlimento,
  '/api/alimentos': docsAlimentos,
  '/api/comidas': docsComidas,
  '/api/dietas': docsDietas,
  '/api/seguimiento': docsSeguimiento,
};

/** Lo que vale para toda la API. Va al principio de la página y de docs/api.md. */
export const INTRODUCCION = `
Todas las respuestas son JSON. Si sale bien vienen como \`{ "datos": ... }\`; si sale mal, como \`{ "mensaje": "...", "detalles": ... }\`.

**Iniciar sesión.** \`POST /api/auth/login\` (o \`/registro\`) devuelve un \`token\`. Las rutas que piden cuenta lo esperan en el encabezado \`Authorization: Bearer <token>\`. En la página de prueba se pega una sola vez, en el botón **Authorize**.

**Zona horaria.** El front manda en todos los pedidos el encabezado \`X-Zona-Horaria\` con la zona del navegador (por ejemplo \`America/Argentina/Buenos_Aires\`). El backend lo usa para saber qué día es "hoy" para el usuario. Si no llega o no existe, usa la hora de Argentina.

**Confirmar cambios que alteran días pasados.** Las calorías y los nutrientes de cada día se calculan con las comidas y los alimentos como están ahora. Si un cambio altera días que ya se marcaron como consumidos, la API responde 409 con \`detalles: { "requiereConfirmacion": true }\` y un \`mensaje\` para mostrarle al usuario. Si acepta, el front repite el mismo pedido con \`?confirmar=true\`.
`.trim();
