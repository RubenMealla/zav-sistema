import test from 'node:test';
import assert from 'node:assert/strict';
import { perfilAndroid, validarRutaWindows, ajustarGradleProperties, soloScriptsPrebuild, comandoInstalacion, validarPoliticaWindows, validarInstaladorArgon2 } from './preparar-android.mjs';

test('canales con orígenes distintos y rechazo de nombres desconocidos', () => {
  assert.equal(perfilAndroid('qa').EXPO_PUBLIC_API_BASE_URL, 'https://zav-api-catalogo-qa.onrender.com');
  assert.equal(perfilAndroid('release').EXPO_PUBLIC_API_BASE_URL, 'https://zav-api-2026.onrender.com');
  assert.throws(() => perfilAndroid('produccion'));
});
test('permite el repositorio existente, avisa sobre rutas largas y rechaza rutas de red', () => {
  assert.equal(validarRutaWindows('C:\\z\\'), '');
  assert.equal(validarRutaWindows('D:\\ZAV'), '');
  assert.match(validarRutaWindows('C:\\Users\\Ruben\\Proyectos\\zav-sistema'), /Ruta extensa/);
  assert.throws(() => validarRutaWindows('C:\\mi zav'));
  assert.throws(() => validarRutaWindows('\\\\servidor\\proyecto'));
});
test('la instalación preserva el alcance de los otros proyectos existentes', () => {
  assert.equal(comandoInstalacion(true), 'pnpm install --frozen-lockfile --prefer-offline --ignore-scripts');
  assert.equal(comandoInstalacion(false), 'pnpm --filter @zav/mobile... install --frozen-lockfile --prefer-offline');
});
test('Gradle idempotente, sin reducir ABI', () => {
  const original = 'reactNativeArchitectures=armeabi-v7a,arm64-v8a,x86,x86_64\nandroid.cmakeVersion=3.22.1\norg.gradle.tooling.parallel=true\n';
  const salida = ajustarGradleProperties(original);
  assert.equal(ajustarGradleProperties(salida), salida);
  assert.match(salida, /reactNativeArchitectures=armeabi-v7a,arm64-v8a,x86,x86_64/);
  assert.match(salida, /android.cmakeVersion=3.31.6/);
  assert.doesNotMatch(salida, /3.22.1/);
});
test('solo se restauran modificaciones conocidas de scripts Expo', () => {
  const a = JSON.stringify({ scripts: { android: 'expo start --android', ios: 'expo start --ios' }, dependencies: { expo: '57' } });
  const b = JSON.stringify({ scripts: { android: 'expo run:android', ios: 'expo run:ios' }, dependencies: { expo: '57' } });
  assert.equal(soloScriptsPrebuild(a, b), true);
  assert.equal(soloScriptsPrebuild(a, b.replace('"57"', '"58"')), false);
});

test('la excepción Windows se detiene si cambian permisos o hooks', () => {
  const workspace = 'allowBuilds:\n  argon2: true\n  sharp: false\n  unrs-resolver: false\n';
  const manifiestos = Object.fromEntries(['package.json','apps/api/package.json','apps/web/package.json','apps/mobile/package.json'].map(p => [p,{scripts:{start:'node inicio'}}]));
  assert.doesNotThrow(() => validarPoliticaWindows(workspace, manifiestos));
  assert.throws(() => validarPoliticaWindows(workspace.replace('sharp: false','sharp: true'), manifiestos));
  assert.throws(() => validarPoliticaWindows(workspace, {...manifiestos, 'apps/api/package.json':{scripts:{postinstall:'node otro'}}}));
  assert.throws(() => validarPoliticaWindows(workspace, {...manifiestos, 'packages/otro/package.json':{}}));
});
test('solo admite los instaladores fijados en el lockfile', () => {
  const argon = {name:'argon2',version:'0.45.1',scripts:{install:'cross-env ZERO_AR_DATE=1 node-gyp-build'}};
  const gyp = {name:'node-gyp-build',version:'4.8.4',bin:{'node-gyp-build-test':'build-test.js'}};
  assert.doesNotThrow(() => validarInstaladorArgon2(argon,gyp));
  assert.doesNotThrow(() => validarInstaladorArgon2(argon, {...gyp, bin: {'node-gyp-build-test':'./build-test.js'}}));
  assert.throws(() => validarInstaladorArgon2(argon, {...gyp, bin: {'node-gyp-build-test':'../build-test.js'}}));
  assert.throws(() => validarInstaladorArgon2({...argon,version:'0.45.2'},gyp));
  assert.throws(() => validarInstaladorArgon2(argon,{...gyp,bin:{'node-gyp-build-test':'otro.js'}}));
});
