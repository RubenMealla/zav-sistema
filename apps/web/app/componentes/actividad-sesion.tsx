"use client";
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export function ActividadSesion(){
  const router=useRouter();
  useEffect(()=>{
    let ultima=0, activa=true, pendiente=false;
    const abortar=new AbortController();
    const actividad=(e:Event)=>{
      if(!e.isTrusted||document.visibilityState!=='visible'||pendiente||Date.now()-ultima<30000)return;
      pendiente=true;ultima=Date.now();
      void fetch('/api/sesion/renovar',{method:'POST',credentials:'same-origin',cache:'no-store',signal:abortar.signal}).then(r=>{
        if(activa && r.status===401 && location.pathname.startsWith('/panel')) router.replace('/acceso?error=sesion&codigo=401');
      }).catch(()=>{}).finally(()=>{pendiente=false;});
    };
    const eventos=['pointerdown','keydown','wheel','touchstart'];
    for(const tipo of eventos)window.addEventListener(tipo,actividad,{passive:true,capture:true});
    return ()=>{activa=false;abortar.abort();for(const tipo of eventos)window.removeEventListener(tipo,actividad,true);};
  },[router]);
  return null;
}
