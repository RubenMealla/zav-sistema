import test from 'node:test';
import assert from 'node:assert/strict';
import { permiteRenovar } from '../src/lib/actividad-sesion.ts';
test('renovación por contacto solo en primer plano y con límite de frecuencia',()=>{
  assert.equal(permiteRenovar(30000,0,false,true,900),true);
  assert.equal(permiteRenovar(29000,0,false,true,900),false);
  assert.equal(permiteRenovar(30000,0,true,true,900),false);
  assert.equal(permiteRenovar(30000,0,false,false,900),false);
  assert.equal(permiteRenovar(20000,0,false,true,60),true);
});
