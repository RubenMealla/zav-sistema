import { BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CodigosService } from './codigos.service.js';
describe('Disponibilidad de SKU',()=>{
  it('verifica códigos existentes sin excluir inactivos',async()=>{
    const query=vi.fn().mockResolvedValue([{usado:true}]);
    const servicio=new CodigosService({query} as unknown as DataSource);
    await expect(servicio.producto({codigo:'CHO-001'})).resolves.toEqual({codigo:'CHO-001',disponible:false});
    expect(query.mock.calls[0][0]).not.toContain('activo');
    expect(query.mock.calls[0][1]).toEqual(['CHO-001']);
    query.mockResolvedValue([{usado:false}]);
    await expect(servicio.producto({codigo:'CHO-002'})).resolves.toEqual({codigo:'CHO-002',disponible:true});
    await expect(servicio.producto({codigo:'CHO-001',familia:'Chorizos'})).rejects.toBeInstanceOf(BadRequestException);
  });
});
