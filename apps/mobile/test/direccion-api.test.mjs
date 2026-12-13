import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validarOrigenApi } from '../src/lib/direccion-api.ts';

test('QA admite HTTPS remoto y HTTP privado con puerto', () => {
  assert.equal(validarOrigenApi(' https://zav-api-catalogo-qa.onrender.com/ ', true), 'https://zav-api-catalogo-qa.onrender.com');
  assert.equal(validarOrigenApi('http://10.0.2.2:3001', true), 'http://10.0.2.2:3001');
});

test('QA rechaza producción, rutas, credenciales y HTTP público', () => {
  for (const destino of ['https://zav-api-2026.onrender.com', 'http://zav-api-2026.onrender.com:3001', 'https://ZAV-API-2026.ONRENDER.COM.', 'https://qa.example.test/api', 'https://u:p@qa.example.test', 'https://qa.example.test?x=1', 'http://qa.example.test:3001', 'http://10.0.2.2']) {
    assert.throws(() => validarOrigenApi(destino, true));
  }
});

test('el origen canónico se permite para release', () => {
  assert.equal(validarOrigenApi('https://zav-api-2026.onrender.com', false), 'https://zav-api-2026.onrender.com');
});
