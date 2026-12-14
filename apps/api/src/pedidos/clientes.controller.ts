import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { ClientesService } from './clientes.service.js';

@Controller('api/v1/clientes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('VENDEDOR')
export class ClientesController {
  constructor(private readonly clientes: ClientesService) {}

  @Post()
  crear(@Body() datos: unknown) {
    return this.clientes.crear(datos);
  }

  @Get()
  @Roles('ADMINISTRADOR', 'VENDEDOR')
  listar(@Query() consulta: Record<string, unknown>) {
    return this.clientes.listar(consulta);
  }

  @Patch(':id')
  actualizar(@Param('id') id: string, @Body() datos: unknown) {
    return this.clientes.actualizar(id, datos);
  }

  @Patch(':id/ubicacion')
  actualizarUbicacion(@Param('id') id: string, @Body() datos: unknown) {
    return this.clientes.actualizarUbicacion(id, datos);
  }

  @Patch(':id/estado')
  cambiarEstado(@Param('id') id: string, @Body() datos: unknown) {
    return this.clientes.cambiarEstado(id, datos);
  }

  @Get(':id')
  @Roles('ADMINISTRADOR', 'VENDEDOR')
  obtener(@Param('id') id: string) {
    return this.clientes.obtener(id);
  }
}
