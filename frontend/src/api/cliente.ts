// Cliente HTTP de la API. Agrega el token, convierte JSON y transforma
// las respuestas de error en ErrorApi con el mensaje que manda el backend.

const URL_API = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const CLAVE_TOKEN = 'bizz.token';
/** Por ejemplo "America/Argentina/Buenos_Aires". */
const ZONA_HORARIA_NAVEGADOR = Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Error de una llamada a la API, con el código HTTP y el mensaje para mostrar. */
export class ErrorApi extends Error {
  constructor(
    public readonly status: number,
    message: string,
    /** Validación: lista de { campo, problema }. Confirmación: { requiereConfirmacion: true }. */
    public readonly detalles?: unknown,
  ) {
    super(message);
  }

  /** La API pide que el usuario confirme un cambio que altera días ya consumidos (409). */
  get requiereConfirmacion(): boolean {
    return this.status === 409 && typeof this.detalles === 'object' && this.detalles !== null && (this.detalles as { requiereConfirmacion?: unknown }).requiereConfirmacion === true;
  }

  /** Los errores de validación, campo por campo. */
  get errores(): { campo: string; problema: string }[] {
    return Array.isArray(this.detalles) ? this.detalles : [];
  }
}

export const token = {
  leer: () => localStorage.getItem(CLAVE_TOKEN),
  guardar: (valor: string) => localStorage.setItem(CLAVE_TOKEN, valor),
  borrar: () => localStorage.removeItem(CLAVE_TOKEN),
};

/** Se dispara cuando la API responde 401: la sesión venció o el token no sirve. */
export const EVENTO_SESION_VENCIDA = 'bizz:sesion-vencida';

type Consulta = Record<string, string | number | boolean | undefined | null>;

function armarUrl(ruta: string, consulta?: Consulta) {
  const url = new URL(URL_API + ruta);
  for (const [clave, valor] of Object.entries(consulta ?? {})) {
    if (valor !== undefined && valor !== null && valor !== '') url.searchParams.set(clave, String(valor));
  }
  return url;
}

/** La respuesta entera: los datos y, en algunas rutas, "hayMas" (quedaron resultados afuera) o un "mensaje" para mostrar. */
export interface Respuesta<T> {
  datos: T;
  hayMas?: boolean;
  mensaje?: string;
}

async function pedir<T>(metodo: string, ruta: string, opciones: { body?: unknown; consulta?: Consulta } = {}): Promise<T> {
  return (await pedirCompleto<T>(metodo, ruta, opciones))?.datos as T;
}

async function pedirCompleto<T>(metodo: string, ruta: string, opciones: { body?: unknown; consulta?: Consulta } = {}): Promise<Respuesta<T>> {
  const encabezados: Record<string, string> = {};
  const t = token.leer();
  if (t) encabezados.Authorization = `Bearer ${t}`;
  // Zona horaria del navegador, para que el backend sepa qué día es "hoy" para el usuario.
  encabezados['X-Zona-Horaria'] = ZONA_HORARIA_NAVEGADOR;
  if (opciones.body !== undefined) encabezados['Content-Type'] = 'application/json';

  let respuesta: Response;
  try {
    respuesta = await fetch(armarUrl(ruta, opciones.consulta), {
      method: metodo,
      headers: encabezados,
      body: opciones.body === undefined ? undefined : JSON.stringify(opciones.body),
    });
  } catch {
    throw new ErrorApi(0, 'No se pudo conectar con el servidor. Revisá tu conexión.');
  }

  if (respuesta.status === 204) return { datos: undefined as T };
  const cuerpo = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    if (respuesta.status === 401 && t) window.dispatchEvent(new Event(EVENTO_SESION_VENCIDA));
    throw new ErrorApi(respuesta.status, cuerpo.mensaje ?? 'Ocurrió un error inesperado.', cuerpo.detalles);
  }
  return cuerpo as Respuesta<T>;
}

export const api = {
  get: <T>(ruta: string, consulta?: Consulta) => pedir<T>('GET', ruta, { consulta }),
  post: <T>(ruta: string, body?: unknown) => pedir<T>('POST', ruta, { body }),
  put: <T>(ruta: string, body: unknown, consulta?: Consulta) => pedir<T>('PUT', ruta, { body, consulta }),
  patch: <T>(ruta: string, body: unknown) => pedir<T>('PATCH', ruta, { body }),
  delete: <T = void>(ruta: string, consulta?: Consulta) => pedir<T>('DELETE', ruta, { consulta }),
  /** Como get y post, pero con la respuesta entera (hayMas, mensaje). */
  getCompleto: <T>(ruta: string, consulta?: Consulta) => pedirCompleto<T>('GET', ruta, { consulta }),
  postCompleto: <T>(ruta: string, body?: unknown) => pedirCompleto<T>('POST', ruta, { body }),
};
