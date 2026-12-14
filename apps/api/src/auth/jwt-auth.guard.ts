import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { duracionSesion, huellaCredencial } from './sesion-politica.js';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsuarioEntity } from '../database/entities/usuario.entity.js';

export interface SolicitudAutenticada {
  headers: { authorization?: string };
  usuario?: Omit<UsuarioEntity,'contrasenaHash'>;
  sesion?: {inicio:number;credencial:string};
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    @InjectRepository(UsuarioEntity)
    private readonly usuarios: Repository<UsuarioEntity>,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const solicitud = context.switchToHttp().getRequest<SolicitudAutenticada>();
    const cabecera = solicitud.headers.authorization;
    const token = typeof cabecera === 'string' ? /^Bearer ([^\s]+)$/.exec(cabecera)?.[1] : undefined;
    if (!token) throw new UnauthorizedException('No autenticado.');

    let contenido: {sub?:unknown;inicio?:unknown;credencial?:unknown};
    try {
      contenido = await this.jwt.verifyAsync<typeof contenido>(token);
    } catch {
      throw new UnauthorizedException('Token invalido o vencido.');
    }
    const {sub,inicio,credencial}=contenido;
    if (typeof sub !== 'string' || typeof inicio !== 'number' || typeof credencial !== 'string') throw new UnauthorizedException('Token inválido. Inicia sesión nuevamente.');
    duracionSesion(inicio);
    const usuario = await this.usuarios.findOne({ where: { id: sub, activo: true }, select:{id:true,nombre:true,identificador:true,rol:true,activo:true,creadoEn:true,contrasenaHash:true} });
    if (!usuario?.contrasenaHash || huellaCredencial(usuario.contrasenaHash,this.config.getOrThrow<string>('JWT_SECRET')) !== credencial) throw new UnauthorizedException('Cuenta o credencial no disponible. Vuelve a ingresar.');
    solicitud.usuario = {id:usuario.id,nombre:usuario.nombre,identificador:usuario.identificador,rol:usuario.rol,activo:usuario.activo,creadoEn:usuario.creadoEn};
    solicitud.sesion = {inicio,credencial};
    return true;
  }
}
