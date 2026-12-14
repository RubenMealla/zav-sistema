import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, type SolicitudAutenticada } from './jwt-auth.guard.js';
import { RolesGuard } from './roles.guard.js';
import { Roles } from './roles.decorator.js';
import { UsuariosService } from './usuarios.service.js';
@Controller('api/v1/admin/usuarios')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
export class UsuariosController {
  constructor(private readonly usuarios: UsuariosService) {}
  @Get() listar(@Query() consulta: Record<string,unknown>) { return this.usuarios.listar(consulta); }
  @Post() crear(@Body() datos: unknown,@Req() req: SolicitudAutenticada) { return this.usuarios.guardar(null,datos,req.usuario!.id); }
  @Patch(':id') editar(@Param('id') id: string,@Body() datos: unknown,@Req() req: SolicitudAutenticada) { return this.usuarios.guardar(id,datos,req.usuario!.id); }
}
