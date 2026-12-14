import test from 'node:test';
import assert from 'node:assert/strict';
import { perfilAndroid, validarRutaWindows, ajustarGradleProperties, soloScriptsPrebuild } from './preparar-android.mjs';

test('canales con orígenes distintos y rechazo de nombres desconocidos', () => {
  assert.equal(perfilAndroid('qa').EXPO_PUBLIC_API_BASE_URL, 'https://zav-api-catalogo-qa.onrender.com');
  assert.equal(perfilAndroid('release').EXPO_PUBLIC_API_BASE_URL, 'https://zav-api-2026.onrender.com');
  assert.throws(() => perfilAndroid('produccion'));
});
test('ruta corta y sin espacios', () => {
  assert.doesNotThrow(() => validarRutaWindows('C:\\z\\'));
  assert.doesNotThrow(() => validarRutaWindows('D:\\ZAV'));
  assert.throws(() => validarRutaWindows('C:\\Users\\Ruben\\Proyectos\\zav-sistema'));
  assert.throws(() => validarRutaWindows('C:\\mi zav'));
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
