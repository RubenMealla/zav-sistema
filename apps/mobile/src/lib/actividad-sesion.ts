// Solo se llama desde interacciones táctiles, nunca desde consultas periódicas.
export function permiteRenovar(ahora:number,ultima:number,pendiente:boolean,activa:boolean,expiresIn:number) {
  return activa && !pendiente && ahora-ultima>=Math.min(30000,Math.max(1000,expiresIn*1000/3));
}
