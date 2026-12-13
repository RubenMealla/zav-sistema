import { DataSource } from 'typeorm';
import { MIGRACIONES_ZAV } from './migraciones.mjs';
import { validarDestinoDevelopment } from './destino-development.mjs';

async function migrarDevelopment(sembrarQa) {
  if (process.env.ZAV_ENTORNO !== 'development') return;
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL no está configurada para el backend development.');
  }

  validarDestinoDevelopment(process.env);
  const dataSource = new DataSource({
    type: 'postgres',
    url: process.env.DATABASE_URL,
    synchronize: false,
    migrationsRun: false,
    migrationsTableName: 'typeorm_migraciones',
    migrationsTransactionMode: 'all',
    migrations: MIGRACIONES_ZAV,
    logging: false,
  });

  await dataSource.initialize();
  try {
    const ejecutadas = await dataSource.runMigrations();
    console.log(`Migraciones development ejecutadas: ${ejecutadas.length}`);
    for (const migracion of ejecutadas) console.log(` - ${migracion.name}`);
    if (sembrarQa) await sembrarQa(dataSource, process.env);
  } finally {
    await dataSource.destroy();
  }
}

try {
  let sembrarQa;
  if (process.env.ZAV_QA_REMOTO === '1') {
    const qa = await import('./qa-remoto.mjs');
    qa.validarQaRemoto(process.env);
    process.env.JWT_SECRET = process.env.ZAV_QA_JWT_SECRET;
    sembrarQa = qa.sembrarQaRemoto;
  }
  await migrarDevelopment(sembrarQa);
  await import('../dist/main.js');
} catch (error) {
  console.error('No fue posible iniciar la API.');
  console.error('Codigo:', error?.code ?? 'SIN_CODIGO');
  console.error(
    'Detalle:',
    error?.message?.replace(/postgres(?:ql)?:\/\/[^\s]+/g, '[URL_OCULTA]') ?? 'No disponible',
  );
  process.exitCode = 1;
}
