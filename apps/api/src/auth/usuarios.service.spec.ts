import { BadRequestException, ConflictException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { datosUsuario, UsuariosService } from './usuarios.service.js';

describe('Administración de usuarios', () => {
  it('normaliza el identificador y valida longitud y rol', () => {
    const r=datosUsuario({nombre:'Vendedor Ensayo',identificador:' DEMO.ZAV ',rol:'VENDEDOR',contrasena:'clave-de-ensayo'},true);
    expect(r.valores).toEqual({nombre:'Vendedor Ensayo',identificador:'demo.zav',rol:'VENDEDOR',activo:true});
    expect(()=>datosUsuario({contrasena:'corta'},false)).toThrow(BadRequestException);
    expect(()=>datosUsuario({rol:'ADMINISTRADOR'},false)).toThrow(BadRequestException);
    expect(()=>datosUsuario({contrasena_hash:'dato'},false)).toThrow(BadRequestException);
  });
  it('impide desactivar la propia cuenta dentro de la transacción', async () => {
    const id='11111111-1111-4111-8111-111111111111';
    const query=vi.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([{id}]).mockResolvedValueOnce([{id,rol:'ADMINISTRADOR',activo:true}]);
    const db={transaction:async (fn: (m: unknown)=>Promise<unknown>)=>fn({query})};
    await expect(new UsuariosService(db as unknown as DataSource).guardar(id,{activo:false},id)).rejects.toBeInstanceOf(ConflictException);
    expect(query).toHaveBeenCalledTimes(3);
  });
});
