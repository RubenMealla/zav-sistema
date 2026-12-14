import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function transformarAndroidVariantes(gradle, manifiesto) {
  const base = /applicationId\s+["']bo\.zav\.gestion\.vendedor["']/;
  if (!base.test(gradle) || !/namespace\s+["']bo\.zav\.gestion\.vendedor["']/.test(gradle)) {
    throw new Error('Prebuild base Android debe usar el paquete y namespace de producción.');
  }
  if (/^\s*productFlavors\s*\{/m.test(gradle) || gradle.includes('variantes-android.gradle')) {
    throw new Error('Se requiere un Android recién generado, sin variantes previas.');
  }
  const aplicaciones = manifiesto.match(/<application\b[^>]*>/g) ?? [];
  if (aplicaciones.length !== 1 || !/android:label="@string\/app_name"/.test(aplicaciones[0])) {
    throw new Error('AndroidManifest base no coincide con Expo: revisar antes de modificar.');
  }
  const aplicacion = aplicaciones[0];
  const nueva = aplicacion
    .replace('android:label="@string/app_name"', () => 'android:label="${zavLabel}"')
    .replace(/\s+android:usesCleartextTraffic="[^"]*"/, '') // control explícito por variante
    .replace(/>$/, () => ' android:usesCleartextTraffic="${zavCleartext}">');
  const manifest = manifiesto.replace(aplicacion, () => nueva)
    .replace(/android:scheme="bo\.zav\.gestion\.vendedor"/g, () => 'android:scheme="${applicationId}"');
  return {
    gradle: gradle.trimEnd() + '\n\napply from: file("../../scripts/variantes-android.gradle")\n',
    manifest,
  };
}

export function configurarAndroidVariantes(android) {
  const gradle = join(android, 'app', 'build.gradle');
  const manifiesto = join(android, 'app', 'src', 'main', 'AndroidManifest.xml');
  const salida = transformarAndroidVariantes(readFileSync(gradle, 'utf8'), readFileSync(manifiesto, 'utf8'));
  writeFileSync(gradle, salida.gradle);
  writeFileSync(manifiesto, salida.manifest);
}
