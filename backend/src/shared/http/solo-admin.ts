/** "activo" lo ve solo el admin: a los demás no se les muestran los dados de baja. */
export function sinActivoSiNoEsAdmin<T extends { activo?: boolean }>(dato: T, esAdmin: boolean): T | Omit<T, 'activo'> {
  if (esAdmin) return dato;
  const { activo: _activo, ...resto } = dato;
  return resto;
}
