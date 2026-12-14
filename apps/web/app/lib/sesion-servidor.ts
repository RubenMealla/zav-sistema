import { cookies } from 'next/headers';
import { randomUUID } from 'node:crypto';
const PUNTERO='zav_sesion_id';
const ANTERIOR='zav_acceso';
const opciones={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/'};
function nombreSesion(id:string){return ANTERIOR+'_'+id;}
export async function leerSesionWeb(){
  const almacen=await cookies();
  const id=almacen.get(PUNTERO)?.value;
  if(id && /^[0-9a-f]{32}$/.test(id)) return {id,token:almacen.get(nombreSesion(id))?.value};
  // Compatibilidad con cookies de pruebas y sesiones previas a la renovación.
  return {id:undefined,token:almacen.get(ANTERIOR)?.value};
}
export async function iniciarSesionWeb(token:string,segundos:number){
  const almacen=await cookies();
  const anterior=await leerSesionWeb();
  if(anterior.id) almacen.delete(nombreSesion(anterior.id));
  almacen.delete(ANTERIOR);
  const id=randomUUID().replaceAll('-','');
  almacen.set(PUNTERO,id,{...opciones,maxAge:8*60*60});
  almacen.set(nombreSesion(id),token,{...opciones,maxAge:segundos});
}
export async function guardarRenovacionWeb(id:string,token:string,segundos:number){
  // No se modifica el puntero: una respuesta tardía nunca restaura una sesión cerrada
  // ni sustituye el token de otra cuenta que inició sesión después.
  (await cookies()).set(nombreSesion(id),token,{...opciones,maxAge:segundos});
}
export async function cerrarSesionWeb(){
  const almacen=await cookies();
  const {id}=await leerSesionWeb();
  if(id) almacen.delete(nombreSesion(id));
  almacen.delete(PUNTERO);
  almacen.delete(ANTERIOR);
}
