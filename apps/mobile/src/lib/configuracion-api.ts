import * as SecureStore from 'expo-secure-store';
import { validarOrigenApi } from './direccion-api';

const CLAVE_API_QA = 'zav_api_pruebas_v1';
const API_INICIAL = (process.env.EXPO_PUBLIC_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
export const ES_COMPILACION_QA = process.env.EXPO_PUBLIC_BUILD_CHANNEL === 'qa';

let apiActual = ES_COMPILACION_QA && API_INICIAL ? validarDireccionApi(API_INICIAL) : API_INICIAL;

export function obtenerDireccionApi(): string {
  return apiActual;
}

export function validarDireccionApi(valor: string): string {
  return validarOrigenApi(valor, ES_COMPILACION_QA);
}

export async function cargarDireccionApi(): Promise<string> {
  if (!ES_COMPILACION_QA) return apiActual;
  const guardada = await SecureStore.getItemAsync(CLAVE_API_QA);
  if (guardada) {
    try {
      apiActual = validarDireccionApi(guardada);
    } catch {
      await SecureStore.deleteItemAsync(CLAVE_API_QA);
    }
  }
  return apiActual;
}

export async function configurarDireccionApi(valor: string): Promise<string> {
  if (!ES_COMPILACION_QA) {
    throw new Error('Esta configuración solo está disponible en la versión QA.');
  }
  const nueva = validarDireccionApi(valor);
  await SecureStore.setItemAsync(CLAVE_API_QA, nueva);
  apiActual = nueva;
  return nueva;
}
