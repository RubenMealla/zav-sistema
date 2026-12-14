"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { BotonEnviar, Notificacion } from "../componentes/interacciones";
import { useActualizacionVisible } from "./lib/use-actualizacion-visible";
import Image from "next/image";
import { SelectorImagen } from "../componentes/selector-imagen";
import { CodigoPresentacion } from "../componentes/codigo-presentacion";
import { Ventana } from "../componentes/ventana";
import { Icono } from "../componentes/icono";
import { FamiliaIcono } from "../componentes/familia-icono";
import {
  manejarInvalido,
  limpiarInvalido,
  PATRON_NOMBRE,
} from "../componentes/validacion-formularios";
import { gestion, mensajeError, todasLasPaginas, useSesionGestion } from "./lib/gestion-cliente";

type Grupo = "familias" | "productos" | "presentaciones";
type Item = {
  id: string;
  nombre: string;
  descripcion?: string;
  caracteristicas?: string;
  familiaId?: string;
  productoComercialId?: string;
  nombreComercial?: string;
  activo: boolean;
  publicado?: boolean;
  orden?: number;
  imagenId?: string | null;
  imagenOriginal?: string | null;
  codigo?: string;
  presentacion?: string;
  tipoEmpaque?: string;
  pesoGramos?: number;
  precioBob?: string;
  validacionComercial?: string;
};
const etiquetas = {
  familias: "Familias",
  productos: "Productos",
  presentaciones: "Presentaciones",
};
export function CatalogoPanel() {
  useSesionGestion();
  const [grupo, setGrupo] = useState<Grupo>("familias");
  const [items, setItems] = useState<Item[]>([]);
  const [familias, setFamilias] = useState<Item[]>([]);
  const [productos, setProductos] = useState<Item[]>([]);
  const [filtro, setFiltro] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [activo, setActivo] = useState("todos");
  const [edicion, setEdicion] = useState<Item | null | undefined>();
  const [detalle, setDetalle] = useState<Item>();
  const [estadoObjetivo, setEstadoObjetivo] = useState<Item>();
  const [familiaFiltro, setFamiliaFiltro] = useState("");
  const [publicado, setPublicado] = useState("");
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [avisoId, setAvisoId] = useState(0);
  const [cargando, setCargando] = useState(true);
  const revision = useRef(0);
  const [referencias, setReferencias] = useState(0);
  const [referenciasListas, setReferenciasListas] = useState(false);
  async function cambiarEstado(item: Item) {
    setError(""); setMensaje("");
    try {
      await gestion(`catalogo/${grupo}/${item.id}`, "PATCH", { activo: !item.activo });
      setEstadoObjetivo(undefined);
      setMensaje(item.activo ? "Registro desactivado." : "Registro activado.");
      setReferencias(n => n + 1);
      void cargar();
    } catch (e) {
      setError(mensajeError(e)); setAvisoId(id => id + 1);
      throw e;
    }
  }
  function abrirEditor(item: Item | null) {
    setMensaje("");
    setError("");
    setEdicion(item);
  }
  useEffect(() => {
    let vigente = true;
    Promise.all([
      todasLasPaginas<Item>("catalogo/familias"),
      todasLasPaginas<Item>("catalogo/productos"),
    ])
      .then(([f, p]) => {
        if (vigente) {
          setFamilias(f);
          setProductos(p);
          setReferenciasListas(true);
        }
      })
      .catch((e) => {
        if (vigente) { setReferenciasListas(false); setError(mensajeError(e)); setAvisoId(id => id + 1); }
      });
    return () => {
      vigente = false;
    };
  }, [referencias]);
  function cambiarGrupo(g: Grupo, familia = "") {
    revision.current += 1;
    setCargando(true);
    setItems([]);
    setTotal(0);
    setGrupo(g);
    setFamiliaFiltro(familia);
    setFiltro("");
    setPublicado("");
    setActivo("todos");
    setPage(1);
    setEdicion(undefined);
    setMensaje("");
  }
  const cargar = useCallback(async (silencioso = false) => {
    const actual = ++revision.current;
    if (!silencioso) setCargando(true);
    try {
      const q = new URLSearchParams({
        page: String(page),
        limit: "20",
      });
      if (activo !== "todos") q.set("activo", activo);
      if (filtro.trim()) q.set("q", filtro.trim());
      if (grupo !== "familias" && familiaFiltro)
        q.set("familiaId", familiaFiltro);
      if (grupo !== "presentaciones" && publicado)
        q.set("publicado", publicado);
      const r = await gestion<{ items: Item[]; total: number }>(
        `catalogo/${grupo}?${q}`,
      );
      if (actual !== revision.current) return;
      setError("");
      setItems(r.items);
      setTotal(r.total);
    } catch (e) {
      if (actual === revision.current) { setError(mensajeError(e)); if (!silencioso) setAvisoId(id => id + 1); }
    } finally {
      if (actual === revision.current) setCargando(false);
    }
  }, [grupo, filtro, page, activo, familiaFiltro, publicado]);
  useEffect(() => {
    const t = setTimeout(() => void cargar(), 200);
    return () => {
      clearTimeout(t);
      revision.current += 1;
    };
  }, [cargar]);
  useActualizacionVisible(async () => { await cargar(true); setReferencias(r => r + 1); }, cargando || edicion !== undefined || detalle !== undefined || estadoObjetivo !== undefined);
  return (
    <section className="gestion-modulo">
      <nav className="gestion-tabs" aria-label="Catálogo">
        {(Object.keys(etiquetas) as Grupo[]).map((g) => (
          <button
            className={
              grupo === g ? "boton boton-primario" : "boton boton-secundario"
            }
            key={g}
            onClick={() => {
              if (g === grupo) return;
              cambiarGrupo(g);
            }}
          >
            {etiquetas[g]}
          </button>
        ))}
      </nav>
      {error ? <Notificacion key={avisoId} tipo="error" mensaje={error} /> : mensaje ? <Notificacion tipo="exito" mensaje={mensaje} /> : null}
      <div className="gestion-barra gestion-filtros">
        <label className="campo">
          Buscar
          <input
            value={filtro}
            onChange={(e) => {
              setFiltro(e.target.value);
              setPage(1);
            }}
            placeholder="Nombre o código"
          />
        </label>
        <label className="campo">
          Estado
          <select
            value={activo}
            onChange={(e) => {
              setActivo(e.target.value);
              setPage(1);
            }}
          >
            <option value="todos">Todos</option>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
          </select>
        </label>
        {grupo !== "familias" && (
          <label className="campo">
            Familia
            <select
              value={familiaFiltro}
              onChange={(e) => {
                setFamiliaFiltro(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Todas</option>
              {familias.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nombre}
                </option>
              ))}
            </select>
          </label>
        )}
        {grupo !== "presentaciones" && (
          <label className="campo">
            Publicación
            <select
              value={publicado}
              onChange={(e) => {
                setPublicado(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Todas</option>
              <option value="true">Publicados</option>
              <option value="false">Ocultos</option>
            </select>
          </label>
        )}
        <button
          className="boton boton-primario"
          disabled={cargando || !referenciasListas}
          onClick={() => abrirEditor(null)}
        >
          Crear{" "}
          {grupo === "familias"
            ? "familia"
            : grupo === "productos"
              ? "producto"
              : "presentación"}
        </button>
      </div>
      {edicion !== undefined && (
        <Ventana
          titulo={`${edicion ? "Editar" : "Crear"} ${grupo === "familias" ? "familia" : grupo === "productos" ? "producto" : "presentación"}`}
          etiqueta="CATÁLOGO"
          amplia
          cerrar={() => setEdicion(undefined)}
        >
          <Editor
            key={`${grupo}-${edicion?.id ?? "nuevo"}`}
            grupo={grupo}
            item={edicion}
            familias={familias}
            productos={productos}
            cerrar={() => setEdicion(undefined)}
            guardado={() => {
              setEdicion(undefined);
              setMensaje("Catálogo actualizado correctamente.");
              setReferencias((n) => n + 1);
              void cargar();
            }}
          />
        </Ventana>
      )}
      {detalle && <Ventana titulo="Detalles del catálogo" etiqueta="CATÁLOGO" cerrar={() => setDetalle(undefined)}>
        <div className="catalogo-celda"><Miniatura familia={grupo === "familias"} item={grupo === "presentaciones" ? productos.find(p => p.id === detalle.productoComercialId) : detalle}/><strong>{detalle.nombreComercial ?? detalle.nombre}</strong></div>
        <dl className="detalle-grid">
          <div><dt>Estado</dt><dd>{detalle.activo ? "Activo" : "Inactivo"}</dd></div>
          {grupo !== "familias" && <div><dt>Familia</dt><dd>{familias.find(f => f.id === (detalle.familiaId ?? productos.find(p => p.id === detalle.productoComercialId)?.familiaId))?.nombre ?? "—"}</dd></div>}
          {grupo === "presentaciones" ? <>
            <div><dt>Código SKU</dt><dd>{detalle.codigo}</dd></div>
            <div><dt>Presentación</dt><dd>{detalle.presentacion}</dd></div>
            <div><dt>Empaque</dt><dd>{detalle.tipoEmpaque}</dd></div>
            <div><dt>Peso</dt><dd>{detalle.pesoGramos} g</dd></div>
            <div><dt>Precio</dt><dd>Bs {detalle.precioBob}</dd></div>
            <div><dt>Validación comercial</dt><dd>{detalle.validacionComercial === "VALIDADO" ? "Datos confirmados" : "Pendiente de confirmación"}</dd></div>
          </> : <>
            <div><dt>Orden</dt><dd>{detalle.orden}</dd></div>
            <div><dt>Publicación</dt><dd>{detalle.publicado ? "Visible en web" : "Oculto"}</dd></div>
            <div className="detalle-ancho"><dt>Descripción</dt><dd>{detalle.descripcion || "—"}</dd></div>
            {grupo === "productos" && <div className="detalle-ancho"><dt>Características</dt><dd>{detalle.caracteristicas || "—"}</dd></div>}
          </>}
        </dl>
      </Ventana>}
      {estadoObjetivo && <Ventana titulo={estadoObjetivo.activo ? "Desactivar registro" : "Activar registro"} etiqueta="CATÁLOGO" cerrar={() => setEstadoObjetivo(undefined)}>
        <form action={async () => { try { await cambiarEstado(estadoObjetivo); } catch { /* El error se muestra sin cerrar la ventana. */ } }}>
          <p>{estadoObjetivo.activo ? "Desactivar" : "Activar"} <strong>{estadoObjetivo.nombreComercial ?? estadoObjetivo.nombre}</strong>{estadoObjetivo.codigo ? ` · ${estadoObjetivo.codigo}` : ""}. Se conservarán el historial y la configuración de publicación.</p>
          {error && <p role="alert">{error}</p>}
          <div className="modal-acciones"><button type="button" className="boton boton-terciario" onClick={() => setEstadoObjetivo(undefined)}>Cancelar</button><BotonEnviar>{estadoObjetivo.activo ? "Confirmar desactivación" : "Confirmar activación"}</BotonEnviar></div>
        </form>
      </Ventana>}
      <div className="gestion-tabla" aria-busy={cargando}>
        <table>
          <thead>
            <tr>
              <th>
                {grupo === "presentaciones"
                  ? "Producto / Presentación"
                  : "Nombre"}
              </th>
              <th>Relación</th>
              <th>Estado</th>
              <th>
                {grupo === "presentaciones"
                  ? "Precio Bs"
                  : "Publicación / Orden"}
              </th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cargando ? (
              <tr>
                <td colSpan={5}>
                  <div className="gestion-cargando" role="status">
                    Cargando {etiquetas[grupo].toLowerCase()}…
                  </div>
                </td>
              </tr>
            ) : (
              items.map((i) => (
                <tr key={i.id}>
                  <td>
                    <div className="catalogo-celda">
                      <Miniatura
                        familia={grupo === "familias"}
                        item={
                          grupo === "presentaciones"
                            ? productos.find(
                                (p) => p.id === i.productoComercialId,
                              )
                            : i
                        }
                      />
                      <div>
                        <strong>{i.nombreComercial ?? i.nombre}</strong>
                        {grupo === "presentaciones" && (
                          <p>
                            {i.presentacion}
                            <small className="gestion-bloque">{i.codigo}</small>
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>
                    {grupo === "familias"
                      ? `${productos.filter((p) => p.familiaId === i.id).length} productos`
                      : familias.find(
                          (f) =>
                            f.id ===
                            (i.familiaId ??
                              productos.find(
                                (p) => p.id === i.productoComercialId,
                              )?.familiaId),
                        )?.nombre}
                  </td>
                  <td>
                    <span
                      className={`gestion-estado ${i.activo ? "estado-verde" : "estado-gris"}`}
                    >
                      {i.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td>
                    {grupo === "presentaciones" ? (
                      <>
                        {i.precioBob}
                        <small className="gestion-bloque">
                          {i.validacionComercial === "VALIDADO"
                            ? "Datos confirmados"
                            : i.validacionComercial === "LEGADO"
                              ? "Pendiente de revisión"
                              : "Precio por confirmar"}
                        </small>
                      </>
                    ) : (
                      <>
                        {i.publicado ? "Visible en web" : "Oculto"} · {i.orden}
                      </>
                    )}
                  </td>
                  <td>
                    <button type="button" className="boton boton-terciario" disabled={cargando} onClick={() => setDetalle(i)}>Detalles</button>
                    <button type="button" className="boton boton-terciario" disabled={cargando} onClick={() => { setError(""); setEstadoObjetivo(i); }}>{i.activo ? "Desactivar" : "Activar"}</button>
                    <button
                      className="boton boton-secundario"
                      disabled={cargando}
                      onClick={() => abrirEditor(i)}
                    >
                      Editar
                    </button>
                    {grupo === "familias" && (
                      <button
                        className="boton boton-terciario"
                        onClick={() => {
                          cambiarGrupo("productos", i.id);
                        }}
                      >
                        Ver productos
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {!cargando && !error && items.length === 0 && (
        <p>No hay resultados para estos filtros.</p>
      )}
      <div className="gestion-barra">
        <button
          className="boton boton-secundario"
          disabled={page === 1 || cargando}
          onClick={() => setPage((p) => p - 1)}
        >
          Anterior
        </button>
        <span>
          Página {page} · {total} registros
        </span>
        <button
          className="boton boton-secundario"
          disabled={page * 20 >= total || cargando}
          onClick={() => setPage((p) => p + 1)}
        >
          Siguiente
        </button>
      </div>
    </section>
  );
}

function Miniatura({ item, familia }: { item?: Item; familia?: boolean }) {
  const src = item?.imagenId
    ? `/api/gestion/catalogo/imagenes/${item.imagenId}`
    : item?.imagenOriginal;
  return (
    <span className="catalogo-miniatura">
      {familia && !src ? (
        <FamiliaIcono nombre={item?.nombre ?? ""} />
      ) : src ? (
        <Image
          src={src}
          alt=""
          width={52}
          height={52}
          sizes="52px"
          unoptimized={src.startsWith("/api/")}
        />
      ) : (
        <Icono nombre="producto" tamano={24} />
      )}
    </span>
  );
}

function SelectorCatalogo({etiqueta,opciones,valor,cambiar,familia=false,deshabilitado=false}: {etiqueta:string;opciones:Item[];valor:string;cambiar:(id:string)=>void;familia?:boolean;deshabilitado?:boolean}) {
  const [abierto,setAbierto]=useState(false);
  const [q,setQ]=useState("");
  const elegido=opciones.find(p=>p.id===valor);
  return <div className="campo selector-catalogo">
    <span className="selector-catalogo-etiqueta">{etiqueta}</span>
    <button type="button" className="selector-ficha selector-catalogo-actual" aria-label={etiqueta} aria-expanded={abierto&&!deshabilitado} disabled={deshabilitado} onClick={()=>setAbierto(a=>!a)}>
      {elegido?<><Miniatura item={elegido} familia={familia}/><span>{elegido.nombre}{!elegido.activo?" (inactivo)":""}</span></>:<span>{deshabilitado?"Selecciona una familia primero":"Seleccionar "+etiqueta.toLowerCase()}</span>}
      <span aria-hidden="true">▾</span>
    </button>
    {abierto&&!deshabilitado&&<div className="selector-catalogo-opciones" role="group" aria-label={"Opciones de "+etiqueta}>
      <input aria-label={"Buscar "+etiqueta.toLowerCase()} type="search" onKeyDown={e=>{if(e.key==="Enter")e.preventDefault()}} value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar por nombre"/>
      <div className="selector-fichas">{opciones.filter(p=>p.nombre.toLocaleLowerCase("es").includes(q.trim().toLocaleLowerCase("es"))).map(p=>
        <button type="button" key={p.id} aria-label={p.nombre} aria-pressed={p.id===valor} className="selector-ficha" disabled={!p.activo&&p.id!==valor} onClick={()=>{cambiar(p.id);setAbierto(false);setQ("");}}><Miniatura item={p} familia={familia}/><span>{p.nombre}{!p.activo?" (inactivo)":""}</span></button>)}
      </div>
    </div>}
  </div>;
}

function Editor({
  grupo,
  item,
  familias,
  productos,
  cerrar,
  guardado,
}: {
  grupo: Grupo;
  item: Item | null;
  familias: Item[];
  productos: Item[];
  cerrar: () => void;
  guardado: () => void;
}) {
  const [familiaId, setFamiliaId] = useState(item?.familiaId ?? productos.find(p=>p.id===item?.productoComercialId)?.familiaId ?? "");
  const [productoId, setProductoId] = useState(item?.productoComercialId ?? "");
  const [imagenId, setImagenId] = useState(item?.imagenId ?? null);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");
  const [avisoId, setAvisoId] = useState(0);
  const [estadoPrecio, setEstadoPrecio] = useState(item?.validacionComercial ?? 'PROVISIONAL');
  const [ordenElegido, setOrdenElegido] = useState<number | null>(null);
  const grupoOrden = grupo === 'familias' ? familias : productos.filter(p => p.familiaId === familiaId);
  const ordenes = grupoOrden.filter(p => p.id !== item?.id);
  const ordenSugerido = ordenes.length + 1;
  const posicionActual = grupoOrden.findIndex(p => p.id === item?.id) + 1;
  const orden = ordenElegido ?? (posicionActual || ordenSugerido);
  const ordenProyectado = [...ordenes];
  ordenProyectado.splice(Math.max(0, Math.min(ordenes.length, orden - 1)), 0, { id: item?.id ?? 'nuevo', nombre: item?.nombre ?? 'Nuevo registro', activo: item?.activo ?? true, publicado: item?.publicado ?? true });
  async function guardar(form: FormData) {
    if (subiendo) return;
    if ((grupo !== "familias" && !familiaId) || (grupo === "presentaciones" && !productoId)) {setError("Selecciona la familia y el producto correspondientes.");return;}
    setAvisoId(id => id + 1);
    setError("");
    const valor = (n: string) => String(form.get(n) ?? "");
    const datos: Record<string, unknown> = {
      activo: form.get("activo") === "on",
    };
    if (grupo === "presentaciones") {
      Object.assign(datos, {
        productoComercialId: productoId,
        codigo: valor("codigo"),
        presentacion: valor("presentacion"),
        tipoEmpaque: valor("tipoEmpaque"),
        pesoGramos: Number(valor("pesoGramos")),
      });
      if (!item || valor("precioBob") !== item.precioBob)
        datos.precioBob = valor("precioBob");
      const validacion = valor("validacionComercial");
      if (validacion !== "LEGADO") datos.validacionComercial = validacion;
    } else {
      Object.assign(datos, {
        nombre: valor("nombre"),
        descripcion: valor("descripcion"),
        orden: Number(valor("orden")),
        publicado: form.get("publicado") === "on",
        imagenId,
      });
      if (grupo === "productos")
        Object.assign(datos, {
          familiaId,
          caracteristicas: valor("caracteristicas"),
        });
    }
    try {
      if (grupo === "presentaciones" && !item) {
        const r = await fetch('/api/codigos/producto?codigo='+encodeURIComponent(valor("codigo")), {cache:'no-store',signal:AbortSignal.timeout(15000)});
        if (!r.ok) throw new Error('No se pudo verificar el código. Reintenta.');
        if (!(await r.json()).disponible) throw new Error('El código ya está utilizado. Elige otro o pulsa Sugerir.');
      }
      await gestion(
        `catalogo/${grupo}${item ? "/" + item.id : ""}`,
        item ? "PATCH" : "POST",
        datos,
      );
      guardado();
    } catch (e) {
      setError(mensajeError(e));
    }
  }
  return (
    <section
      className="catalogo-editor"
      aria-label={item ? "Editar catálogo" : "Crear catálogo"}
    >
      <form
        action={guardar}
        // React restablece los campos al resolver la acción, incluso si la API
        // rechazó los datos. El editor se cierra al guardar; ante un error debe
        // conservar lo escrito para poder corregirlo o reintentar.
        onReset={(evento) => evento.preventDefault()}
        className="formulario gestion-formulario"
        onInvalid={manejarInvalido}
        onInput={limpiarInvalido}
        onChange={limpiarInvalido}
        onBlur={limpiarInvalido}
      >
        {grupo !== "familias" && (
          <SelectorCatalogo etiqueta="Familia" opciones={familias} valor={familiaId} familia cambiar={id=>{if(id===familiaId)return;setFamiliaId(id);setProductoId("");setOrdenElegido(null);}}/>
        )}
        {grupo === "presentaciones" ? (
          <>
            <SelectorCatalogo key={"producto-"+familiaId} etiqueta="Producto comercial" opciones={productos.filter(p=>p.familiaId===familiaId).map(p=>p.imagenId||p.imagenOriginal?p:{...p,imagenId:familias.find(f=>f.id===familiaId)?.imagenId,imagenOriginal:familias.find(f=>f.id===familiaId)?.imagenOriginal})} valor={productoId} deshabilitado={!familiaId} cambiar={setProductoId}/>
            <CodigoPresentacion key={familiaId} familiaId={familiaId} existente={item?.codigo} />
            <label className="campo">
              Presentación
              <select aria-label="Presentación" name="presentacion" defaultValue={item?.presentacion ?? ""} required>
                <option value="">Seleccionar formato comercial</option>
                {Array.from(new Set([...["Pieza","Paquete","Porción","Barra","Unidad"], ...(item?.presentacion ? [item.presentacion] : [])])).map(v => <option key={v} value={v}>{v}</option>)}
              </select>
              <small>Formato de venta; registra el peso por separado.</small>
            </label>
            <label className="campo">
              Tipo de empaque
              <select aria-label="Tipo de empaque" name="tipoEmpaque" defaultValue={item?.tipoEmpaque ?? ""} required>
                <option value="">Seleccionar acondicionamiento</option>
                {Array.from(new Set([...["Al vacío","Bolsa","Bandeja","Envoltura","Sin empaque","Otro"], ...(item?.tipoEmpaque ? [item.tipoEmpaque] : [])])).map(v => <option key={v} value={v}>{v}</option>)}
              </select>
              <small>Acondicionamiento del producto, independiente del formato de venta.</small>
            </label>
            <label className="campo">
              Peso (gramos)
              <input
                name="pesoGramos"
                type="number"
                min="1"
                max="2147483647"
                step="1"
                defaultValue={item?.pesoGramos}
                required
              />
            </label>
            <label className="campo">
              Precio (Bs)
              <input
                name="precioBob"
                aria-label="Precio (Bs)"
                type="number"
                inputMode="decimal"
                min={estadoPrecio === 'VALIDADO' && (!item || Number(item.precioBob) > 0 || item.validacionComercial !== 'VALIDADO') ? "0.01" : "0"}
                max="9999999999.99"
                step="0.01"
                data-validacion="Ingresa un precio válido con hasta dos decimales. Para confirmar una nueva presentación debe ser mayor que cero."
                onKeyDown={e => { if (['e','E','+','-'].includes(e.key)) e.preventDefault(); }}
                defaultValue={item?.precioBob}
                required
              />
            </label>
            <label className="campo">
              Precio y presentación
              <select
                name="validacionComercial"
                value={estadoPrecio}
                onChange={e => setEstadoPrecio(e.target.value)}
              >
                {item?.validacionComercial === "LEGADO" && (
                  <option value="LEGADO">
                    Legado: conservar pendiente de revisión
                  </option>
                )}
                <option value="PROVISIONAL">
                  Por confirmar · aún no se puede vender
                </option>
                <option value="VALIDADO">
                  Confirmados
                </option>
              </select>
            </label>
            <small className="gestion-ancho">
              Confirma el precio y la presentación antes de habilitarlos para
              venta.
            </small>
          </>
        ) : (
          <>
            <label className="campo">
              Nombre
              <input
                name="nombre"
                aria-label="Nombre"
                defaultValue={item?.nombre}
                required
                maxLength={grupo === "familias" ? 70 : 120}
                pattern={PATRON_NOMBRE}
                data-validacion="El nombre debe contener letras; no admite etiquetas ni caracteres de control o invisibles."
              />
            </label>
            <label className="campo gestion-ancho">
              Descripción
              <textarea
                name="descripcion"
                defaultValue={item?.descripcion}
                maxLength={1500}
              />
            </label>
            {grupo === "productos" && (
              <label className="campo gestion-ancho">
                Características
                <textarea
                  name="caracteristicas"
                  defaultValue={item?.caracteristicas}
                  maxLength={2000}
                />
              </label>
            )}
            <label className="campo">
              Orden de visualización
              <input
                name="orden"
                type="number"
                min="1"
                max={ordenSugerido}
                value={orden}
                onChange={e => setOrdenElegido(e.target.value === "" ? null : Number(e.target.value))}
                step="1"
                required
              />
              <small>Al insertar o mover un registro, los demás se desplazan. Última posición: {ordenSugerido}.</small>
              <div className="tabla-contenedor" style={{maxHeight: "10rem", overflowY:"auto"}} aria-label="Orden resultante">
                {ordenProyectado.map((p, indice) => <div key={p.id}>{indice + 1} · {p.id === (item?.id ?? "nuevo") ? <strong>{p.nombre} (seleccionado)</strong> : p.nombre}{p.publicado ? "" : " (oculto)"}</div>)}
              </div>
            </label>
            <SelectorImagen
              imagenId={imagenId}
              imagenInicialId={item?.imagenId ?? null}
              imagenOriginal={item?.imagenOriginal}
              cambiar={setImagenId}
              alCargar={setSubiendo}
              alError={mensaje => { setAvisoId(id => id + 1); setError(mensaje); }}
              subir={async archivo => {
                const form = new FormData();
                form.append("archivo", archivo);
                const imagen = await gestion<{ id: string }>("catalogo/imagenes", "POST", form);
                return imagen.id;
              }}
            />
            <label className="gestion-check">
              <input
                name="publicado"
                type="checkbox"
                defaultChecked={item?.publicado ?? false}
              />{" "}
              Mostrar en la web
            </label>
          </>
        )}
        <label className="gestion-check">
          <input
            name="activo"
            type="checkbox"
            defaultChecked={item?.activo ?? true}
          />{" "}
          Activo
        </label>
        {error && <Notificacion key={avisoId} tipo="error" mensaje={error} />}
        <div className="gestion-ancho">
          <button
            type="button"
            className="boton boton-terciario"
            onClick={cerrar}
          >
            Cancelar
          </button>
          <BotonEnviar
            disabled={subiendo || (grupo !== "familias" && !familiaId) || (grupo === "presentaciones" && !productoId)}
            confirmacion={{
              titulo: "Guardar catálogo",
              mensaje:
                "Confirma los datos y el estado comercial. La publicación actualizará el catálogo público.",
              confirmar: "Guardar cambios",
            }}
          >
            Guardar cambios
          </BotonEnviar>
        </div>
      </form>
    </section>
  );
}
