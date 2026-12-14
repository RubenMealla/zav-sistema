import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import type { SolicitudAutenticada } from './jwt-auth.guard.js';

@Controller('api/v1/auth')
export class AuthController {
  constructor(private readonly autenticacion: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  iniciarSesion(@Body() cuerpo: unknown) {
    return this.autenticacion.iniciarSesion(cuerpo);
  }

  @Post('renovar')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  renovar(@Req() solicitud: SolicitudAutenticada) {
    return this.autenticacion.renovar(solicitud.usuario!,solicitud.sesion!);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  perfil(@Req() solicitud: SolicitudAutenticada) {
    const usuario = solicitud.usuario!;
    return {
      id: usuario.id,
      identificador: usuario.identificador,
      nombre: usuario.nombre,
      rol: usuario.rol,
    };
  }
}
