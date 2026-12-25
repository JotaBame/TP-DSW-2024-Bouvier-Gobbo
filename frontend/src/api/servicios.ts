// Un servicio por recurso de la API. Las pantallas usan estos métodos y no llaman a fetch directo.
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
  DiaSemana,
  Dieta,
  DietaResumen,
  Nutriente,
  ResumenDelDia,
  ResumenInicio,
  Rol,
  Sesion,
  TipoNutriente,
  Usuario,
} from '../models';

export const authServicio = {
  login: (email: string, contraseña: string) => api.post<Sesion>('/api/auth/login', { email, contraseña }),
  registrar: (datos: DatosPersonales & { email: string; contraseña: string }) => api.post<Sesion>('/api/auth/registro', datos),
  yo: () => api.get<Usuario>('/api/auth/yo'),
  cambiarContraseña: (contraseñaActual: string, contraseñaNueva: string) =>
    api.put<void>('/api/auth/contrasena', { contraseñaActual, contraseñaNueva }),
};

export const perfilServicio = {
  ver: () => api.get<Usuario>('/api/usuarios/perfil'),
  modificar: (datos: Partial<DatosPersonales>) => api.patch<Usuario>('/api/usuarios/perfil', datos),
};

export const usuariosServicio = {
  listar: (rol?: Rol) => api.get<Usuario[]>('/api/usuarios', { rol }),
  crear: (datos: DatosPersonales & { email: string; contraseña: string; rol: Rol }) => api.post<Usuario>('/api/usuarios', datos),
  modificar: (id: number, datos: Partial<DatosPersonales & { email: string; rol: Rol }>) => api.patch<Usuario>(`/api/usuarios/${id}`, datos),
  eliminar: (id: number) => api.delete(`/api/usuarios/${id}`),
};

export const nutrientesServicio = {
  listar: (tipo?: TipoNutriente) => api.get<Nutriente[]>('/api/nutrientes', { tipo }),
  crear: (datos: Omit<Nutriente, 'id'>) => api.post<Nutriente>('/api/nutrientes', datos),
  modificar: (id: number, datos: Omit<Nutriente, 'id'>) => api.put<Nutriente>(`/api/nutrientes/${id}`, datos),
  /** Alimentos que lo tienen cargado (para mostrarlos antes de borrar). */
  alimentosQueLoUsan: (id: number) => api.get<{ id: number; nombre: string; marca: string }[]>(`/api/nutrientes/${id}/alimentos`),
  /** Con sacarDeAlimentos, primero lo saca de los alimentos que lo usan. */
  eliminar: (id: number, sacarDeAlimentos = false) => api.delete(`/api/nutrientes/${id}`, { sacarDeAlimentos: sacarDeAlimentos || undefined }),
};

export interface FiltroAlimentos {
  nombre?: string;
  vegano?: boolean;
  vegetariano?: boolean;
  nutriente?: number;
  incluirInactivos?: boolean;
}

export const alimentosServicio = {
  listar: (filtro: FiltroAlimentos = {}) => api.get<AlimentoResumen[]>('/api/alimentos', { ...filtro }),
  obtener: (id: number) => api.get<Alimento>(`/api/alimentos/${id}`),
  crear: (datos: DatosAlimento) => api.post<Alimento>('/api/alimentos', datos),
  modificar: (id: number, datos: DatosAlimento) => api.put<Alimento>(`/api/alimentos/${id}`, datos),
  /** Devuelve undefined si se borró, o el alimento si se dio de baja porque lo usan comidas. */
  eliminar: (id: number) => api.delete<AlimentoResumen | undefined>(`/api/alimentos/${id}`),
  reactivar: (id: number) => api.post<AlimentoResumen>(`/api/alimentos/${id}/reactivar`),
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
  modificar: (id: number, datos: DatosComida) => api.put<Comida>(`/api/comidas/${id}`, datos),
  eliminar: (id: number) => api.delete(`/api/comidas/${id}`),
};

export const dietasServicio = {
  listar: () => api.get<DietaResumen[]>('/api/dietas'),
  obtener: (id: number, dia?: DiaSemana) => api.get<Dieta>(`/api/dietas/${id}`, { dia }),
  seleccionada: (dia?: DiaSemana) => api.get<Dieta | null>('/api/dietas/seleccionada', { dia }),
  seleccionar: (id: number) => api.post<Dieta>(`/api/dietas/${id}/seleccionar`),
  crear: (datos: DatosDieta) => api.post<Dieta>('/api/dietas', datos),
  modificar: (id: number, datos: DatosDieta) => api.put<Dieta>(`/api/dietas/${id}`, datos),
  eliminar: (id: number) => api.delete(`/api/dietas/${id}`),
};

export const seguimientoServicio = {
  delDia: (fecha: string) => api.get<ResumenDelDia>('/api/seguimiento', { fecha }),
  marcar: (comidaDietaId: number, consumida: boolean) =>
    api.put<{ comidaDietaId: number; consumida: boolean }>(`/api/seguimiento/${comidaDietaId}`, { consumida }),
};

export const inicioServicio = {
  resumen: () => api.get<ResumenInicio>('/api/inicio'),
};
