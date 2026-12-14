"use client";
import { useEffect, useId, useState } from 'react';
import Image from 'next/image';
import { Icono } from './icono';
import { todasLasPaginas } from '../panel/lib/gestion-cliente';
export type OpcionInventario = { id: string; codigo: string; nombre?: string; codigoProducto?: string; presentacion?: string; condicion?: string; familia?: string; familiaId?: string | null; productoComercialId?: string | null; vigente?: boolean; imagenId?: string | null; imagenOriginal?: string | null; venceEl?: string; existencias?: { codigo: string; nombre?: string; cantidad_fisica: number; cantidad_comprometida?: number }[] };
type Opcion = OpcionInventario;

function claseCondicion(condicion: string) {
  return condicion === 'LIBERADO' ? 'badge badge-verde' : condicion === 'BLOQUEADO' ? 'badge badge-rojo' : 'badge badge-ambar';
}

function MiniaturaInventario({ opcion: p }: { opcion: Opcion }) {
  const src = p.imagenId ? `/api/gestion/catalogo/imagenes/${p.imagenId}` : p.imagenOriginal?.startsWith('/') && !p.imagenOriginal.startsWith('//') ? p.imagenOriginal : null;
  return <span className="catalogo-miniatura">{src ? <Image src={src} alt="" width={48} height={48} sizes="48px" unoptimized={src.startsWith('/api/')}/> : <Icono nombre="producto" tamano={24}/>}</span>;
}

export function FichaInventario({ opcion: p, lote, compacta = false }: { opcion: Opcion; lote: boolean; compacta?: boolean }) {
  return <>
    <MiniaturaInventario opcion={p}/>
    <span className="selector-ficha-texto">
      <strong>{p.nombre ?? (lote ? 'Lote' : p.codigo)}</strong>
      <small>{[p.familia, p.presentacion, p.codigoProducto].filter(Boolean).join(' · ')}</small>
      <small className="selector-codigo">{lote ? 'Lote: ' : 'SKU: '}{p.codigo}</small>
      {lote && p.venceEl && <small>Vence: {p.venceEl}{p.vigente === false ? ' · Vencido' : ''}</small>}
      {lote && !compacta && p.existencias && <small>{p.existencias.length ? p.existencias.map(e => `${e.nombre ?? e.codigo}: ${e.cantidad_fisica} fís.`).join(' · ') : 'Sin existencias'}</small>}
      {lote && p.condicion && <span className={claseCondicion(p.condicion)}>{p.condicion}</span>}
    </span>
  </>;
}

type ReferenciaCatalogo = { id: string; nombre: string; familiaId?: string };
/** Un control por contexto: tarjetas, tabla de consulta o desplegable visual. */
export function SelectorInventario({ tipo, iniciales, id, name, value, onChange, etiqueta, required = true, visual = false, consultar = false, modo }: {
  tipo: 'productos' | 'lotes'; iniciales: Opcion[]; id: string; name: string;
  value?: string; etiqueta?: string; onChange?: (id: string, opcion?: Opcion) => void;
  required?: boolean; visual?: boolean; consultar?: boolean; modo?: 'tabla' | 'desplegable';
}) {
  const busquedaId = useId();
  const filtrosCatalogo = visual || modo === 'tabla';
  const [abierto, setAbierto] = useState(false);
  const [q,setQ] = useState('');
  const [condicion,setCondicion] = useState('');
  const [familia,setFamilia] = useState('');
  const [comercial,setComercial] = useState('');
  const [pagina,setPagina] = useState(1);
  const [familias,setFamilias] = useState<ReferenciaCatalogo[]>([]);
  const [comerciales,setComerciales] = useState<ReferenciaCatalogo[]>([]);
  const [errorFiltros,setErrorFiltros] = useState('');
  const [seleccion,setSeleccion] = useState(value ?? '');
  const [elegida,setElegida] = useState<Opcion | undefined>(() => iniciales.find(p => p.id === value));
  const [resultado,setResultado] = useState({ clave:'',items:iniciales,total:iniciales.length,error:'' });
  const clave = JSON.stringify([q.trim(),condicion,familia,comercial,pagina]);
  const buscando = resultado.clave !== clave;
  const sinFiltro = !q.trim() && !condicion && !familia && !comercial && pagina===1;
  const opciones = buscando ? (sinFiltro ? iniciales : []) : resultado.items;
  const valor = onChange ? value ?? '' : seleccion;
  const seleccionada = opciones.find(p=>p.id===valor) ?? (elegida?.id===valor ? elegida : undefined);
  const fuera = !!seleccionada && !opciones.some(p=>p.id===valor);
  const visibles = fuera && seleccionada ? [seleccionada,...opciones] : opciones;
  function elegir(nuevo:string) {
    const opcion=visibles.find(p=>p.id===nuevo);
    setSeleccion(nuevo);setElegida(opcion);onChange?.(nuevo,opcion);
  }
  useEffect(()=>{
    if(!filtrosCatalogo)return;
    let vigente=true;
    Promise.all([todasLasPaginas<ReferenciaCatalogo>('catalogo/familias'),tipo==='lotes'?todasLasPaginas<ReferenciaCatalogo>('catalogo/productos'):Promise.resolve([])])
      .then(([f,p])=>{if(vigente){setFamilias(f);setComerciales(p);setErrorFiltros('')}})
      .catch(()=>{if(vigente)setErrorFiltros('No se cargaron los filtros de catálogo. Puedes buscar por texto.');});
    return ()=>{vigente=false;};
  },[tipo,filtrosCatalogo]);
  useEffect(()=>{
    const abortar=new AbortController();
    const t=setTimeout(async()=>{
      try{
        const parametros=new URLSearchParams({limit:'24',page:String(pagina),...(tipo==='productos'?{activo:'true'}:{})});
        if(q.trim())parametros.set('q',q.trim());
        if(tipo==='lotes'&&condicion)parametros.set('condicion',condicion);
        if(familia)parametros.set('familiaId',familia);
        if(comercial)parametros.set('productoComercialId',comercial);
        if(tipo==='lotes'&&filtrosCatalogo)parametros.set('orden','fefo');
        const r=await fetch('/api/gestion/'+tipo+'?'+parametros,{cache:'no-store',signal:abortar.signal});
        if(!r.ok)throw new Error('No se pudo buscar (HTTP '+r.status+').');
        const datos=await r.json() as {items:Opcion[];total:number};
        if(!abortar.signal.aborted)setResultado({clave,...datos,error:''});
      }catch(e){if(!abortar.signal.aborted)setResultado({clave,items:[],total:0,error:e instanceof Error?e.message:'No se pudo buscar.'});}
    },200);
    return ()=>{clearTimeout(t);abortar.abort();};
  },[clave,q,condicion,familia,comercial,pagina,tipo,filtrosCatalogo]);
  return <div className={`campo selector-inventario ${visual?'selector-visual':'selector-compacto'}`}>
    <div className="selector-filtros">
      <input id={busquedaId} aria-label={tipo==='productos'?'Buscar presentación en todo el catálogo':'Buscar lote o producto en todo el inventario'} type="search" onKeyDown={e=>{if(e.key==="Enter")e.preventDefault()}} placeholder={tipo==='lotes'?'Buscar lote, producto, SKU o familia':'Buscar por nombre o código'} maxLength={100} value={q} onChange={e=>{setQ(e.target.value);setPagina(1)}}/>
      {filtrosCatalogo && <select aria-label="Filtrar por familia" value={familia} onChange={e=>{setFamilia(e.target.value);setComercial('');setPagina(1)}}><option value="">Todas las familias</option>{familias.map(f=><option key={f.id} value={f.id}>{f.nombre}</option>)}</select>}
      {filtrosCatalogo&&tipo==='lotes'&&<select aria-label="Filtrar por producto comercial" value={comercial} onChange={e=>{setComercial(e.target.value);setPagina(1)}}><option value="">Todos los productos</option>{comerciales.filter(p=>!familia||p.familiaId===familia).map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}</select>}
      {tipo==='lotes'&&<select aria-label="Filtrar por condición del lote" value={condicion} onChange={e=>{setCondicion(e.target.value);setPagina(1)}}><option value="">Todas las condiciones</option><option value="LIBERADO">Liberados</option><option value="RETENIDO">Retenidos</option><option value="BLOQUEADO">Bloqueados</option></select>}
      {consultar&&visual&&<button type="submit" className="boton boton-secundario" disabled={!valor}>Consultar</button>}
    </div>
    {errorFiltros&&<small role="status">{errorFiltros}</small>}
    {modo === 'tabla' ? <div className="selector-tabla-contenedor" role="region" aria-label="Lotes para consultar" tabIndex={0}>
      <table className="selector-tabla">
        <thead><tr><th scope="col">Producto y lote</th><th scope="col">Vencimiento</th><th scope="col">Condición</th><th scope="col">Acción</th></tr></thead>
        <tbody>{visibles.map(p=><tr key={p.id} className={p.id===valor?'selector-fila-activa':undefined}>
          <td><div className="selector-tabla-producto"><MiniaturaInventario opcion={p}/><div><strong>{p.nombre??p.codigo}</strong><small>{[p.familia,p.presentacion].filter(Boolean).join(' · ')}</small><small className="selector-codigo">{p.codigo}</small>{fuera&&p.id===valor&&<small>Selección fuera del filtro</small>}</div></div></td>
          <td>{p.venceEl??'—'}{p.vigente===false&&<small className="selector-vencido">Vencido</small>}</td>
          <td>{p.condicion&&<span className={claseCondicion(p.condicion)}>{p.condicion}</span>}</td>
          <td><button type="submit" name={name} value={p.id} className="boton boton-secundario" aria-label={'Consultar '+p.codigo}>Consultar</button></td>
        </tr>)}</tbody>
      </table>
    </div> : modo === 'desplegable' ? <div className="selector-desplegable" onKeyDown={e=>{if(e.key==='Escape'&&abierto){setAbierto(false);document.getElementById(id)?.focus();e.stopPropagation();}}}>
      <input type="hidden" name={name} value={valor}/>
      <div className="selector-consulta-visual">
        <button type="button" id={id} className="selector-ficha selector-catalogo-actual" aria-label={etiqueta??'Seleccionar lote'} aria-expanded={abierto} aria-controls={abierto?id+'-opciones':undefined} onClick={()=>setAbierto(a=>!a)}>
          {seleccionada?<FichaInventario opcion={seleccionada} lote compacta/>:<span>Selecciona un lote</span>}<span aria-hidden="true">▾</span>
        </button>
        {consultar&&<button type="submit" className="boton boton-secundario" disabled={!valor}>Consultar</button>}
      </div>
      {abierto&&<div className="selector-opciones-compactas" role="group" aria-label="Opciones de lotes" id={id+'-opciones'}>
        {visibles.map(p=><button type="button" key={p.id} aria-pressed={p.id===valor} className="selector-ficha" onClick={()=>{elegir(p.id);setAbierto(false);document.getElementById(id)?.focus();}}><FichaInventario opcion={p} lote compacta/>{fuera&&p.id===valor&&<small>Fuera del filtro</small>}</button>)}
        {!buscando&&visibles.length===0&&<small>No hay lotes para seleccionar.</small>}
      </div>}
    </div> : visual ? <>
      <input type="hidden" name={name} value={valor}/>
      <div id={id} className="selector-fichas" role="group" aria-label={tipo==='lotes'?'Selección visual de lotes':'Selección visual de presentaciones'}>
        {visibles.map(p=><button type="button" key={p.id} data-id={p.id} aria-pressed={valor===p.id} className="selector-ficha" onClick={()=>elegir(p.id)}><FichaInventario opcion={p} lote={tipo==='lotes'}/>{fuera&&p.id===valor&&<small>Fuera del filtro</small>}</button>)}
      </div>
      {seleccionada&&<div className="selector-seleccion"><strong>Seleccionado:</strong> {seleccionada.nombre??seleccionada.codigo} · {seleccionada.codigo} <button type="button" className="boton boton-terciario" onClick={()=>elegir('')}>Quitar selección</button></div>}
    </> : <div className="selector-filtros selector-consulta">
      <select id={id} aria-label={etiqueta} name={name} required={required} value={valor} onChange={e=>elegir(e.target.value)}><option value="">Selecciona un lote</option>{visibles.map(p=><option key={p.id} value={p.id}>{[p.nombre,p.presentacion,p.codigo,p.condicion].filter(Boolean).join(' · ')}</option>)}</select>
      {consultar&&<button type="submit" className="boton boton-secundario" disabled={!valor}>Consultar</button>}
    </div>}
    {buscando?<small role="status">Buscando…</small>:resultado.error?<small role="status">{resultado.error}</small>:resultado.total===0?<small role="status">No hay coincidencias.</small>:<div className="selector-paginacion"><small>{resultado.total} coincidencias</small>{resultado.total>24&&<><button type="button" className="boton boton-terciario" disabled={pagina===1} onClick={()=>setPagina(p=>p-1)}>Anterior</button><small>Página {pagina}</small><button type="button" className="boton boton-terciario" disabled={pagina*24>=resultado.total} onClick={()=>setPagina(p=>p+1)}>Siguiente</button></>}</div>}
  </div>;
}
