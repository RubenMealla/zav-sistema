import { DataSource, EntityManager } from 'typeorm';
import { FECHA_HOY_BOLIVIA_SQL } from './validacion.js';
import type { FilaDisponibilidad } from '../pedidos/tipos-pedidos.js';

// El llamador debe tomar los bloqueos de producto antes de usar estas lecturas para escribir.
export async function disponibilidadDespacho(
  manager: EntityManager | DataSource,
  productoIds?: string[],
  desglose = false,
): Promise<FilaDisponibilidad[]> {
  const filtro = productoIds?.length ? 'AND p.id = ANY($1::uuid[])' : '';
  const parametros = productoIds?.length ? [productoIds] : [];

  const elegible = `l.condicion='LIBERADO' AND l.vence_el >= ${FECHA_HOY_BOLIVIA_SQL}`;
  const extra = desglose ? `,
                SUM(s.cantidad_fisica)::int AS fisico_total,
                COALESCE(SUM(s.cantidad_fisica) FILTER (WHERE l.condicion='RETENIDO' AND l.vence_el >= ${FECHA_HOY_BOLIVIA_SQL}),0)::int AS retenido,
                COALESCE(SUM(s.cantidad_fisica) FILTER (WHERE l.condicion='BLOQUEADO' AND l.vence_el >= ${FECHA_HOY_BOLIVIA_SQL}),0)::int AS bloqueado,
                COALESCE(SUM(s.cantidad_fisica) FILTER (WHERE l.vence_el < ${FECHA_HOY_BOLIVIA_SQL}),0)::int AS vencido,
                MIN(l.vence_el) FILTER (WHERE ${elegible} AND s.cantidad_fisica>0)::text AS proximo_vencimiento,
                COALESCE(jsonb_agg(jsonb_build_object('id',l.id,'codigo',l.codigo,'venceEl',l.vence_el,'cantidad',s.cantidad_fisica) ORDER BY l.vence_el,l.creado_en,l.id) FILTER (WHERE ${elegible} AND s.cantidad_fisica>0),'[]'::jsonb) AS lotes_elegibles` : '';
  const proyeccion = desglose ? `,
              fa.id AS familia_id, pc.id AS producto_comercial_id,
              COALESCE(f.fisico_total,0)::int AS fisico_total,
              COALESCE(f.retenido,0)::int AS retenido, COALESCE(f.bloqueado,0)::int AS bloqueado,
              COALESCE(f.vencido,0)::int AS vencido, f.proximo_vencimiento,
              COALESCE(f.lotes_elegibles,'[]'::jsonb) AS lotes_elegibles` : '';
  return manager.query(
    `WITH fisico AS (
         SELECT l.producto_id,
                COALESCE(SUM(s.cantidad_fisica) FILTER (WHERE ${elegible}), 0)::int AS cantidad${extra}
         FROM lote l
         JOIN saldo_inventario s ON s.lote_id = l.id
         JOIN ubicacion u ON u.id = s.ubicacion_id
         WHERE u.codigo = 'VENTA_DESPACHO'
           ${desglose ? '' : `AND ${elegible}`}
         GROUP BY l.producto_id
       ),
       comprometido AS (
         SELECT d.producto_id, COALESCE(SUM(d.cantidad), 0)::int AS cantidad
         FROM detalle_pedido d
         JOIN pedido pe ON pe.id = d.pedido_id
         WHERE pe.estado = 'REGISTRADO'
         GROUP BY d.producto_id
       )
       SELECT p.id, p.codigo, pc.nombre, fa.nombre AS familia, p.presentacion,
              p.peso_gramos, p.precio_bob,
              COALESCE(f.cantidad, 0)::int AS fisico,
              COALESCE(c.cantidad, 0)::int AS comprometido,
              GREATEST(COALESCE(f.cantidad, 0) - COALESCE(c.cantidad, 0), 0)::int AS disponible${proyeccion}
       FROM producto p
       JOIN producto_comercial pc ON pc.id=p.producto_comercial_id
       JOIN familia fa ON fa.id=pc.familia_id
       LEFT JOIN fisico f ON f.producto_id = p.id
       LEFT JOIN comprometido c ON c.producto_id = p.id
       WHERE p.activo = TRUE AND p.validacion_comercial <> 'PROVISIONAL'
         AND pc.activo AND fa.activo ${filtro}
       ORDER BY pc.nombre, p.codigo`,
    parametros,
  ) as Promise<FilaDisponibilidad[]>;
}

export async function lotesFefo(
  manager: EntityManager,
  productoId: string,
  origenId: string,
) {
  return manager.query(
    `SELECT l.id,l.condicion,s.cantidad_fisica::int AS cantidad_fisica
     FROM lote l JOIN saldo_inventario s ON s.lote_id=l.id
     WHERE l.producto_id=$1 AND s.ubicacion_id=$2 AND l.condicion='LIBERADO'
       AND l.vence_el >= ${FECHA_HOY_BOLIVIA_SQL} AND s.cantidad_fisica>0
     ORDER BY l.vence_el,l.creado_en,l.id`,
    [productoId, origenId],
  ) as Promise<
    Array<{ id: string; condicion: string; cantidad_fisica: number }>
  >;
}
