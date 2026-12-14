"use client";
import { useEffect, useId, useState } from 'react';
import Image from 'next/image';
import { Icono } from './icono';
export type OpcionInventario = { id: string; codigo: string; nombre?: string; codigoProducto?: string; presentacion?: string; condicion?: string; familia?: string; imagenId?: string | null; imagenOriginal?: string | null; venceEl?: string; existencias?: { codigo: string; nombre?: string; cantidad_fisica: number; cantidad_comprometida?: number }[] };
type Opcion = OpcionInventario;

function claseCondicion(condicion: string) {
  return condicion === 'LIBERADO' ? 'badge badge-verde' : condicion === 'BLOQUEADO' ? 'badge badge-rojo' : 'badge badge-ambar';
}

export function FichaInventario({ opcion: p, lote }: { opcion: Opcion; lote: boolean }) {
  const src = p.imagenId ? `/api/gestion/catalogo/imagenes/${p.imagenId}` : p.imagenOriginal?.startsWith('/') && !p.imagenOriginal.startsWith('//') ? p.imagenOriginal : null;
  return <>
    <span className="catalogo-miniatura">{src ? <Image src={src} alt="" width={48} height={48} sizes="48px" unoptimized={src.startsWith('/api/')}/> : <Icono nombre="producto" tamano={24}/>}</span>
    <span className="selector-ficha-texto">
      <strong>{p.nombre ?? (lote ? 'Lote' : p.codigo)}</strong>
      <small>{[p.familia, p.presentacion, p.codigoProducto].filter(Boolean).join(' · ')}</small>
      <small className="selector-codigo">{lote ? 'Lote: ' : 'SKU: '}{p.codigo}</small>
      {lote && p.venceEl && <small>Vence: {p.venceEl}</small>}
      {lote && p.existencias && <small>{p.existencias.length ? p.existencias.map(e => `${e.nombre ?? e.codigo}: ${e.cantidad_fisica} fís.`).join(' · ') : 'Sin existencias'}</small>}
      {lote && p.condicion && <span className={claseCondicion(p.condicion)}>{p.condicion}</span>}
    </span>
  </>;
}

/** La búsqueda consulta toda la base, no sólo la primera página del panel. */
export function SelectorInventario({ tipo, iniciales, id, name, value, onChange, etiqueta, required = true, visual = false }: {
  tipo: 'productos' | 'lotes'; iniciales: Opcion[]; id: string; name: string;
  value?: string; etiqueta?: string; onChange?: (id: string) => void; required?: boolean; visual?: boolean;
}) {
  const busquedaId = useId();
  const [q, setQ] = useState('');
  const [condicion, setCondicion] = useState('');
  const [seleccion, setSeleccion] = useState(value ?? '');
  const [elegida, setElegida] = useState<Opcion | undefined>(() => iniciales.find(p => p.id === value));
  const [resultado, setResultado] = useState({ clave: '', items: iniciales, total: iniciales.length, error: '' });
  const clave = JSON.stringify([q.trim(), condicion]);
  const filtrando = !!q.trim() || !!condicion;
  const buscando = filtrando && resultado.clave !== clave;
  const opciones = filtrando ? (buscando ? [] : resultado.items) : iniciales;
  const valor = onChange ? (value ?? '') : seleccion;
  const seleccionada = opciones.find(p => p.id === valor) ?? (elegida?.id === valor ? elegida : undefined);
  const fueraDeFiltro = !!seleccionada && !opciones.some(p => p.id === seleccionada.id);
  const visibles = fueraDeFiltro && seleccionada ? [seleccionada, ...opciones] : opciones;
  function elegir(nuevo: string) { setSeleccion(nuevo); setElegida(visibles.find(p => p.id === nuevo)); onChange?.(nuevo); }
  useEffect(() => {
    const consulta = q.trim();
    if (!consulta && !condicion) return;
    const claveConsulta = JSON.stringify([consulta, condicion]);
    const abortar = new AbortController();
    const t = setTimeout(async () => {
      try {
        const parametros = new URLSearchParams({ limit: '50', ...(tipo === 'productos' ? { activo: 'true' } : {}) });
        if (consulta) parametros.set('q', consulta);
        if (tipo === 'lotes' && condicion) parametros.set('condicion', condicion);
        const r = await fetch(`/api/gestion/${tipo}?${parametros}`, { cache: 'no-store', signal: abortar.signal });
        if (!r.ok) throw new Error(`No se pudo buscar (HTTP ${r.status}). Inténtalo nuevamente.`);
        const datos = await r.json() as { items: Opcion[]; total: number };
        if (!abortar.signal.aborted) setResultado({ clave: claveConsulta, ...datos, error: '' });
      } catch (e) {
        if (!abortar.signal.aborted) setResultado({ clave: claveConsulta, items: [], total: 0, error: e instanceof Error ? e.message : 'No se pudo buscar.' });
      }
    }, 250);
    return () => { clearTimeout(t); abortar.abort(); };
  }, [q, tipo, condicion]);
  return <div className="campo selector-inventario">
    <input id={busquedaId} aria-label={tipo === 'productos' ? 'Buscar presentación en todo el catálogo' : 'Buscar lote o producto en todo el inventario'} type="search" placeholder={tipo === "lotes" ? "Buscar lote, producto, SKU o familia" : "Buscar por nombre o código"} maxLength={100} value={q} onChange={e => setQ(e.target.value)} />
    {tipo === 'lotes' && <select aria-label="Filtrar por condición del lote" value={condicion} onChange={e => setCondicion(e.target.value)}>
      <option value="">Todas las condiciones</option><option value="LIBERADO">Liberados</option><option value="RETENIDO">Retenidos</option><option value="BLOQUEADO">Bloqueados</option>
    </select>}
    <select id={id} aria-label={etiqueta} name={name} required={required} value={valor} onChange={e => elegir(e.target.value)}>
      <option value="">{tipo === 'productos' ? 'Selecciona un producto' : 'Selecciona un lote'}</option>
      {visibles.map(p => <option key={p.id} value={p.id}>{(tipo === 'lotes' ? [p.nombre, p.presentacion, p.codigo, p.condicion] : [p.codigo, p.nombre, p.presentacion]).filter(Boolean).join(' · ')}</option>)}
    </select>
    {visual && visibles.length > 0 && <div className="selector-fichas" role="group" aria-label={tipo === 'lotes' ? 'Selección visual de lotes' : 'Selección visual de presentaciones'}>
      {visibles.map(p => <button type="button" key={p.id} aria-pressed={valor === p.id} className="selector-ficha" onClick={() => elegir(p.id)}>
        <FichaInventario opcion={p} lote={tipo === 'lotes'}/>
        {fueraDeFiltro && p.id === valor && <small>Selección conservada fuera del filtro</small>}
      </button>)}
    </div>}
    {visual && seleccionada && <small className="selector-seleccion">Seleccionado: {seleccionada.nombre ?? seleccionada.codigo}{seleccionada.condicion ? ` · ${seleccionada.condicion}` : ''} · {seleccionada.codigo}</small>}
    {buscando ? <small role="status">Buscando…</small> : filtrando && (resultado.error || resultado.total === 0 || resultado.total > 50) ? <small role="status">{resultado.error || (resultado.total > 50 ? 'Se muestran 50 coincidencias. Escribe más para afinar la búsqueda.' : 'No hay coincidencias.')}</small> : null}
  </div>;
}
