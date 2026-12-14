import { API_BASE_URL } from '../../../lib/api-servidor';
import { leerSesionWeb, guardarRenovacionWeb } from '../../../lib/sesion-servidor';
export async function POST(req:Request){
  let origen:URL;
  try { origen=new URL(req.headers.get('origin')??''); } catch { return Response.json({message:'Origen no permitido.'},{status:403}); }
  if(!['http:','https:'].includes(origen.protocol)||origen.host!==req.headers.get('host')||req.headers.get('sec-fetch-site')==='cross-site')
    return Response.json({message:'Origen no permitido.'},{status:403});
  const {id,token}=await leerSesionWeb();
  if(!token) return Response.json({message:'Sesión vencida.'},{status:401});
  if(!id) return new Response(null,{status:204});
  try {
    const r=await fetch(API_BASE_URL+'/api/v1/auth/renovar',{method:'POST',headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
    if(!r.ok) return Response.json({message:'No se pudo renovar la sesión.'},{status:r.status});
    const d=await r.json() as {accessToken?:string;expiresIn?:number;usuario?:{rol?:string}};
    if(typeof d.accessToken!=='string'||!Number.isSafeInteger(d.expiresIn)||d.expiresIn!<1||d.expiresIn!>900||d.usuario?.rol!=='ADMINISTRADOR') return Response.json({message:'Respuesta de sesión inválida.'},{status:502});
    await guardarRenovacionWeb(id,d.accessToken,d.expiresIn!);
    return new Response(null,{status:204,headers:{'Cache-Control':'private, no-store'}});
  } catch {return Response.json({message:'No se pudo renovar la sesión.'},{status:503});}
}
