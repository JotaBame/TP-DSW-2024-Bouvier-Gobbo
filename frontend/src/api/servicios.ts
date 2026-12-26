// Un servicio por recurso de la API. Las pantallas usan estos métodos y no llaman a fetch directo.
// Los que reciben "confirmar" son cambios que pueden alterar días ya consumidos: la primera vez
// van sin confirmar; si la API pide confirmación (ver lib/confirmacion.ts) se repiten con confirmar = true.
import { api } from './cliente';
import type {
  Alimento,
  AlimentoResumen,
  Comida,
  ComidaResumen,
  DatosAlimento,
  DatosComida,
  DatosDieta,
  DatosPersonales,
  DatosTipoAlimento,
  DiaSemana,
  Dieta,
  DietaResumen,
  EstadoSeguimiento,
  Nutriente,
  PesoRegistrado,
  ResumenDelDia,
  Sesion,
  TipoAlimento,
  TipoAlimentoResumen,
  TipoNutriente,
  Usuario,
} from '../models';

/** ?confirmar=true solo cuando el usuario ya aceptó el aviso. */
const conConfirmar = (confirmar: boolean) => (confirmar ? { confirmar: true } : undefined);

export const authServicio = {
  login: (email: string, contraseña: string) => api.post<Sesion>('/api/auth/login', { email, contraseña }),
  registrar: (datos: DatosPersonales & { email: string; contraseña: string }) => api.post<Sesion>('/api/auth/registro', datos),
  yo: () => api.get<Usuario>('/api/auth/yo'),
  cambiarContraseña: (contraseñaActual: string, contraseñaNueva: string) =>
    api.put<void>('/api/auth/contrasena', { contraseñaActual, contraseñaNueva }),
};

export const perfilServicio = {
  ver: () => api.get<Usuario>('/api/usuarios/perfil'),
  /** Si trae peso, se agrega al historial con la fecha de hoy. */
  modificar: (datos: Partial<DatosPersonales>) => api.patch<Usuario>('/api/usuarios/perfil', datos),
  /** Del más nuevo al más viejo. */
  historialPeso: () => api.get<PesoRegistrado[]>('/api/usuarios/perfil/historial-peso'),
};

export const usuariosServicio = {
  listar: (esAdmin?: boolean) => api.get<Usuario[]>('/api/usuarios', { esAdmin }),
  crear: (datos: DatosPersonales & { email: string; contraseña: string; esAdmin: boolean }) => api.post<Usuario>('/api/usuarios', datos),
  modificar: (id: number, datos: Partial<DatosPersonales & { email: string; esAdmin: boolean }>) => api.patch<Usuario>(`/api/usuarios/${id}`, datos),
  eliminar: (id: number) => api.delete(`/api/usuarios/${id}`),
};

export const nutrientesServicio = {
  listar: (tipo?: TipoNutriente) => api.get<Nutriente[]>('/api/nutrientes', { tipo }),
  crear: (datos: Omit<Nutriente, 'id'>) => api.post<Nutriente>('/api/nutrientes', datos),
  modificar: (id: number, datos: Omit<Nutriente, 'id'>) => api.put<Nutriente>(`/api/nutrientes/${id}`, datos),
  /** Alimentos que lo tienen cargado (para mostrarlos antes de borrar). */
  alimentosQueLoUsan: (id: number) => api.get<{ id: number; nombre: string; variedad: string }[]>(`/api/nutrientes/${id}/alimentos`),
  /** Con sacarDeAlimentos, primero lo saca de los alimentos que lo usan. */
  eliminar: (id: number, sacarDeAlimentos = false) => api.delete(`/api/nutrientes/${id}`, { sacarDeAlimentos: sacarDeAlimentos || undefined }),
};

export interface FiltroTiposAlimento {
  nombre?: string;
  vegano?: boolean;
  vegetariano?: boolean;
  incluirInactivos?: boolean;
}

export const tiposAlimentoServicio = {
  listar: (filtro: FiltroTiposAlimento = {}) => api.get<TipoAlimentoResumen[]>('/api/tipos-alimento', { ...filtro }),
  obtener: (id: number) => api.get<TipoAlimento>(`/api/tipos-alimento/${id}`),
  crear: (datos: DatosTipoAlimento) => api.post<TipoAlimento>('/api/tipos-alimento', datos),
  modificar: (id: number, datos: DatosTipoAlimento, confirmar = false) =>
    api.put<TipoAlimento>(`/api/tipos-alimento/${id}`, datos, conConfirmar(confirmar)),
  /** Devuelve undefined si se borró, o el tipo si se dio de baja porque alguna comida usa sus variedades. */
  eliminar: (id: number) => api.delete<TipoAlimento | undefined>(`/api/tipos-alimento/${id}`),
  reactivar: (id: number) => api.post<TipoAlimento>(`/api/tipos-alimento/${id}/reactivar`),
};

export interface FiltroAlimentos {
  nombre?: string;
  tipoAlimento?: number;
  vegano?: boolean;
  vegetariano?: boolean;
  nutriente?: number;
  incluirInactivos?: boolean;
}

export const alimentosServicio = {
  listar: (filtro: FiltroAlimentos = {}) => api.get<AlimentoResumen[]>('/api/alimentos', { ...filtro }),
  obtener: (id: number) => api.get<Alimento>(`/api/alimentos/${id}`),
  crear: (datos: DatosAlimento) => api.post<Alimento>('/api/alimentos', datos),
  modificar: (id: number, datos: DatosAlimento, confirmar = false) => api.put<Alimento>(`/api/alimentos/${id}`, datos, conConfirmar(confirmar)),
  /** Devuelve undefined si se borró, o el alimento si se dio de baja porque lo usan comidas. */
  eliminar: (id: number) => api.delete<AlimentoResumen | undefined>(`/api/alimentos/${id}`),
  reactivar: (id: number) => api.post<Alimento>(`/api/alimentos/${id}/reactivar`),
};

export interface FiltroComidas {
  nombre?: string;
  vegana?: boolean;
  vegetariana?: boolean;
  nutriente?: number;
}

export const comidasServicio = {
  listar: (filtro: FiltroComidas = {}) => api.get<ComidaResumen[]>('/api/comidas', { ...filtro }),
  obtener: (id: number) => api.get<Comida>(`/api/comidas/${id}`),
  crear: (datos: DatosComida) => api.post<Comida>('/api/comidas', datos),
  modificar: (id: number, datos: DatosComida, confirmar = false) => api.put<Comida>(`/api/comidas/${id}`, datos, conConfirmar(confirmar)),
  eliminar: (id: number) => api.delete(`/api/comidas/${id}`),
  /** Copia cualquier comida por su código, como comida propia. */
  copiar: (codigo: string) => api.post<Comida>('/api/comidas/copiar', { codigo }),
};

export const dietasServicio = {
  listar: () => api.get<DietaResumen[]>('/api/dietas'),
  obtener: (id: number, dia?: DiaSemana) => api.get<Dieta>(`/api/dietas/${id}`, { dia }),
  /** La dieta que sigue el usuario, o null. */
  seguida: (dia?: DiaSemana) => api.get<Dieta | null>('/api/dietas/seguida', { dia }),
  seguir: (id: number) => api.post<Dieta>(`/api/dietas/${id}/seguir`),
  dejarDeSeguir: () => api.post<void>('/api/dietas/dejar-de-seguir'),
  crear: (datos: DatosDieta) => api.post<Dieta>('/api/dietas', datos),
  modificar: (id: number, datos: DatosDieta, confirmar = false) => api.put<Dieta>(`/api/dietas/${id}`, datos, conConfirmar(confirmar)),
  eliminar: (id: number, confirmar = false) => api.delete(`/api/dietas/${id}`, conConfirmar(confirmar)),
  /** Copia cualquier dieta por su código, con sus comidas, como propias. */
  copiar: (codigo: string) => api.post<Dieta>('/api/dietas/copiar', { codigo }),
};

export const seguimientoServicio = {
  /** Sin fecha, hoy. Antes deja al día los seguimientos (crea los pendientes de hoy). */
  delDia: (fecha?: string) => api.get<ResumenDelDia>('/api/seguimiento', { fecha }),
  marcar: (seguimientoId: number, consumida: boolean) =>
    api.put<{ seguimientoId: number; estado: EstadoSeguimiento }>(`/api/seguimiento/${seguimientoId}`, { consumida }),
};
