'use server';

import { iniciarSesionWeb, cerrarSesionWeb } from './lib/sesion-servidor';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';

import { API_BASE_URL as API } from './lib/api-servidor';

type RespuestaLogin = { accessToken?: string; expiresIn?: number; usuario?: { rol?: string } };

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

  if (!datos.expiresIn || !Number.isSafeInteger(datos.expiresIn) || datos.expiresIn < 1 || datos.expiresIn > 900)
    redirect('/acceso?error=servicio&codigo=RESPUESTA_INVALIDA');
  await iniciarSesionWeb(datos.accessToken,datos.expiresIn);
  redirect(`/panel?mensaje=sesion-iniciada&aviso=${randomUUID()}`);
}

export async function cerrarSesion() {
  await cerrarSesionWeb();
  redirect('/acceso?mensaje=sesion-cerrada');
}
