"use client";
import { useEffect, useState } from 'react';
import { gestion, mensajeError, useSesionGestion } from './lib/gestion-cliente';
import { BotonEnviar, Notificacion } from '../componentes/interacciones';
import { Ventana } from '../componentes/ventana';
import { Icono } from '../componentes/icono';
import { manejarInvalido, limpiarInvalido, PATRON_NOMBRE } from '../componentes/validacion-formularios';
type Persona = { id:string; nombre:string; identificador?:string; rol?:string; telefono?:string|null; direccion?:string; activo:boolean; creadoEn?:string; ubicacion?:{latitud:number;longitud:number}|null };
export function PersonasPanel({modo,actor}:{modo:'usuarios'|'clientes';actor:string}) {
  useSesionGestion();
  const usuarios=modo==='usuarios', ruta=usuarios?'admin/usuarios':'clientes';
  const [q,setQ]=useState(''), [activo,setActivo]=useState('todos'), [page,setPage]=useState(1), [revision,setRevision]=useState(0);
  const [resultado,setResultado]=useState<{items:Persona[];total:number}|null>(null);
  const [error,setError]=useState(''), [ok,setOk]=useState(0);
  const [edicion,setEdicion]=useState<Persona|null|undefined>();
  const [detalle,setDetalle]=useState<Persona>();
  const [estadoObjetivo,setEstadoObjetivo]=useState<Persona>();
  const [errorEstado,setErrorEstado]=useState('');
  useEffect(()=>{
    let vigente=true;
    const t=window.setTimeout(async()=>{
      try { const parametros = new URLSearchParams({ activo, page: String(page), limit: '20' }); if (q.trim()) parametros.set('q', q.trim()); const datos=await gestion<{items:Persona[];total:number}>(`${ruta}?${parametros}`); if(vigente){setResultado(datos);setError('');} }
      catch(e){if(vigente){setResultado(null);setError(mensajeError(e));}}
    },200);
    return ()=>{vigente=false;clearTimeout(t);};
  },[q,activo,page,revision,ruta]);
  async function cambiarEstado(item: Persona) {
    setErrorEstado('');
    try {
      await gestion('admin/usuarios/'+item.id,'PATCH',{activo:!item.activo});
      setEstadoObjetivo(undefined);setOk(v=>v+1);setRevision(v=>v+1);
    } catch(e) {setErrorEstado(mensajeError(e));}
  }
  return <section className="gestion-modulo">
    {error && <Notificacion tipo="error" mensaje={error}/>}
    {ok>0 && <Notificacion key={ok} tipo="exito" mensaje="Usuario guardado correctamente."/>}
    <div className="gestion-barra gestion-filtros">
      <label className="campo">Buscar<input value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} placeholder={usuarios?'Nombre o identificador':'Nombre o teléfono'} maxLength={100}/></label>
      <label className="campo">Estado<select value={activo} onChange={e=>{setActivo(e.target.value);setPage(1);}}><option value="todos">Todos</option><option value="true">Activos</option><option value="false">Inactivos</option></select></label>
      <button type="button" className="boton boton-secundario" onClick={()=>setRevision(v=>v+1)}>Actualizar</button>
      {usuarios && <button type="button" className="boton boton-primario" onClick={()=>setEdicion(null)}>Crear usuario</button>}
    </div>
    <p>{usuarios?'Usuarios':'Clientes'} que coinciden con la consulta: <strong>{resultado?.total ?? '—'}</strong>. {!usuarios && 'El registro y la edición se realizan desde la aplicación del vendedor.'}</p>
    <div className="gestion-tabla"><table><thead><tr><th>Nombre</th><th>{usuarios?'Identificador':'Teléfono'}</th><th>{usuarios?'Rol':'Dirección'}</th><th>Estado</th><th>{usuarios?'Acciones':'Ubicación'}</th></tr></thead><tbody>
      {resultado?.items.map(c=><tr key={c.id}><td>{c.nombre}</td><td>{usuarios?c.identificador:c.telefono??'—'}</td><td>{usuarios?c.rol:c.direccion}</td><td><span className={c.activo?'badge badge-verde':'badge badge-rojo'}>{c.activo?'Activo':'Inactivo'}</span></td><td>{usuarios?<div className="acciones-usuario">
        <button type="button" className="boton boton-terciario" onClick={()=>setDetalle(c)}>Detalles</button>
        <button type="button" className="boton boton-secundario" onClick={()=>setEdicion(c)}>Editar</button>
        <button type="button" className="boton boton-terciario" disabled={c.activo&&c.identificador===actor} title={c.activo&&c.identificador===actor?'No puedes desactivar tu propia cuenta':undefined} onClick={()=>{setErrorEstado('');setEstadoObjetivo(c);}}>{c.activo?'Desactivar':'Activar'}</button>
      </div>:c.ubicacion?'Confirmada':'Sin confirmar'}</td></tr>)}
      {!resultado?.items.length && <tr><td colSpan={5}>{error?'No se pudo consultar.':resultado?'No hay registros para esta consulta.':'Cargando…'}</td></tr>}
    </tbody></table></div>
    <div className="gestion-barra"><button className="boton boton-secundario" type="button" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Anterior</button><span>Página {page}</span><button className="boton boton-secundario" type="button" disabled={!resultado||page*20>=resultado.total} onClick={()=>setPage(p=>p+1)}>Siguiente</button></div>
    {detalle && <Ventana titulo="Detalles del usuario" etiqueta="USUARIOS" cerrar={()=>setDetalle(undefined)}>
      <dl className="detalle-grid"><div><dt>Nombre</dt><dd>{detalle.nombre}</dd></div><div><dt>Identificador</dt><dd>{detalle.identificador}</dd></div><div><dt>Rol</dt><dd>{detalle.rol==='ADMINISTRADOR'?'Administrador':'Vendedor'}</dd></div><div><dt>Estado</dt><dd>{detalle.activo?'Activo':'Inactivo'}</dd></div>{detalle.creadoEn&&<div><dt>Registro</dt><dd>{new Date(detalle.creadoEn).toLocaleString('es-BO',{timeZone:'America/La_Paz'})}</dd></div>}</dl>
    </Ventana>}
    {estadoObjetivo && <Ventana titulo={estadoObjetivo.activo?'Desactivar usuario':'Activar usuario'} etiqueta="USUARIOS" cerrar={()=>setEstadoObjetivo(undefined)}>
      <form action={async()=>cambiarEstado(estadoObjetivo)}>
        <p>{estadoObjetivo.activo?'Se impedirá el acceso de':'Se permitirá el acceso de'} <strong>{estadoObjetivo.nombre}</strong> ({estadoObjetivo.identificador}). Se conservarán su rol e historial.</p>
        {errorEstado&&<p role="alert">{errorEstado}</p>}
        <div className="modal-acciones"><button type="button" className="boton boton-terciario" onClick={()=>setEstadoObjetivo(undefined)}>Cancelar</button><BotonEnviar>{estadoObjetivo.activo?'Confirmar desactivación':'Confirmar activación'}</BotonEnviar></div>
      </form>
    </Ventana>}
    {edicion!==undefined && <Ventana titulo={edicion?'Editar usuario':'Crear usuario'} etiqueta="USUARIOS" cerrar={()=>setEdicion(undefined)}>
      <EditorUsuario item={edicion} actor={actor} cerrar={()=>setEdicion(undefined)} guardado={()=>{setEdicion(undefined);setOk(v=>v+1);setRevision(v=>v+1);}}/>
    </Ventana>}
  </section>;
}
function EditorUsuario({item,actor,cerrar,guardado}:{item:Persona|null;actor:string;cerrar:()=>void;guardado:()=>void}) {
  const [visible,setVisible]=useState(false), [error,setError]=useState(''), [aviso,setAviso]=useState(0);
  async function guardar(form:FormData) {
    setError('');setAviso(v=>v+1);
    const contrasena=String(form.get('contrasena')??'');
    const datos:Record<string,unknown>={nombre:String(form.get('nombre')??''),identificador:String(form.get('identificador')??''),activo:item?.identificador===actor?true:form.get('activo')==='on'};
    if(!item) datos.rol=form.get('rol');
    if(contrasena||!item) datos.contrasena=contrasena;
    if(contrasena!==String(form.get('confirmar')??'')){setError('Las contraseñas no coinciden.');return;}
    try { await gestion('admin/usuarios'+(item?'/'+item.id:''),item?'PATCH':'POST',datos);guardado(); } catch(e){setError(mensajeError(e));}
  }
  return <form className="formulario gestion-formulario" action={guardar} onReset={e=>e.preventDefault()} onInvalid={manejarInvalido} onInput={limpiarInvalido}>
    <label className="campo">Nombre<input name="nombre" defaultValue={item?.nombre} required maxLength={120} pattern={PATRON_NOMBRE} data-validacion="El nombre debe contener letras."/></label>
    <label className="campo">Identificador<input name="identificador" defaultValue={item?.identificador} required minLength={3} maxLength={120} pattern="[a-zA-Z0-9._@\\-]{3,120}" autoComplete="off" data-validacion="Usa letras, números, punto, guion o @."/></label>
    <label className="campo">Rol<select name="rol" defaultValue={item?.rol??'VENDEDOR'} disabled={!!item}><option value="VENDEDOR">Vendedor</option><option value="ADMINISTRADOR">Administrador</option></select>{item&&<small>Se conserva el rol histórico de la cuenta.</small>}</label>
    <div className="campo"><label htmlFor="usuario-contrasena">{item?'Nueva contraseña (opcional)':'Contraseña'}</label><div className="campo-con-accion">
      <input id="usuario-contrasena" name="contrasena" type={visible?'text':'password'} autoComplete="new-password" required={!item} minLength={12} maxLength={128}/>
      <button type="button" className="boton-icono" aria-label={visible?'Ocultar contraseña':'Mostrar contraseña'} aria-pressed={visible} onClick={()=>setVisible(v=>!v)}><Icono nombre={visible?'ojoCerrado':'ojo'} tamano={19}/></button>
    </div><small>12 a 128 caracteres. Deja vacío para conservar la contraseña actual.</small></div>
    <label className="campo">Confirmar contraseña<input name="confirmar" type={visible?'text':'password'} autoComplete="new-password" required={!item} minLength={12} maxLength={128}/></label>
    <label className="gestion-check"><input name="activo" type="checkbox" defaultChecked={item?.activo??true} disabled={item?.identificador===actor}/> Activo</label>
    {error&&<Notificacion key={aviso} tipo="error" mensaje={error}/>}
    <div className="gestion-ancho"><button type="button" className="boton boton-terciario" onClick={cerrar}>Cancelar</button><BotonEnviar confirmacion={{titulo:'Guardar usuario',mensaje:'Confirma los datos y el estado de acceso.',confirmar:'Guardar cambios'}}>Guardar cambios</BotonEnviar></div>
  </form>;
}
