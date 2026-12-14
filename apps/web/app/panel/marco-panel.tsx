import Link from 'next/link';
import { ActividadSesion } from '../componentes/actividad-sesion';
import type { ReactNode } from 'react';
import { cerrarSesion } from '../acciones';
import { Icono } from '../componentes/icono';
import { BotonEnviar } from '../componentes/interacciones';
import { Marca } from '../componentes/marca';
import { ActualizacionPanel } from './actualizacion-panel';
import { VERSION_WEB } from '../lib/version';

export type Vista = 'catalogo' | 'venta-directa' | 'custodia' | 'resumen' | 'productos' | 'lotes' | 'condiciones' | 'movimientos' | 'pedidos' | 'distribucion' | 'clientes' | 'usuarios';
type VistaConfig = { titulo: string; descripcion: string; icono: 'inicio' | 'producto' | 'lote' | 'condicion' | 'movimiento' | 'ubicacion' };
export const vistas: Record<Vista, VistaConfig> = {
  resumen: { titulo: 'Resumen', descripcion: 'Inventario, condición y configuración operativa.', icono: 'inicio' },
  catalogo: {titulo:'Catálogo',descripcion:'Familias, productos, presentaciones y publicación.',icono:'producto'},
  'venta-directa': {titulo:'Venta directa',descripcion:'Entregas de mostrador a Consumidor final.',icono:'movimiento'},
  custodia: {titulo:'Mercancía en distribución',descripcion:'Cargas, custodia por vendedor y devoluciones.',icono:'lote'},
  productos: { titulo: 'Productos', descripcion: 'Presentaciones comerciales registradas.', icono: 'producto' },
  lotes: { titulo: 'Lotes', descripcion: 'Existencias, condición y vencimientos.', icono: 'lote' },
  condiciones: { titulo: 'Condiciones', descripcion: 'Liberación, bloqueo y auditoría.', icono: 'condicion' },
  movimientos: { titulo: 'Movimientos', descripcion: 'Traslados e historial de inventario.', icono: 'movimiento' },
  clientes: { titulo: 'Clientes', descripcion: 'Consulta de clientes registrados por vendedores.', icono: 'ubicacion' },
  usuarios: { titulo: 'Usuarios', descripcion: 'Cuentas, contraseñas y estado de acceso.', icono: 'condicion' },
  pedidos: { titulo: 'Pedidos', descripcion: 'Auditoría de pedidos y responsables.', icono: 'movimiento' },
  distribucion: { titulo: 'Distribución', descripcion: 'Ubicación de salida usada para organizar los repartos.', icono: 'ubicacion' },
};

export function MarcoPanel({ vista, perfil, children }: {
  vista: Vista;
  perfil: { nombre: string; identificador: string };
  children: ReactNode;
}) {
  const inicial = perfil.nombre?.trim().charAt(0).toUpperCase() || 'A';

  const enlaces = (Object.entries(vistas) as Array<[Vista, VistaConfig]>).filter(([clave])=>clave!=='productos').map(([clave, item]) => (
    <Link
      key={clave}
      href={`/panel?vista=${clave}`}
      className={vista === clave ? 'nav-item nav-item-activo' : 'nav-item'}
      aria-current={vista === clave ? 'page' : undefined}
    >
      <span className="nav-icono"><Icono nombre={item.icono} tamano={16} /></span>
      <span>{item.titulo}</span>
    </Link>
  ));

  return (
    <div className="app-shell">
      <ActividadSesion/>
      <a className="saltar-contenido" href="#contenido-panel">Saltar al contenido</a>

      <aside className="sidebar">
        <Link href="/" aria-label="ZAV, inicio" className="sidebar-marca"><Marca compacta /></Link>

        <nav className="sidebar-nav" aria-label="Módulos del sistema">
          <span className="sidebar-seccion">ADMINISTRACIÓN</span>
          {enlaces}
        </nav>

        <div className="sidebar-pie">
          <div className="perfil-mini">
            <span className="avatar" aria-hidden="true">{inicial}</span>
            <div><strong>{perfil.nombre}</strong><span>{perfil.identificador}</span></div>
          </div>
          <Link href="/" className="boton-cerrar-sesion">Ir al sitio público <span aria-hidden="true">↗</span></Link>
          <Link href="/swagger" className="boton-cerrar-sesion" target="_blank" rel="noreferrer">Swagger API <span aria-hidden="true">↗</span></Link>
          <form action={cerrarSesion}>
            <BotonEnviar className="boton-cerrar-sesion" pendiente="Saliendo…" confirmacion={{ titulo: 'Cerrar sesión', mensaje: 'Se cerrará tu sesión administrativa en este navegador.', confirmar: 'Sí, cerrar sesión' }}>Cerrar sesión <span aria-hidden="true">↗</span></BotonEnviar>
          </form>
        </div>
      </aside>

      <div className="contenido">
        <div className="cabecera-movil">
          <Link href="/" aria-label="ZAV, inicio" className="cabecera-movil-marca"><Marca compacta /></Link>
          <Link href="/" className="boton-cerrar-sesion">Sitio público</Link>
          <form action={cerrarSesion}><BotonEnviar className="boton-cerrar-sesion" pendiente="Saliendo…" confirmacion={{ titulo: 'Cerrar sesión', mensaje: 'Se cerrará tu sesión administrativa en este navegador.', confirmar: 'Sí, cerrar sesión' }}>Salir <span aria-hidden="true">↗</span></BotonEnviar></form>
        </div>

        <header className="topbar">
          <div className="topbar-titulo">
            <div className="breadcrumb"><span>Panel</span><span aria-hidden="true">/</span><strong>{vistas[vista].titulo}</strong><span className="version-web-panel" data-testid="version-web-panel">Versión web {VERSION_WEB}</span></div>
            <h1>{vistas[vista].titulo}</h1>
            <p>{vistas[vista].descripcion}</p>
          </div>
          {!["catalogo", "productos", "venta-directa", "custodia", "clientes", "usuarios"].includes(vista) && <ActualizacionPanel />}
          <div className="topbar-perfil">
            <span className="topbar-avatar" aria-hidden="true">{inicial}</span>
            <div><strong>{perfil.nombre}</strong><span>Administrador</span></div>
          </div>
        </header>

        <nav className="nav-movil" aria-label="Módulos">{enlaces}</nav>
        <main id="contenido-panel" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
