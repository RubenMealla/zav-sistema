"use client";
import { useEffect, useId, useState } from 'react';
import Image from 'next/image';
import { Icono } from './icono';
type Opcion = { id: string; codigo: string; nombre?: string; presentacion?: string; condicion?: string; familia?: string; imagenId?: string | null; imagenOriginal?: string | null };

/** La búsqueda consulta toda la base, no sólo la primera página del panel. */
export function SelectorInventario({ tipo, iniciales, id, name, value, onChange, etiqueta, required = true, visual = false }: {
  tipo: 'productos' | 'lotes'; iniciales: Opcion[]; id: string; name: string;
  value?: string; etiqueta?: string; onChange?: (id: string) => void; required?: boolean; visual?: boolean;
}) {
  const busquedaId = useId();
  const [q, setQ] = useState('');
  const [seleccion, setSeleccion] = useState(value ?? '');
  const [elegida, setElegida] = useState<Opcion | undefined>(() => iniciales.find(p => p.id === value));
  const [resultado, setResultado] = useState({ q: '', items: iniciales, total: iniciales.length, error: '' });
  const buscando = !!q.trim() && resultado.q !== q.trim();
  const opciones = q.trim() ? (buscando ? [] : resultado.items) : iniciales;
  const valor = onChange ? (value ?? '') : seleccion;
  const visibles = elegida && !opciones.some(p => p.id === elegida.id) ? [elegida, ...opciones] : opciones;
  function elegir(nuevo: string) { setSeleccion(nuevo); setElegida(visibles.find(p => p.id === nuevo)); onChange?.(nuevo); }
  useEffect(() => {
    const consulta = q.trim();
    if (!consulta) return;
    const abortar = new AbortController();
    const t = setTimeout(async () => {
      try {
        const parametros = new URLSearchParams({ q: consulta, limit: '50', ...(tipo === 'productos' ? { activo: 'true' } : {}) });
        const r = await fetch(`/api/gestion/${tipo}?${parametros}`, { cache: 'no-store', signal: abortar.signal });
        if (!r.ok) throw new Error(`No se pudo buscar (HTTP ${r.status}). Inténtalo nuevamente.`);
        const datos = await r.json() as { items: Opcion[]; total: number };
        if (!abortar.signal.aborted) setResultado({ q: consulta, ...datos, error: '' });
      } catch (e) {
        if (!abortar.signal.aborted) setResultado({ q: consulta, items: [], total: 0, error: e instanceof Error ? e.message : 'No se pudo buscar.' });
      }
    }, 250);
    return () => { clearTimeout(t); abortar.abort(); };
  }, [q, tipo]);
  return <div className="campo selector-inventario">
    <input id={busquedaId} aria-label={tipo === 'productos' ? 'Buscar presentación en todo el catálogo' : 'Buscar lote o producto en todo el inventario'} type="search" placeholder="Buscar por nombre o código" maxLength={100} value={q} onChange={e => setQ(e.target.value)} />
    <select id={id} aria-label={etiqueta} name={name} required={required} value={valor} onChange={e => elegir(e.target.value)}>
      <option value="">{tipo === 'productos' ? 'Selecciona un producto' : 'Selecciona un lote'}</option>
      {visibles.map(p => <option key={p.id} value={p.id}>{[p.codigo, p.nombre, p.presentacion, p.condicion].filter(Boolean).join(' · ')}</option>)}
    </select>
    {visual && tipo === 'productos' && visibles.length > 0 && <div className="tabla-contenedor" style={{maxHeight:'16rem', overflowY:'auto', display:'grid', gap:'.35rem'}} role="group" aria-label="Selección visual de presentaciones">
      {visibles.map(p => {
        const src = p.imagenId ? `/api/gestion/catalogo/imagenes/${p.imagenId}` : p.imagenOriginal?.startsWith('/') && !p.imagenOriginal.startsWith('//') ? p.imagenOriginal : null;
        return <button type="button" key={p.id} aria-pressed={valor === p.id} className={valor === p.id ? 'boton boton-primario' : 'boton boton-secundario'} style={{justifyContent:'flex-start', textAlign:'left', minHeight:'3.5rem'}} onClick={() => elegir(p.id)}>
          <span className="catalogo-miniatura">{src ? <Image src={src} alt="" width={52} height={52} sizes="52px" unoptimized={src.startsWith('/api/')}/> : <Icono nombre="producto" tamano={24}/>}</span>
          <span><strong>{p.nombre ?? p.codigo}</strong><small className="gestion-bloque">{[p.familia, p.presentacion, p.codigo].filter(Boolean).join(' · ')}</small></span>
        </button>;
      })}
    </div>}
    {buscando ? <small role="status">Buscando…</small> : q.trim() && (resultado.error || resultado.total === 0 || resultado.total > 50) ? <small role="status">{resultado.error || (resultado.total > 50 ? 'Se muestran 50 coincidencias. Escribe más para afinar la búsqueda.' : 'No hay coincidencias.')}</small> : null}
  </div>;
}
