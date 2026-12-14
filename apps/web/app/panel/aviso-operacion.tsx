"use client";
import { useEffect } from 'react';
import { Notificacion } from '../componentes/interacciones';
export function AvisoOperacion(props: { tipo: 'exito' | 'error'; mensaje: string; codigo?: string; detalle?: string }) {
  useEffect(() => {
    const inicial = window.location.href;
    const id = window.setTimeout(() => {
      if (window.location.href !== inicial) return;
      const url = new URL(inicial);
      for (const campo of ['mensaje', 'error', 'codigo', 'detalle', 'aviso']) url.searchParams.delete(campo);
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }, props.tipo === 'error' ? 7800 : 4400);
    return () => window.clearTimeout(id);
  }, [props.tipo, props.mensaje, props.codigo, props.detalle]);
  return <Notificacion {...props}/>;
}
