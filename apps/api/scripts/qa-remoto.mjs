import * as argon2 from 'argon2';
import { validarDestinoDevelopment } from './destino-development.mjs';

// Endpoint exclusivo del proyecto Neon QA; no se autoriza ningún otro destino.
const HOST_QA = 'ep-muddy-tooth-b69ewxvb.c-2.sa-east-1.aws.neon.tech';
const BASE_QA = 'zav_qa';

export function validarQaRemoto(env) {
  if (env.ZAV_QA_REMOTO !== '1' || env.ZAV_ENTORNO !== 'development') {
    throw new Error('QA remoto requiere activación explícita y entorno development.');
  }
  validarDestinoDevelopment(env);
  const url = new URL(env.DATABASE_URL);
  if (url.hostname !== HOST_QA || url.pathname !== '/' + BASE_QA ||
      (url.port && url.port !== '5432') || url.username !== 'zav_qa_owner') {
    throw new Error('El destino no corresponde a la base QA remota autorizada.');
  }
  const valores = [env.ZAV_QA_JWT_SECRET, env.ZAV_QA_ADMIN_PASSWORD, env.ZAV_QA_VENDEDOR_PASSWORD];
  if (valores.some(valor => typeof valor !== 'string' || valor.length < 32) ||
      new Set(valores).size !== valores.length) {
    throw new Error('QA remoto exige tres secretos independientes generados por Render.');
  }
}

// No elimina usuarios ni modifica contraseñas de cuentas existentes.
// La conexión se valida antes de iniciar la API y se comprueba nuevamente aquí.
export async function sembrarQaRemoto(dataSource, env) {
  validarQaRemoto(env);
  await dataSource.transaction(async manager => {
    const actual = await manager.query('SELECT current_database() AS nombre');
    if (actual[0]?.nombre !== BASE_QA) throw new Error('Base QA remota inesperada.');
    const cuentas = [
      ['Administrador QA', 'admin@zav.test', 'ADMINISTRADOR', env.ZAV_QA_ADMIN_PASSWORD],
      ['Vendedor QA', 'vendedor@zav.test', 'VENDEDOR', env.ZAV_QA_VENDEDOR_PASSWORD],
    ];
    for (const [nombre, identificador, rol, password] of cuentas) {
      const existentes = await manager.query('SELECT rol FROM usuario WHERE identificador = $1', [identificador]);
      if (existentes.length) {
        if (existentes.length !== 1 || existentes[0].rol !== rol) throw new Error('Rol inesperado de cuenta QA.');
        continue;
      }
      const hash = await argon2.hash(password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
      await manager.query(
        'INSERT INTO usuario (nombre, identificador, contrasena_hash, rol) VALUES ($1, $2, $3, $4)',
        [nombre, identificador, hash, rol],
      );
    }
  });
  console.log('Cuentas sintéticas QA comprobadas sin exponer credenciales.');
}
