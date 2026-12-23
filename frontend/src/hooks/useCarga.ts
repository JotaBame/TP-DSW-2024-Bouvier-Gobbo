// Carga datos de la API y lleva el estado: cargando, error y datos.
import { useCallback, useEffect, useState, type DependencyList } from 'react';
import { ErrorApi } from '../api/cliente';

export function useCarga<T>(cargar: () => Promise<T>, dependencias: DependencyList = []) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const recargar = useCallback(cargar, dependencias);

  const ejecutar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setDatos(await recargar());
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'Ocurrió un error inesperado.');
    } finally {
      setCargando(false);
    }
  }, [recargar]);

  useEffect(() => {
    void ejecutar();
  }, [ejecutar]);

  return { datos, setDatos, error, cargando, recargar: ejecutar };
}

/** Mensaje para mostrar a partir de cualquier error. */
export function mensajeDeError(e: unknown): string {
  return e instanceof ErrorApi ? e.message : 'Ocurrió un error inesperado.';
}
