import { createHmac } from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';

// Cambiar INACTIVIDAD_SEGUNDOS en desarrollo para ensayar expiración.
export const INACTIVIDAD_SEGUNDOS = 15 * 60;
export const SESION_MAXIMA_SEGUNDOS = 8 * 60 * 60;
export function segundosAhora() { return Math.floor(Date.now()/1000); }
export function duracionSesion(inicio: number, ahora = segundosAhora()) {
  if (!Number.isSafeInteger(inicio) || inicio > ahora || ahora-inicio >= SESION_MAXIMA_SEGUNDOS)
    throw new UnauthorizedException('La sesión alcanzó su duración máxima. Vuelve a ingresar.');
  return Math.min(INACTIVIDAD_SEGUNDOS, SESION_MAXIMA_SEGUNDOS-(ahora-inicio));
}
// Huella autenticada de la credencial, no se expone la contraseña ni su hash.
export function huellaCredencial(hash: string, secreto: string) {
  return createHmac('sha256',secreto).update('zav:credencial:v1:').update(hash).digest('base64url');
}
