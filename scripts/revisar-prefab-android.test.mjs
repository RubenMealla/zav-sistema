import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { tipoPrefab, inspeccionarPrefab } from './revisar-prefab-android.mjs';

test('identifica un target Prefab de cabeceras sin confundirlo con una biblioteca', () => {
  assert.equal(tipoPrefab('add_library(react-native-worklets::worklets INTERFACE IMPORTED)'), 'solo-cabeceras');
  assert.equal(tipoPrefab('add_library(react-native-worklets::worklets SHARED IMPORTED)\nset_target_properties(react-native-worklets::worklets PROPERTIES IMPORTED_LOCATION "/a/libworklets.so")'), 'biblioteca');
  assert.equal(tipoPrefab('add_library(otro::otro INTERFACE IMPORTED)'), 'desconocido');
  assert.equal(tipoPrefab('add_library(react-native-worklets::worklets SHARED IMPORTED)'), 'desconocido');
});
test('correlaciona solo un binario release de la misma ABI con el modelo obsoleto', () => {
  const root = mkdtempSync(join(tmpdir(), 'zav-prefab-'));
  try {
    const cxx = join(root, 'core', '.cxx');
    const worklets = join(root, 'worklets', 'android');
    const config = join(cxx, 'RelWithDebInfo', 'hash', 'prefab', 'x86', 'prefab', 'lib', 'react-native-workletsConfig.cmake');
    const lib = join(worklets, 'build', 'intermediates', 'cxx', 'RelWithDebInfo', 'hash', 'obj', 'x86', 'libworklets.so');
    mkdirSync(dirname(config), { recursive: true });
    writeFileSync(config, 'add_library(react-native-worklets::worklets INTERFACE IMPORTED)');
    assert.equal(inspeccionarPrefab(cxx, worklets)[0].bibliotecas, 0);
    mkdirSync(dirname(lib), { recursive: true });
    writeFileSync(lib, 'fixture');
    const [dato] = inspeccionarPrefab(cxx, worklets);
    assert.equal(dato.abi, 'x86');
    assert.equal(dato.release, true);
    assert.equal(dato.tipo, 'solo-cabeceras');
    assert.equal(dato.bibliotecas, 1);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
test('la guarda de producción no está vinculada al preBuild común', () => {
  const gradle = readFileSync(new URL('../apps/mobile/scripts/variantes-android.gradle', import.meta.url), 'utf8');
  const final = gradle.slice(gradle.indexOf('def verificarProduccionZav ='));
  assert.doesNotMatch(final, /preProductionReleaseBuild/);
  assert.match(final, /packageProductionRelease/);
  assert.match(final, /assembleProductionRelease/);
  assert.match(final, /dependsOn\(verificarProduccionZav\)/);
});
