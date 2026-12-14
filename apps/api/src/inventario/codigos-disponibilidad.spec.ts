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

describe('Disponibilidad y sugerencia de lote', () => {
  it('comprueba el código sin excluir lotes históricos', async () => {
    const query = vi.fn().mockResolvedValue([{ usado: true }]);
    const servicio = new CodigosService({ query } as unknown as DataSource);
    await expect(servicio.lote({ codigo: 'tj-zav-mor-001-20260101-01' })).resolves.toEqual({ codigo: 'TJ-ZAV-MOR-001-20260101-01', disponible: false });
    expect(query.mock.calls[0][0]).toContain('FROM lote');
    await expect(servicio.lote({ codigo: 'LOTE-01', elaboradoEl: '2026-01-01' })).rejects.toBeInstanceOf(BadRequestException);
  });
  it('no duplica el prefijo de un SKU histórico ZAV', async () => {
    const query = vi.fn().mockResolvedValueOnce([{ codigo: 'ZAV-MOR-001', activo: true }]).mockResolvedValueOnce([{ siguiente: '2' }]);
    const servicio = new CodigosService({ query } as unknown as DataSource);
    await expect(servicio.lote({ productoId: '11111111-1111-4111-8111-111111111111', elaboradoEl: '2026-01-01' })).resolves.toEqual({ codigo: 'TJ-ZAV-MOR-001-20260101-02', convencion: 'interna-editable' });
  });
});


describe('Serie corta de traslados',()=>{
  it('propone la siguiente referencia y amplía el número sin reservarlo',async()=>{
    const query=vi.fn().mockResolvedValue([{siguiente:'1'}]);
    const servicio=new CodigosService({query} as unknown as DataSource);
    await expect(servicio.traslado({})).resolves.toEqual({referencia:'TR-001'});
    expect(query.mock.calls[0][0]).toContain("tipo='TRASLADO'");
    query.mockResolvedValue([{siguiente:'1000'}]);
    await expect(servicio.traslado({})).resolves.toEqual({referencia:'TR-1000'});
    await expect(servicio.traslado({referencia:'TR-001'})).rejects.toBeInstanceOf(BadRequestException);
  });
});
