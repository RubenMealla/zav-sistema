import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validarQaRemoto, sembrarQaRemoto } from './qa-remoto.mjs';

const host = 'ep-muddy-tooth-b69ewxvb.c-2.sa-east-1.aws.neon.tech';
const entorno = {
  ZAV_QA_REMOTO: '1',
  ZAV_ENTORNO: 'development',
  DATABASE_URL: 'postgresql://zav_qa_owner:ejemplo@' + host + '/zav_qa?sslmode=require',
  ZAV_DATABASE_HOST_DESARROLLO: host,
  ZAV_QA_JWT_SECRET: 'a'.repeat(40),
  ZAV_QA_ADMIN_PASSWORD: 'b'.repeat(40),
  ZAV_QA_VENDEDOR_PASSWORD: 'c'.repeat(40),
};
test('QA remoto exige endpoint, base, rol y secretos independientes', () => {
  assert.doesNotThrow(() => validarQaRemoto(entorno));
  for (const cambio of [
    { ZAV_QA_REMOTO: '0' }, { ZAV_ENTORNO: 'production' },
    { DATABASE_URL: entorno.DATABASE_URL.replace('/zav_qa', '/neondb') },
    { DATABASE_URL: entorno.DATABASE_URL.replace('zav_qa_owner', 'otro') },
    { DATABASE_URL: entorno.DATABASE_URL.replace(host, 'otro.test'), ZAV_DATABASE_HOST_DESARROLLO: 'otro.test' },
    { ZAV_QA_ADMIN_PASSWORD: 'corta' }, { ZAV_QA_VENDEDOR_PASSWORD: entorno.ZAV_QA_ADMIN_PASSWORD },
  ]) assert.throws(() => validarQaRemoto({ ...entorno, ...cambio }));
});
test('cuentas QA existentes conservan sus contraseñas y no se escriben de nuevo', async () => {
  let consultas = 0;
  const manager = { async query(sql, args = []) {
    consultas++;
    if (sql.startsWith('SELECT current_database')) return [{ nombre: 'zav_qa' }];
    if (sql.startsWith('SELECT rol')) return [{ rol: args[0] === 'admin@zav.test' ? 'ADMINISTRADOR' : 'VENDEDOR' }];
    throw new Error('No debe escribir cuentas existentes');
  } };
  await sembrarQaRemoto({ transaction: fn => fn(manager) }, entorno);
  assert.equal(consultas, 3);
});
