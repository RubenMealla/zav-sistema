"use client";
import { useEffect, useState } from 'react';
import { PATRON_CODIGO_SKU } from './validacion-formularios';

export function CodigoPresentacion({ familiaId, existente }: { familiaId: string; existente?: string }) {
  const [manual, setManual] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [sugerencia, setSugerencia] = useState({ familiaId: '', revision: -1, codigo: '', error: '' });
  const vigente = sugerencia.familiaId === familiaId && sugerencia.revision === revision;
  const cargando = !existente && manual === null && !!familiaId && !vigente;
  const valor = existente ?? manual ?? (vigente ? sugerencia.codigo : '');
  const [verificacion, setVerificacion] = useState<{codigo:string; disponible:boolean; error?:string} | null>(null);
  useEffect(() => {
    if (existente || !valor || !/^[A-Za-z0-9][A-Za-z0-9._-]{1,39}$/.test(valor)) return;
    const abortar = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const r=await fetch(`/api/codigos/producto?codigo=${encodeURIComponent(valor)}`,{cache:'no-store',signal:abortar.signal});
        if (!r.ok) throw new Error('No se pudo comprobar el código.');
        const d=await r.json() as {disponible:boolean};
        if (!abortar.signal.aborted) setVerificacion({codigo:valor,disponible:d.disponible === true});
      } catch { if (!abortar.signal.aborted) setVerificacion({codigo:valor,disponible:false,error:'No se pudo comprobar el código. Reintenta.'}); }
    },300);
    return () => { clearTimeout(t); abortar.abort(); };
  },[existente,valor,revision]);
  const comprobado = verificacion?.codigo === valor;
  useEffect(() => {
    if (existente || manual !== null || !familiaId) return;
    const abortar = new AbortController();
    async function sugerir() {
      try {
        const r = await fetch(`/api/codigos/producto?familiaId=${encodeURIComponent(familiaId)}`, { cache: 'no-store', signal: abortar.signal });
        const datos = await r.json() as { codigo?: string; message?: string };
        if (!r.ok || !datos.codigo) throw new Error(datos.message ?? 'No se pudo sugerir el código.');
        if (!abortar.signal.aborted) setSugerencia({ familiaId, revision, codigo: datos.codigo, error: '' });
      } catch (e) {
        if (!abortar.signal.aborted) setSugerencia({ familiaId, revision, codigo: '', error: e instanceof Error ? e.message : 'No se pudo sugerir el código.' });
      }
    }
    void sugerir();
    return () => abortar.abort();
  }, [familiaId, existente, manual, revision]);
  return <div className="campo">
    <label htmlFor="catalogo-codigo-sku">Código SKU</label>
    <div className="campo-control-compuesto">
      <input id="catalogo-codigo-sku" name="codigo" value={valor} required readOnly={!!existente} minLength={2} maxLength={40} pattern={PATRON_CODIGO_SKU}
        placeholder={cargando ? 'Generando…' : 'Selecciona una familia'}
        data-validacion="Usa de 2 a 40 letras, números, puntos, guiones o guiones bajos. Empieza con una letra o un número."
        onChange={e => setManual(e.target.value.toUpperCase())} onBlur={e => { if (manual !== null) setManual(e.target.value.trim()); }} />
      {!existente && <button type="button" className="boton boton-secundario" disabled={!familiaId || cargando} onClick={() => { setManual(null); setRevision(r => r + 1); }}>Sugerir</button>}
    </div>
    <small>{existente ? 'Único y permanente.' : 'Se completa al elegir la familia. Puedes usar tu propio código.'}</small>
    {!existente && valor && <small role="status">{!comprobado ? 'Comprobando disponibilidad…' : verificacion.error ?? (verificacion.disponible ? 'Código disponible al consultar. Se verificará nuevamente al guardar.' : 'Código ya utilizado. Elige otro o pulsa Sugerir.')}</small>}
    {vigente && sugerencia.error && manual === null && <small role="status">{sugerencia.error} Puedes reintentar con Sugerir.</small>}
  </div>;
}
