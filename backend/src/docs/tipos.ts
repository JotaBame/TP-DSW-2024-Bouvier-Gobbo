// Las piezas con las que cada módulo describe sus rutas (ver los archivos *.docs.ts).
import { z } from 'zod';
import 'zod-openapi'; // Le suma a .meta() de zod los campos de OpenAPI.

/** Lo que hay que escribir a mano de una ruta. El resto (qué recibe y quién la puede usar) se lee del código. */
export interface DescripcionDeRuta {
  /** Qué hace, en una frase. */
  resumen: string;
  /** Aclaraciones: reglas de negocio, casos de uso, lo que un schema no puede decir. */
  detalle?: string;
  /** Un cuerpo válido para probar la ruta desde la página. Obligatorio si la ruta recibe un cuerpo (lo revisa un test). */
  ejemplo?: unknown;
  /** Qué responde si sale bien, por código HTTP. */
  respuestas: Partial<Record<200 | 201 | 204, z.ZodType | typeof SIN_CUERPO>>;
  /** Errores propios de esta ruta, por código HTTP. Los generales (401, 403...) se agregan solos. */
  errores?: Partial<Record<400 | 401 | 404 | 409, string>>;
}

/** Descripción de un módulo. Cada ruta se identifica como en su archivo *.routes.ts: 'GET /:id'. */
export interface DocsDeModulo {
  grupo: string;
  descripcion: string;
  rutas: Record<string, DescripcionDeRuta>;
}

/** Para las respuestas 204, que no traen nada. */
export const SIN_CUERPO = null;

/** Todas las respuestas que salen bien vienen como { "datos": ... }. */
export const datos = <T extends z.ZodType>(schema: T) => z.object({ datos: schema });

/** Como datos(), con un mensaje para mostrarle al usuario. */
export const datosConMensaje = <T extends z.ZodType>(schema: T) => z.object({ datos: schema, mensaje: z.string() });

/** Una página de un listado: hasta 20 por página, con `hayMas` para saber si hay otra. */
export const paginado = <T extends z.ZodType>(schema: T) =>
  z.object({
    datos: z.array(schema),
    hayMas: z.boolean().meta({ description: 'true si hay otra página: se pide con `pagina` + 1.' }),
    pagina: z.number().meta({ description: 'La página que se devolvió (empieza en 1).' }),
  });

/** Cómo busca el texto de `nombre` en alimentos y tipos de alimento. */
export const BUSQUEDA =
  '`nombre` busca por partes de palabra, sin importar tildes ni mayúsculas: cada palabra tiene que aparecer en el nombre del tipo o en su variedad, en cualquier orden (por ejemplo, "pure tomate arcor" encuentra "Tomate envasado: Puré de tomate (Arcor)"). Devuelve de a 20 por página (`pagina`, empieza en 1).';

/** Lo que devuelve la API cuando algo sale mal (ver shared/http/errores.ts). */
export const respuestaError = z
  .object({
    mensaje: z.string().meta({ description: 'Para mostrarle al usuario.' }),
    detalles: z
      .union([
        z.array(z.object({ campo: z.string(), problema: z.string() })),
        z.object({ requiereConfirmacion: z.literal(true) }),
      ])
      .optional()
      .meta({
        description:
          'Si los datos no son válidos (400), una lista con el `campo` y el `problema` de cada uno. Si hace falta confirmar (409), `{ "requiereConfirmacion": true }`.',
      }),
  })
  .meta({ id: 'Error', description: 'Lo que devuelve la API cuando algo sale mal.' });
