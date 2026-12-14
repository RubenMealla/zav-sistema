import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validarOrigenApi } from '../apps/mobile/src/lib/direccion-api.ts';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const movil = join(raiz, 'apps', 'mobile');
const android = join(movil, 'android');
const cmakeVersion = '3.31.6';

export function perfilAndroid(canal) {
  if (canal !== 'qa' && canal !== 'release') throw new Error('Canal requerido: qa o release.');
  const qa = canal === 'qa';
  return {
    EXPO_PUBLIC_BUILD_CHANNEL: canal,
    EXPO_PUBLIC_API_BASE_URL: validarOrigenApi(qa ? 'https://zav-api-catalogo-qa.onrender.com' : 'https://zav-api-2026.onrender.com', qa),
    EXPO_PUBLIC_MAP_STYLE_URL: 'https://tiles.openfreemap.org/styles/liberty',
    EXPO_NO_DOTENV: '1',
    CMAKE_VERSION: cmakeVersion,
  };
}

export function validarRutaWindows(ruta) {
  if (!/^[a-z]:\\[^\\\s]{1,8}\\?$/i.test(ruta)) throw new Error('Usa un clon en una ruta corta sin espacios, como C:\\z o C:\\ZAV. No muevas node_modules.');
}

export function ajustarGradleProperties(texto) {
  const lineas = texto.split(/\r?\n/).filter(l => !/^\s*(android\.cmakeVersion|org\.gradle\.tooling\.parallel)\s*=/.test(l));
  return lineas.join('\n').trimEnd() + '\nandroid.cmakeVersion=3.31.6\norg.gradle.tooling.parallel=false\n';
}

export function soloScriptsPrebuild(antes, despues) {
  const esperado = JSON.parse(antes);
  const real = JSON.parse(despues);
  if (real.scripts?.android === 'expo run:android') real.scripts.android = esperado.scripts.android;
  if (real.scripts?.ios === 'expo run:ios') real.scripts.ios = esperado.scripts.ios;
  return JSON.stringify(real) === JSON.stringify(esperado);
}

function ejecutar(cmd, args, opts = {}) {
  const resultado = spawnSync(cmd, args, { cwd: raiz, encoding: 'utf8', ...opts });
  if (resultado.error) throw resultado.error;
  if (resultado.status !== 0) throw new Error(cmd + ' terminó con código ' + resultado.status + ': ' + (resultado.stderr || ''));
  return resultado.stdout?.trim() ?? '';
}

function preparar() {
  const [canal, ...opciones] = process.argv.slice(2);
  const permitidas = ['--regenerar', '--renovar-dependencias', '--abrir'];
  if (opciones.some(o => !permitidas.includes(o))) throw new Error('Opciones: ' + permitidas.join(', '));
  const perfil = perfilAndroid(canal);
  if (process.platform !== 'win32') throw new Error('Preparador gráfico para Windows. Linux conserva el procedimiento CI.');
  validarRutaWindows(raiz);
  if (process.versions.node.split('.')[0] !== '24') throw new Error('Se requiere Node.js 24.');
  if (ejecutar('git', ['status', '--porcelain'])) throw new Error('Árbol de trabajo con cambios. Revisarlos y conservarlos antes de preparar.');
  if (canal === 'release') {
    if (ejecutar('git', ['branch', '--show-current']) !== 'main') throw new Error('Release local solo desde main estable.');
    ejecutar(process.execPath, ['scripts/verificar-version.mjs', '--estable'], { stdio: 'inherit' });
  }
  const pnpm = ejecutar('cmd.exe', ['/d', '/c', 'pnpm --version']);
  if (pnpm !== '12.4.2') throw new Error('Se requiere pnpm 12.4.2; detectado: ' + pnpm);
  const javaHome = process.env.JAVA_HOME;
  const java = javaHome ? join(javaHome, 'bin', 'java.exe') : 'java.exe';
  const javaInfo = spawnSync(java, ['-version'], { encoding: 'utf8' });
  if (javaInfo.status !== 0 || !/version "17[."]/.test(javaInfo.stderr || '')) throw new Error('Configura JAVA_HOME o PATH con JDK 17.');
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || join(process.env.LOCALAPPDATA, 'Android', 'Sdk');
  const ninja = join(sdk, 'cmake', cmakeVersion, 'bin', 'ninja.exe');
  const cmake = join(sdk, 'cmake', cmakeVersion, 'bin', 'cmake.exe');
  if (!existsSync(join(sdk, 'platform-tools', 'adb.exe')) || !existsSync(cmake) || !existsSync(ninja)) throw new Error('Instala Platform-Tools y CMake 3.31.6 desde SDK Manager.');
  const ninjaVersion = ejecutar(ninja, ['--version']);
  const [mayor, menor] = ninjaVersion.split('.').map(Number);
  if (!(mayor > 1 || (mayor === 1 && menor >= 12))) throw new Error('Se requiere Ninja >= 1.12.');
  const registro = ejecutar('reg.exe', ['query', 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\FileSystem', '/v', 'LongPathsEnabled']);
  if (!/LongPathsEnabled\s+REG_DWORD\s+0x1\b/i.test(registro)) throw new Error('Habilita LongPathsEnabled=1 en Windows y reinicia.');
  const procesos = ejecutar('tasklist.exe', ['/FI', 'IMAGENAME eq studio64.exe', '/FO', 'CSV', '/NH']);
  if (/"studio64\.exe"/i.test(procesos)) throw new Error('Cierra todas las ventanas de Android Studio antes de preparar.');
  const studio = process.env.ZAV_ANDROID_STUDIO || join(process.env.ProgramFiles, 'Android', 'Android Studio', 'bin', 'studio64.exe');
  if (opciones.includes('--abrir') && !existsSync(studio)) throw new Error('Android Studio no localizado. Configura ZAV_ANDROID_STUDIO con su ejecutable.');
  if (existsSync(android) && !opciones.includes('--regenerar')) throw new Error('Android ya existe. Usa --regenerar para conservarlo y volver a generarlo.');

  const entorno = { ...process.env, ...perfil, ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk };
  const respaldo = join(raiz, 'backups', 'android-local-' + Date.now());
  function conservar(ruta, nombre) {
    if (existsSync(ruta)) {
      mkdirSync(respaldo, { recursive: true });
      renameSync(ruta, join(respaldo, nombre));
      console.log('Respaldo privado: ' + join(respaldo, nombre));
    }
  }
  // Conservar la instalación anterior si se solicita una renovación del layout pnpm.
  if (opciones.includes('--renovar-dependencias')) {
    for (const [ruta, nombre] of [[join(raiz, 'node_modules'), 'node_modules'], ...['api', 'web', 'mobile'].map(a => [join(raiz, 'apps', a, 'node_modules'), a + '-node_modules'])]) {
      conservar(ruta, nombre);
    }
  }
  ejecutar('cmd.exe', ['/d', '/c', 'pnpm --filter @zav/mobile... install --frozen-lockfile --prefer-offline'], { stdio: 'inherit', env: entorno });
  const req = createRequire(join(movil, 'package.json'));
  const expoPackage = req.resolve('expo/package.json');
  const bin = req(expoPackage).bin;
  const cli = resolve(dirname(expoPackage), typeof bin === 'string' ? bin : bin.expo);
  if (!existsSync(cli)) throw new Error('Expo CLI no encontrado.');
  const manifiesto = join(movil, 'package.json');
  const original = readFileSync(manifiesto, 'utf8');
  conservar(android, 'android');
  try {
    ejecutar(process.execPath, [cli, 'prebuild', '--platform', 'android', '--no-install'], { cwd: movil, env: entorno, stdio: 'inherit' });
  } finally {
    const actual = readFileSync(manifiesto, 'utf8');
    if (actual !== original) {
      if (!soloScriptsPrebuild(original, actual)) throw new Error('Expo cambió más que los scripts de arranque. Revisar git diff; no se descartan cambios.');
      writeFileSync(manifiesto, original);
    }
  }
  if (!existsSync(join(android, 'gradlew.bat'))) throw new Error('No se generó Gradle Wrapper.');
  const propiedades = join(android, 'gradle.properties');
  writeFileSync(propiedades, ajustarGradleProperties(readFileSync(propiedades, 'utf8')));
  writeFileSync(join(android, 'gradle', 'gradle-daemon-jvm.properties'), 'toolchainVersion=17\n');
  const gradle = join(android, 'build.gradle');
  const contenido = readFileSync(gradle, 'utf8');
  if (!contenido.includes('tasks.named("updateDaemonJvm")')) {
    writeFileSync(gradle, contenido + '\n// Usar el JDK instalado, sin descargar toolchains para otras plataformas.\ntasks.named("updateDaemonJvm") {\n    toolchainPlatforms = []\n}\n');
  }
  // Solo valores públicos; los secretos de firma nunca se escriben aquí.
  const envLocal = join(movil, '.env.local');
  const publico = Object.entries(perfil).filter(([k]) => k.startsWith('EXPO_PUBLIC_')).map(([k, v]) => k + '=' + v).join('\n') + '\n';
  if (!existsSync(envLocal) || readFileSync(envLocal, 'utf8') !== publico) {
    conservar(envLocal, 'mobile.env.local');
    writeFileSync(envLocal, publico);
  }
  if (ejecutar('git', ['status', '--porcelain'])) throw new Error('La preparación produjo cambios versionados. Revisarlos antes de compilar.');
  console.log('Android preparado: ' + canal + ' | ' + perfil.EXPO_PUBLIC_API_BASE_URL + ' | Ninja ' + ninjaVersion);
  console.log('Usa el asistente Generate Signed App Bundle or APK y una clave correspondiente al canal.');
  if (opciones.includes('--abrir')) {
    const ide = spawn(studio, [android], { detached: true, stdio: 'ignore', env: entorno });
    ide.on('error', e => { console.error(e.message); process.exitCode = 1; });
    ide.unref();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { preparar(); } catch (error) { console.error('ZAV: ' + error.message); process.exitCode = 1; }
}
