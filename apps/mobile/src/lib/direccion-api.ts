export function validarOrigenApi(valor: string, esQa: boolean): string {
  const texto = valor.trim().replace(/\/+$/, '');
  let url: URL;
  try {
    url = new URL(texto);
  } catch {
    throw new Error('Ingresa una URL válida, por ejemplo http://192.168.1.20:3001.');
  }

  if (!['http:', 'https:'].includes(url.protocol) ||
      !url.hostname || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Usa solamente la dirección del servidor, sin rutas ni credenciales.');
  }

  if (esQa && url.hostname.toLowerCase().replace(/\.$/, '') === 'zav-api-2026.onrender.com') {
    throw new Error('El APK de pruebas no puede utilizar la API de producción.');
  }

  if (url.protocol === 'http:') {
    const partes = url.hostname.split('.').map(Number);
    const esIpv4 = partes.length === 4 && partes.every((n) => Number.isInteger(n) && n >= 0 && n <= 255);
    const esPrivada = esIpv4 && (
      partes[0] === 10 ||
      (partes[0] === 172 && partes[1] >= 16 && partes[1] <= 31) ||
      (partes[0] === 192 && partes[1] === 168)
    );
    if (!esPrivada || !url.port) {
      throw new Error('Para HTTP utiliza la IP privada y el puerto de tu PC (ej. 192.168.1.20:3001).');
    }
  }

  return url.origin;
}
