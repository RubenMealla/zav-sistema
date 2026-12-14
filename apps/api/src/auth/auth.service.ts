import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { duracionSesion, huellaCredencial, segundosAhora } from './sesion-politica.js';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { Repository } from 'typeorm';
import { UsuarioEntity } from '../database/entities/usuario.entity.js';

const IDENTIFICADOR_VALIDO = /^[a-z0-9._@-]{3,120}$/;

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UsuarioEntity)
    private readonly usuarios: Repository<UsuarioEntity>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async iniciarSesion(entrada: unknown) {
    if (typeof entrada !== 'object' || entrada === null || Array.isArray(entrada)) {
      throw new BadRequestException('Debes indicar identificador y contrasena.');
    }

    const datos = entrada as Record<string, unknown>;
    if (typeof datos.identificador !== 'string' || typeof datos.contrasena !== 'string') {
      throw new BadRequestException('Debes indicar identificador y contrasena.');
    }

    if (Object.keys(datos).some((campo) => !['identificador', 'contrasena'].includes(campo))) {
      throw new BadRequestException('El inicio de sesión contiene campos no permitidos.');
    }

    const identificador = datos.identificador.trim().toLowerCase();
    const contrasena = datos.contrasena;
    if (!IDENTIFICADOR_VALIDO.test(identificador) || contrasena.length < 1 || contrasena.length > 128) {
      throw new BadRequestException('Identificador o contrasena con formato invalido.');
    }

    // El hash esta excluido de las consultas generales: solicitarlo solo aqui.
    const usuario = await this.usuarios.findOne({
      where: { identificador },
      select: {
        id: true,
        nombre: true,
        identificador: true,
        contrasenaHash: true,
        rol: true,
        activo: true,
      },
    });

    if (!usuario?.activo || !usuario.contrasenaHash || !(await argon2.verify(usuario.contrasenaHash, contrasena))) {
      throw new UnauthorizedException('Credenciales incorrectas.');
    }

    const inicio=segundosAhora();
    return this.emitir(usuario, inicio, huellaCredencial(usuario.contrasenaHash,this.config.getOrThrow<string>('JWT_SECRET')));
  }

  renovar(usuario: Omit<UsuarioEntity,'contrasenaHash'>, sesion: {inicio:number;credencial:string}) {
    return this.emitir(usuario,sesion.inicio,sesion.credencial);
  }

  private async emitir(usuario: Omit<UsuarioEntity,'contrasenaHash'>, inicio:number, credencial:string) {
    const expiresIn=duracionSesion(inicio);
    // El rol no viaja en el JWT; la API consulta permisos vigentes en cada petición.
    const accessToken = await this.jwt.signAsync({ sub: usuario.id, inicio, credencial }, {expiresIn});
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn,
      usuario: {
        id: usuario.id,
        identificador: usuario.identificador,
        nombre: usuario.nombre,
        rol: usuario.rol,
      },
    };
  }
}
