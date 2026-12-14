const { spawnSync } = require('node:child_process');
const { readFileSync, mkdirSync } = require('node:fs');
const { join, resolve, dirname } = require('node:path');

const movil = resolve(__dirname, '..');
const raiz = resolve(movil, '../..');

function entornoVariante(canal, base = process.env) {
  if (!['qa', 'release'].includes(canal)) throw new Error('Canal Android desconocido.');
  return {
    ...Object.fromEntries(Object.entries(base).filter(([k]) => !k.toUpperCase().startsWith('EXPO_PUBLIC_'))),
    EXPO_NO_DOTENV: '1',
    EXPO_PUBLIC_BUILD_CHANNEL: canal,
    EXPO_PUBLIC_API_BASE_URL: canal === 'qa'
      ? 'https://zav-api-catalogo-qa.onrender.com'
      : 'https://zav-api-2026.onrender.com',
    EXPO_PUBLIC_MAP_STYLE_URL: 'https://tiles.openfreemap.org/styles/liberty',
  };
}

function ejecutar(programa, args, opciones) {
  const resultado = spawnSync(programa, args, opciones);
  if (resultado.error) throw resultado.error;
  if (resultado.status !== 0) throw new Error(programa + ' terminó con código ' + resultado.status);
  return resultado.stdout?.trim() ?? '';
}

function verificarProduccion(canal) {
  if (canal !== 'release') return;
  const git = args => ejecutar('git', args, { cwd: raiz, encoding: 'utf8' });
  if (git(['branch', '--show-current']) !== 'main' || git(['status', '--porcelain'])) {
    throw new Error('Producción solo desde main estable, autorizado y limpio. Selecciona qaRelease.');
  }
  ejecutar(process.execPath, [join(raiz, 'scripts/verificar-version.mjs'), '--estable'], { cwd: raiz, stdio: 'inherit' });
}

function main() {
  const [canal, ...args] = process.argv.slice(2);
  const env = entornoVariante(canal);
  verificarProduccion(canal);
  if (args[0] === '--verificar') return;
  if (args[0] === '--config') {
    if (args.length !== 2) throw new Error('Directorio de assets requerido.');
    const destino = resolve(args[1]);
    mkdirSync(destino, { recursive: true });
    const generador = join(dirname(require.resolve('expo-constants/package.json')), 'scripts/getAppConfig.js');
    ejecutar(process.execPath, [generador, movil, destino], { cwd: movil, env, stdio: 'inherit' });
    const config = JSON.parse(readFileSync(join(destino, 'app.config'), 'utf8'));
    const esperado = require('../app.json').expo;
    const qa = canal === 'qa';
    if (config.android?.package !== esperado.android.package + (qa ? '.qa' : '') ||
        config.name !== esperado.name + (qa ? ' QA' : '') ||
        config.version !== esperado.version ||
        config.android?.versionCode !== esperado.android.versionCode ||
        config.extra?.mapStyleUrl !== env.EXPO_PUBLIC_MAP_STYLE_URL) {
      throw new Error('Metadatos Expo incompatibles con la variante ' + canal);
    }
    return;
  }
  if (!args.length) throw new Error('Comando Node de Gradle requerido.');
  // RNGP invoca Expo CLI y el compositor de mapas con la misma lista Node.
  ejecutar(process.execPath, args, { cwd: process.cwd(), env, stdio: 'inherit' });
}

module.exports = { entornoVariante, verificarProduccion };
if (require.main === module) {
  try { main(); } catch (error) { console.error('ZAV: ' + error.message); process.exitCode = 1; }
}
