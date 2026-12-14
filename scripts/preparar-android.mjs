import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve, win32 } from 'node:path';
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
  if (!/^[a-z]:\\/i.test(ruta) || !win32.isAbsolute(ruta)) throw new Error('Usa una ruta local de Windows, no una ruta de red.');
  if (/\s/.test(ruta)) throw new Error('La ruta del repositorio no debe contener espacios para esta compilación.');
  return ruta.length > 12 ? 'Ruta extensa: se comprobará la compilación con el almacén virtual acortado. No es necesario clonar otra copia.' : '';
}

export function comandoInstalacion(hayWebOApi) {
  return hayWebOApi
    ? 'pnpm install --frozen-lockfile --prefer-offline --ignore-scripts'
    : 'pnpm --filter @zav/mobile... install --frozen-lockfile --prefer-offline';
}

// Excepción local y acotada: solo Argon2 tiene permiso de ejecución.
// No omitir silenciosamente nuevos hooks ni una política distinta.
export function validarPoliticaWindows(workspace, manifiestos) {
  const bloque = workspace.match(/^allowBuilds:\r?\n((?:[ \t]+[^\r\n]+\r?\n)+)/m);
  const permisos = bloque?.[1].trim().split(/\r?\n/).map(l => l.trim()).sort();
  const esperado = ['argon2: true', 'sharp: false', 'unrs-resolver: false'].sort();
  if (JSON.stringify(permisos) !== JSON.stringify(esperado)) {
    throw new Error('Cambió allowBuilds; revisar la instalación Windows antes de omitir hooks automáticos.');
  }
  const nombres = Object.keys(manifiestos).sort();
  if (JSON.stringify(nombres) !== JSON.stringify(['apps/api/package.json', 'apps/mobile/package.json', 'apps/web/package.json', 'package.json'])) {
    throw new Error('Cambió el conjunto de manifiestos del workspace; revisar sus hooks.');
  }
  for (const [ruta, manifiesto] of Object.entries(manifiestos)) {
    if (Object.keys(manifiesto.scripts ?? {}).some(k => /^(preinstall|install|postinstall|prepublish|preprepare|prepare|postprepare)$/.test(k))) {
      throw new Error('Hook de instalación nuevo en ' + ruta + '. Revisar antes de continuar.');
    }
  }
}

export function validarInstaladorArgon2(argon, gyp) {
  if (argon.name !== 'argon2' || argon.version !== '0.45.1' ||
      argon.scripts?.install !== 'cross-env ZERO_AR_DATE=1 node-gyp-build' ||
      argon.scripts?.preinstall || argon.scripts?.postinstall ||
      gyp.name !== 'node-gyp-build' || gyp.version !== '4.8.4' ||
      gyp.bin?.['node-gyp-build-test'] !== 'build-test.js') {
    throw new Error('Cambió el instalador fijado de Argon2; revisar el procedimiento Windows.');
  }
}

function comprobarArgon2(entorno) {
  const api = createRequire(join(raiz, 'apps', 'api', 'package.json'));
  // El módulo principal de la versión fijada está en la raíz de su paquete.
  const directorio = dirname(api.resolve('argon2'));
  const argon = JSON.parse(readFileSync(join(directorio, 'package.json'), 'utf8'));
  const req = createRequire(join(directorio, 'package.json'));
  const gyp = req('node-gyp-build/package.json');
  validarInstaladorArgon2(argon, gyp);
  const prueba = req.resolve('node-gyp-build/build-test.js');
  const envPrueba = { ...entorno, ZERO_AR_DATE: '1' };
  delete envPrueba.ARGON2;
  console.log('Comprobando binario precompilado Argon2 sin lanzadores .cmd de pnpm.');
  // node-gyp-build primero ejecuta esta misma prueba; si no existe un binario
  // compatible, detenerse en vez de compilar desde fuente sin configuración.
  ejecutar(process.execPath, [prueba], { cwd: directorio, env: envPrueba, stdio: 'inherit' });
  ejecutar(process.execPath, ['-e', "const r=require('node:module').createRequire(require('node:path').resolve('apps/api/package.json'));const a=r('argon2');(async()=>{const h=await a.hash('prueba-local',{type:a.argon2id});if(!h.startsWith('$argon2id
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
  const permitidas = ['--regenerar', '--renovar-dependencias', '--abrir', '--diagnostico'];
  if (opciones.some(o => !permitidas.includes(o))) throw new Error('Opciones: ' + permitidas.join(', '));
  const perfil = perfilAndroid(canal);
  if (process.platform !== 'win32') throw new Error('Preparador gráfico para Windows. Linux conserva el procedimiento CI.');
  const avisoRuta = validarRutaWindows(raiz);
  if (avisoRuta) console.warn(avisoRuta);
  if (process.versions.node.split('.')[0] !== '24') throw new Error('Se requiere Node.js 24.');
  if (!opciones.includes('--diagnostico') && ejecutar('git', ['status', '--porcelain'])) throw new Error('Árbol de trabajo con cambios. Revisarlos y conservarlos antes de preparar.');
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
  const hayWebOApi = ['api', 'web'].some(a => existsSync(join(raiz, 'apps', a, 'node_modules')));
  if (opciones.includes('--diagnostico')) {
    console.log('Repositorio: ' + raiz);
    console.log('Rama: ' + ejecutar('git', ['branch', '--show-current']));
    console.log('SHA: ' + ejecutar('git', ['rev-parse', 'HEAD']));
    console.log('Estado Git: ' + (ejecutar('git', ['status', '--short']) || 'limpio'));
    console.log('SDK: ' + sdk + ' | Ninja: ' + ninjaVersion + ' | Java 17');
    console.log('Android generado: ' + existsSync(android));
    console.log('Dependencias de API/web presentes: ' + hayWebOApi);
    console.log('Instalación prevista: ' + comandoInstalacion(hayWebOApi));
    try {
      console.log('Worklets: ' + createRequire(join(movil, 'package.json')).resolve('react-native-worklets/package.json'));
    } catch {
      console.log('Worklets aún no instalado.');
    }
    return;
  }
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
  // La instalación compartida no debe dejar sin dependencias a API o web.
  const rutas = [[join(raiz, 'node_modules'), 'node_modules'], ...['api', 'web', 'mobile'].map(a => [join(raiz, 'apps', a, 'node_modules'), a + '-node_modules'])];
  const movidas = [];
  const renovar = opciones.includes('--renovar-dependencias');
  const instalacion = comandoInstalacion(hayWebOApi);
  if (!renovar && hayWebOApi) {
    throw new Error('Hay dependencias compartidas existentes. Para prepararlas con respaldo usa --renovar-dependencias. Antes detén API, web y Metro.');
  }
  if (hayWebOApi) {
    const archivos = ejecutar('git', ['ls-files']).split(/\r?\n/).filter(p => /(^|\/)package\.json$/.test(p));
    const manifiestos = Object.fromEntries(archivos.map(p => [p, JSON.parse(readFileSync(join(raiz, p), 'utf8'))]));
    validarPoliticaWindows(readFileSync(join(raiz, 'pnpm-workspace.yaml'), 'utf8'), manifiestos);
  }
  let renovacionCompleta = false;
  try {
    if (renovar) {
      for (const [ruta, nombre] of rutas) {
        if (existsSync(ruta)) {
          conservar(ruta, nombre);
          movidas.push([ruta, nombre]);
        }
      }
      renovacionCompleta = true;
    }
    ejecutar('cmd.exe', ['/d', '/c', instalacion], { stdio: 'inherit', env: entorno });
    const req = createRequire(join(movil, 'package.json'));
    req.resolve('expo/package.json');
    req.resolve('react-native-worklets/package.json');
    if (hayWebOApi) {
      comprobarArgon2(entorno);
      createRequire(join(raiz, 'apps', 'web', 'package.json')).resolve('next/package.json');
    }
  } catch (error) {
    if (renovar) {
      // No eliminar archivos previos: apartar la instalación fallida y devolver las rutas originales.
      for (const [ruta, nombre] of rutas) {
        if (renovacionCompleta && existsSync(ruta)) conservar(ruta, 'fallida-' + nombre);
      }
      for (const [ruta, nombre] of movidas.reverse()) {
        renameSync(join(respaldo, nombre), ruta);
      }
      console.error('Se restauraron las carpetas anteriores de dependencias. Respaldo: ' + respaldo);
    }
    throw error;
  }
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
)||!(await a.verify(h,'prueba-local'))||await a.verify(h,'incorrecta'))throw Error('Verificación Argon2id fallida');console.log('Argon2id: hash y verificación correctos')})().catch(e=>{console.error(e);process.exitCode=1})"], { env: entorno, stdio: 'inherit' });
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
  const permitidas = ['--regenerar', '--renovar-dependencias', '--abrir', '--diagnostico'];
  if (opciones.some(o => !permitidas.includes(o))) throw new Error('Opciones: ' + permitidas.join(', '));
  const perfil = perfilAndroid(canal);
  if (process.platform !== 'win32') throw new Error('Preparador gráfico para Windows. Linux conserva el procedimiento CI.');
  const avisoRuta = validarRutaWindows(raiz);
  if (avisoRuta) console.warn(avisoRuta);
  if (process.versions.node.split('.')[0] !== '24') throw new Error('Se requiere Node.js 24.');
  if (!opciones.includes('--diagnostico') && ejecutar('git', ['status', '--porcelain'])) throw new Error('Árbol de trabajo con cambios. Revisarlos y conservarlos antes de preparar.');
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
  const hayWebOApi = ['api', 'web'].some(a => existsSync(join(raiz, 'apps', a, 'node_modules')));
  if (opciones.includes('--diagnostico')) {
    console.log('Repositorio: ' + raiz);
    console.log('Rama: ' + ejecutar('git', ['branch', '--show-current']));
    console.log('SHA: ' + ejecutar('git', ['rev-parse', 'HEAD']));
    console.log('Estado Git: ' + (ejecutar('git', ['status', '--short']) || 'limpio'));
    console.log('SDK: ' + sdk + ' | Ninja: ' + ninjaVersion + ' | Java 17');
    console.log('Android generado: ' + existsSync(android));
    console.log('Dependencias de API/web presentes: ' + hayWebOApi);
    console.log('Instalación prevista: ' + comandoInstalacion(hayWebOApi));
    try {
      console.log('Worklets: ' + createRequire(join(movil, 'package.json')).resolve('react-native-worklets/package.json'));
    } catch {
      console.log('Worklets aún no instalado.');
    }
    return;
  }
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
  // La instalación compartida no debe dejar sin dependencias a API o web.
  const rutas = [[join(raiz, 'node_modules'), 'node_modules'], ...['api', 'web', 'mobile'].map(a => [join(raiz, 'apps', a, 'node_modules'), a + '-node_modules'])];
  const movidas = [];
  const renovar = opciones.includes('--renovar-dependencias');
  const instalacion = comandoInstalacion(hayWebOApi);
  if (!renovar && hayWebOApi) {
    throw new Error('Hay dependencias compartidas existentes. Para prepararlas con respaldo usa --renovar-dependencias. Antes detén API, web y Metro.');
  }
  let renovacionCompleta = false;
  try {
    if (renovar) {
      for (const [ruta, nombre] of rutas) {
        if (existsSync(ruta)) {
          conservar(ruta, nombre);
          movidas.push([ruta, nombre]);
        }
      }
      renovacionCompleta = true;
    }
    ejecutar('cmd.exe', ['/d', '/c', instalacion], { stdio: 'inherit', env: entorno });
    const req = createRequire(join(movil, 'package.json'));
    req.resolve('expo/package.json');
    req.resolve('react-native-worklets/package.json');
    if (hayWebOApi) {
      ejecutar(process.execPath, ['-e', "const r=require('node:module').createRequire(require('node:path').resolve('apps/api/package.json'));r('argon2').hash('prueba-local').catch(e=>{console.error(e);process.exitCode=1})"], { stdio: 'inherit' });
      createRequire(join(raiz, 'apps', 'web', 'package.json')).resolve('next/package.json');
    }
  } catch (error) {
    if (renovar) {
      // No eliminar archivos previos: apartar la instalación fallida y devolver las rutas originales.
      for (const [ruta, nombre] of rutas) {
        if (renovacionCompleta && existsSync(ruta)) conservar(ruta, 'fallida-' + nombre);
      }
      for (const [ruta, nombre] of movidas.reverse()) {
        renameSync(join(respaldo, nombre), ruta);
      }
      console.error('Se restauraron las carpetas anteriores de dependencias. Respaldo: ' + respaldo);
    }
    throw error;
  }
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
