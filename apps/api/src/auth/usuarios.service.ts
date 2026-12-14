import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { DataSource } from 'typeorm';
import { codigoPostgres, consultaTexto, nombreTexto, objeto, paginacion, uuid } from '../inventario/validacion.js';

const CAMPOS = ['nombre', 'identificador', 'rol', 'activo', 'contrasena'] as const;
const PROYECCION = 'id,nombre,identificador,rol,activo,creado_en AS "creadoEn"';
export function datosUsuario(entrada: unknown, crear: boolean) {
  const d = objeto(entrada, CAMPOS);
  const valores: Record<string, unknown> = {};
  if (crear || d.nombre !== undefined) valores.nombre = nombreTexto(d.nombre,120);
  if (crear || d.identificador !== undefined) {
    const id = typeof d.identificador === 'string' ? d.identificador.trim().toLowerCase() : '';
    if (!/^[a-z0-9._@-]{3,120}$/.test(id)) throw new BadRequestException('Identificador: usa entre 3 y 120 letras, números, puntos, guiones o @.');
    valores.identificador = id;
  }
  if (crear) {
    if (d.rol !== 'ADMINISTRADOR' && d.rol !== 'VENDEDOR') throw new BadRequestException('Selecciona un rol válido.');
    valores.rol = d.rol;
  } else if (d.rol !== undefined) throw new BadRequestException('El rol histórico no se cambia. Crea otra cuenta si corresponde.');
  if (d.activo !== undefined) {
    if (typeof d.activo !== 'boolean') throw new BadRequestException('Estado inválido.');
    valores.activo = d.activo;
  } else if (crear) valores.activo = true;
  if (crear || d.contrasena !== undefined) {
    if (typeof d.contrasena !== 'string' || d.contrasena.length < 12 || d.contrasena.length > 128 || !d.contrasena.trim()) throw new BadRequestException('La contraseña debe tener entre 12 y 128 caracteres.');
  }
  return { valores, contrasena: d.contrasena as string | undefined };
}

@Injectable()
export class UsuariosService {
  constructor(private readonly db: DataSource) {}
  async listar(consulta: Record<string,unknown>) {
    const {page,limit}=paginacion(consulta,['page','limit','q','activo']);
    const q=consultaTexto(consulta.q,'q',100);
    const activo=consulta.activo ?? 'todos';
    if (!['true','false','todos'].includes(String(activo))) throw new BadRequestException('Estado inválido.');
    const filtros=[q ? '%'+q+'%' : null, activo==='todos'?null:activo==='true'];
    const where="WHERE ($1::text IS NULL OR nombre ILIKE $1 OR identificador ILIKE $1) AND ($2::boolean IS NULL OR activo=$2)";
    const [items,total]=await Promise.all([
      this.db.query('SELECT '+PROYECCION+' FROM usuario '+where+' ORDER BY nombre,id LIMIT $3 OFFSET $4',[...filtros,limit,(page-1)*limit]),
      this.db.query('SELECT count(*)::int AS total FROM usuario '+where,filtros),
    ]);
    return {items,total:total[0].total,page,limit};
  }
  async guardar(idEntrada: string|null, entrada: unknown, actor: string) {
    const id=idEntrada ? uuid(idEntrada,'id') : null;
    const {valores,contrasena}=datosUsuario(entrada,!id);
    if (contrasena !== undefined) valores.contrasena_hash=await argon2.hash(contrasena,{type:argon2.argon2id,memoryCost:19456,timeCost:2,parallelism:1});
    if (!Object.keys(valores).length) throw new BadRequestException('Envía al menos un cambio.');
    try {
      return await this.db.transaction(async m=>{
        await m.query("SELECT pg_advisory_xact_lock(hashtext('usuarios:administracion'))");
        // Revalidar al actor dentro de la misma transacción que modifica cuentas.
        const [responsable]=await m.query("SELECT id FROM usuario WHERE id=$1 AND activo AND rol='ADMINISTRADOR' FOR UPDATE",[actor]);
        if (!responsable) throw new ForbiddenException('No tienes permiso para administrar usuarios.');
        if (id) {
          const [actual]=await m.query('SELECT id,rol,activo FROM usuario WHERE id=$1 FOR UPDATE',[id]);
          if (!actual) throw new NotFoundException('Usuario no encontrado.');
          if (valores.activo===false && id===actor) throw new ConflictException('No puedes desactivar tu propia cuenta.');
          if (valores.activo===false && actual.activo && actual.rol==='ADMINISTRADOR') {
            const [r]=await m.query("SELECT count(*)::int AS total FROM usuario WHERE activo AND rol='ADMINISTRADOR'");
            if (r.total<=1) throw new ConflictException('Debe quedar un administrador activo.');
          }
        }
        const columnas=Object.keys(valores), args=Object.values(valores);
        const sql=id ? 'UPDATE usuario SET '+columnas.map((k,i)=>k+'=$'+(i+1)).join(',')+' WHERE id=$'+(args.length+1)+' RETURNING '+PROYECCION : 'INSERT INTO usuario('+columnas.join(',')+') VALUES('+args.map((_,i)=>'$'+(i+1)).join(',')+') RETURNING '+PROYECCION;
        // TypeORM PostgreSQL devuelve [filas,cantidad] para UPDATE.
        const filas=await m.query(sql,id?[...args,id]:args);
        return id ? filas[0][0] : filas[0];
      });
    } catch(e) {
      if (codigoPostgres(e)==='23505') throw new ConflictException('El identificador ya está utilizado.');
      throw e;
    }
  }
}
