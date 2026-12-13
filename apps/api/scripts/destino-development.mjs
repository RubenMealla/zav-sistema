// No registrar la URL: puede contener credenciales.
export function validarDestinoDevelopment(env) {
  let url;
  try { url = new URL(env.DATABASE_URL ?? ''); }
  catch { throw new Error('DATABASE_URL de desarrollo inválida.'); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || url.hash) {
    throw new Error('DATABASE_URL de desarrollo inválida.');
  }
  const parametrosPermitidos = new Set(['sslmode', 'ssl', 'channel_binding', 'application_name', 'connect_timeout']);
  if ([...url.searchParams.keys()].some(clave => !parametrosPermitidos.has(clave))) {
    throw new Error('DATABASE_URL de desarrollo contiene parámetros no permitidos.');
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (['localhost', '127.0.0.1', '[::1]'].includes(host)) return;
  const esperado = (env.ZAV_DATABASE_HOST_DESARROLLO ?? '').trim().toLowerCase().replace(/\.$/, '');
  if (!esperado || esperado !== host) {
    throw new Error('La base remota de desarrollo requiere un host QA verificado en ZAV_DATABASE_HOST_DESARROLLO.');
  }
}
