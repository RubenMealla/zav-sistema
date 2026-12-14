/** Posiciones consecutivas desde uno. El cero histórico equivale al inicio.
 * Los hermanos deben venir ordenados por orden, nombre e id, sin el registro a mover.
 */
export function insertarEnOrden<T>(hermanos: readonly T[], registro: T, posicion: number): T[] {
  const resultado = [...hermanos];
  resultado.splice(Math.max(0, Math.min(hermanos.length, posicion - 1)), 0, registro);
  return resultado;
}
