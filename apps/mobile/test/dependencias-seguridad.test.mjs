import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);

test('Expo Router decodifica y codifica consultas con el paquete corregido', () => {
  const desdeRouter = createRequire(require.resolve('expo-router/package.json'));
  const query = desdeRouter('query-string');
  assert.equal(query.parse('x=a%20b').x, 'a b');
  assert.equal(query.parse('x=%ZZ').x, '%ZZ');
  assert.equal(query.stringify({ x: 'a b' }), 'x=a%20b');
});

test('fingerprint mantiene acceso CommonJS y patrones de exclusión', () => {
  const desdeExpo = createRequire(require.resolve('expo/package.json'));
  const desdeFingerprint = createRequire(desdeExpo.resolve('@expo/fingerprint'));
  const { Minimatch } = desdeFingerprint('minimatch');
  const regla = new Minimatch('**/node_modules/**', { dot: true });
  assert.equal(regla.match('apps/mobile/node_modules/pkg/index.js'), true);
  assert.equal(regla.match('apps/mobile/src/lib/api.ts'), false);
});
