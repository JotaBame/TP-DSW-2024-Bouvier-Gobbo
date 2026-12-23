// Guarda quién está logueado y lo comparte con toda la app (patrón Provider).
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { EVENTO_SESION_VENCIDA, token } from '../api/cliente';
import { authServicio } from '../api/servicios';
import type { DatosPersonales, Usuario } from '../models';

interface ValorSesion {
  usuario: Usuario | null;
  /** true mientras se revisa si el token guardado sigue sirviendo. */
  cargando: boolean;
  iniciarSesion: (email: string, contraseña: string) => Promise<void>;
  registrarse: (datos: DatosPersonales & { email: string; contraseña: string }) => Promise<void>;
  cerrarSesion: () => void;
  actualizarUsuario: (usuario: Usuario) => void;
}

const SesionContext = createContext<ValorSesion | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(() => token.leer() !== null);

  const cerrarSesion = useCallback(() => {
    token.borrar();
    setUsuario(null);
  }, []);

  // Al abrir la app, si hay un token guardado, se pide el usuario para ver si sigue vigente.
  useEffect(() => {
    if (!token.leer()) return;
    authServicio
      .yo()
      .then(setUsuario)
      .catch(cerrarSesion)
      .finally(() => setCargando(false));
  }, [cerrarSesion]);

  // Si cualquier llamada responde 401, se cierra la sesión.
  useEffect(() => {
    window.addEventListener(EVENTO_SESION_VENCIDA, cerrarSesion);
    return () => window.removeEventListener(EVENTO_SESION_VENCIDA, cerrarSesion);
  }, [cerrarSesion]);

  const valor = useMemo<ValorSesion>(
    () => ({
      usuario,
      cargando,
      cerrarSesion,
      actualizarUsuario: setUsuario,
      iniciarSesion: async (email, contraseña) => {
        const sesion = await authServicio.login(email, contraseña);
        token.guardar(sesion.token);
        setUsuario(sesion.usuario);
      },
      registrarse: async (datos) => {
        const sesion = await authServicio.registrar(datos);
        token.guardar(sesion.token);
        setUsuario(sesion.usuario);
      },
    }),
    [usuario, cargando, cerrarSesion],
  );

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

export function useSesion(): ValorSesion {
  const valor = useContext(SesionContext);
  if (!valor) throw new Error('useSesion se usa dentro de <SesionProvider>');
  return valor;
}
