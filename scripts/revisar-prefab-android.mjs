import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const movil = join(raiz, 'apps', 'mobile');
const arquitecturas = ['arm64-v8a', 'armeabi-v7a', 'x86', 'x86_64'];

function buscar(dir, nombre) {
  if (!existsSync(dir)) return [];
  const salida = [];
  for (const entrada of readdirSync(dir, { withFileTypes: true })) {
    const ruta = join(dir, entrada.name);
    if (entrada.isDirectory()) salida.push(...buscar(ruta, nombre));
    else if (entrada.isFile() && entrada.name === nombre) salida.push(ruta);
  }
  return salida;
}

export function tipoPrefab(contenido) {
  const objetivo = /add_library\s*\(\s*["']?react-native-worklets::worklets["']?\s+(INTERFACE|SHARED|STATIC)\s+IMPORTED\b/i.exec(contenido);
  if (!objetivo) return 'desconocido';
  if (objetivo[1].toUpperCase() === 'INTERFACE') return 'solo-cabeceras';
  return /\bIMPORTED_LOCATION\b[\s\S]*?libworklets\.so/i.test(contenido) ? 'biblioteca' : 'desconocido';
}

export function inspeccionarPrefab(cxx, androidWorklets) {
  const binarios = buscar(join(androidWorklets, 'build', 'intermediates'), 'libworklets.so').filter(p => statSync(p).size > 0);
  return buscar(cxx, 'react-native-workletsConfig.cmake').map(ruta => {
    const partes = relative(cxx, ruta).split(/[\\/]/);
    const abi = arquitecturas.find(a => partes.includes(a));
    const tipo = tipoPrefab(readFileSync(ruta, 'utf8'));
    const release = /RelWithDebInfo|Release/i.test(partes[0] ?? '');
    const bibliotecas = abi ? binarios.filter(p => p.split(/[\\/]/).some(parte => parte === abi || parte === 'android.' + abi) &&
      /[\\/](RelWithDebInfo|release|Release)[\\/]/.test(p)) : [];
    return { ruta, abi, tipo, release, bibliotecas: bibliotecas.length };
  });
}

function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== '--reparar')) throw Error('Uso: node scripts/revisar-prefab-android.mjs [--reparar]');
  if (process.platform !== 'win32') throw Error('Diagnóstico de Android Studio Windows.');
  const reparar = args.includes('--reparar');
  if (reparar) {
    const ide = spawnSync('tasklist.exe', ['/FI', 'IMAGENAME eq studio64.exe', '/FO', 'CSV', '/NH'], { encoding: 'utf8' });
    if (ide.status !== 0 || /"studio64\.exe"/i.test(ide.stdout ?? '')) throw Error('Cierra Android Studio antes de respaldar modelos CMake.');
  }
  const req = createRequire(join(movil, 'package.json'));
  const expoReq = createRequire(req.resolve('expo/package.json'));
  const worklets = join(dirname(req.resolve('react-native-worklets/package.json')), 'android');
  const core = join(dirname(expoReq.resolve('expo-modules-core/package.json')), 'android');
  const reanimated = join(dirname(req.resolve('react-native-reanimated/package.json')), 'android');
  const modulos = [['expo-modules-core', core], ['react-native-reanimated', reanimated], ['app', join(movil, 'android', 'app')]];
  const respaldo = join(raiz, 'backups', 'prefab-android-' + Date.now());
  let modelos = 0;
  let renovados = 0;
  for (const [nombre, carpeta] of modulos) {
    const cxx = join(carpeta, '.cxx');
    const info = inspeccionarPrefab(cxx, worklets);
    modelos += info.length;
    console.log('\n' + nombre + ':');
    for (const dato of info) console.log(dato.abi ?? '?', dato.release ? 'release' : 'otro', dato.tipo, 'binarios release:', dato.bibliotecas, '\n ', dato.ruta);
    const stale = info.filter(d => d.release && d.tipo === 'solo-cabeceras');
    if (reparar && stale.length) {
      if (stale.some(d => !d.abi || !d.bibliotecas)) throw Error('No existe biblioteca release para todos los modelos obsoletos de ' + nombre + '. No se mueve su configuración.');
      mkdirSync(respaldo, { recursive: true });
      const destino = join(respaldo, nombre + '-cxx');
      renameSync(cxx, destino);
      renovados++;
      console.log('Modelo CMake conservado en: ' + destino);
    }
  }
  console.log('\nModelos encontrados:', modelos, '| carpetas respaldadas:', renovados);
  if (!modelos) console.warn('No se encontraron configuraciones Prefab. No se acredita el enlace.');
  if (!renovados) console.log('No se modificaron carpetas. Si persiste el enlace, revisar el modelo generado.');
  else console.log('Gradle debe regenerar los modelos respaldados. No se cambiaron dependencias ni librerías Worklets.');
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) { console.error('ZAV: ' + error.message); process.exitCode = 1; }
}
