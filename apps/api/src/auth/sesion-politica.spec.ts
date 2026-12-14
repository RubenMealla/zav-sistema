import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { UsuarioEntity } from '../database/entities/usuario.entity.js';
import { JwtAuthGuard, type SolicitudAutenticada } from './jwt-auth.guard.js';
import { duracionSesion, huellaCredencial, SESION_MAXIMA_SEGUNDOS, segundosAhora } from './sesion-politica.js';
describe('Política de sesión',()=>{
  const secreto='secreto-ficticio-pruebas-unitarias';
  it('renueva 15 minutos sin superar el límite absoluto',()=>{
    expect(duracionSesion(100,100)).toBe(900);
    expect(duracionSesion(100,100+SESION_MAXIMA_SEGUNDOS-20)).toBe(20);
    expect(()=>duracionSesion(100,100+SESION_MAXIMA_SEGUNDOS)).toThrow(UnauthorizedException);
    expect(()=>duracionSesion(101,100)).toThrow(UnauthorizedException);
  });
  it('rechaza la credencial anterior tras cambiar contraseña y nunca adjunta el hash a la solicitud',async()=>{
    const inicio=segundosAhora(), id='11111111-1111-4111-8111-111111111111';
    const req:SolicitudAutenticada={headers:{authorization:'Bearer prueba'}};
    const contexto={switchToHttp:()=>({getRequest:()=>req})} as unknown as ExecutionContext;
    const verifyAsync=vi.fn().mockResolvedValue({sub:id,inicio,credencial:huellaCredencial('hash-sintetico-anterior',secreto)});
    const findOne=vi.fn().mockResolvedValue({id,activo:true,rol:'VENDEDOR',contrasenaHash:'hash-sintetico-anterior'});
    const guard=new JwtAuthGuard({verifyAsync} as unknown as JwtService,{findOne} as unknown as Repository<UsuarioEntity>,{getOrThrow:()=>secreto} as unknown as ConfigService);
    await expect(guard.canActivate(contexto)).resolves.toBe(true);
    expect(req.usuario).not.toHaveProperty('contrasenaHash');
    findOne.mockResolvedValue({id,activo:true,rol:'VENDEDOR',contrasenaHash:'hash-sintetico-nuevo'});
    await expect(guard.canActivate(contexto)).rejects.toBeInstanceOf(UnauthorizedException);
    verifyAsync.mockRejectedValue(new Error('expired'));
    await expect(guard.canActivate(contexto)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
