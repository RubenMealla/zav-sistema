'use server';

import { cookies } from 'next/headers';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';

import { API_BASE_URL as API } from './lib/api-servidor';
const COOKIE = 'zav_acceso';

type RespuestaLogin = { accessToken?: string; usuario?: { rol?: string } };

export async function iniciarSesion(formulario: FormData) {
  const identificador = String(formulario.get('identificador') ?? '').trim();
  const contrasena = String(formulario.get('contrasena') ?? '');
  if (!identificador || !contrasena) redirect('/acceso?error=datos&codigo=VALIDACION');

  let respuesta: Response;
  try {
    respuesta = await fetch(`${API}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identificador, contrasena }),
      cache: 'no-store',
    });
  } catch {
    redirect('/acceso?error=conexion&codigo=RED');
  }
  if (!respuesta.ok) {
    const clave =
      respuesta.status === 400 ? 'datos'
      : respuesta.status === 401 ? 'credenciales'
      : respuesta.status === 403 ? 'permisos'
      : 'servicio';
    redirect(`/acceso?error=${clave}&codigo=${respuesta.status}`);
  }
  let datos: RespuestaLogin;
  try {
    datos = (await respuesta.json()) as RespuestaLogin;
  } catch {
    redirect('/acceso?error=servicio&codigo=RESPUESTA_INVALIDA');
  }
  if (!datos.accessToken || datos.usuario?.rol !== 'ADMINISTRADOR') {
    redirect('/acceso?error=permisos&codigo=403');
  }

  (await cookies()).set(COOKIE, datos.accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 15 * 60,
  });
  redirect(`/panel?mensaje=sesion-iniciada&aviso=${randomUUID()}`);
}

export async function cerrarSesion() {
  (await cookies()).delete(COOKIE);
  redirect('/acceso?mensaje=sesion-cerrada');
}
