import { insertarEnOrden } from './orden-catalogo.js';

describe('Orden del catálogo', () => {
  it('inserta y desplaza sin repetir posiciones', () => {
    expect(insertarEnOrden(['A', 'B', 'C'], 'N', 2)).toEqual(['A', 'N', 'B', 'C']);
    expect(insertarEnOrden(['A', 'C'], 'B', 1)).toEqual(['B', 'A', 'C']);
    expect(insertarEnOrden(['A', 'C'], 'B', 3)).toEqual(['A', 'C', 'B']);
    expect(insertarEnOrden(['A'], 'B', 100)).toEqual(['A', 'B']);
    expect(insertarEnOrden(['A'], 'B', 0)).toEqual(['B', 'A']);
  });
});
