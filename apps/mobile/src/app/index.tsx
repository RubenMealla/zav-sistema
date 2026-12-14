import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError, perfil, renovarSesion } from '@/lib/api';
import { cargarDireccionApi, ES_COMPILACION_QA } from '@/lib/configuracion-api';
import { ConsolaQa } from '@/components/consola-qa';
import { borrarSesion, guardarSesion, leerSesion } from '@/lib/sesion';
import { permiteRenovar } from '@/lib/actividad-sesion';
import type { Sesion } from '@/lib/tipos';
import { LoginScreen } from '@/screens/login-screen';
import { VendedorScreen } from '@/screens/vendedor-screen';

export default function Inicio() {
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [cargando, setCargando] = useState(true);
  const actual=useRef<Sesion|null>(null);
  const ultima=useRef(0);
  const pendiente=useRef(false);
  const cola=useRef<Promise<void>>(Promise.resolve());
  const persistir=useCallback((operacion:()=>Promise<void>)=>{
    const siguiente=cola.current.catch(()=>{}).then(operacion);
    cola.current=siguiente;
    return siguiente;
  },[]);

  useEffect(() => {
    let activa = true;

    async function cargarSesionGuardada() {
      try {
        await cargarDireccionApi();
        const guardada = await leerSesion();
        if (!guardada) return;

        const usuario = await perfil(guardada.accessToken);
        if (usuario.rol !== 'VENDEDOR') {
          await borrarSesion();
          return;
        }

        if (activa) { actual.current={...guardada,usuario}; setSesion(actual.current); }
      } catch (error) {
        if (error instanceof ApiError && error.status !== 401 && error.status !== 403) {
          const guardada = await leerSesion();
          if (activa) {actual.current=guardada;setSesion(guardada);}
        } else {
          await borrarSesion();
        }
      } finally {
        if (activa) setCargando(false);
      }
    }

    void cargarSesionGuardada();
    return () => {
      activa = false;
    };
  }, []);

  async function iniciar(nueva: Sesion) {
    await persistir(()=>guardarSesion(nueva));
    actual.current=nueva;
    ultima.current=Date.now();
    setSesion(nueva);
  }

  const salir=useCallback(async()=>{
    actual.current=null;
    setSesion(null);
    await persistir(borrarSesion);
  },[persistir]);

  const actividad=useCallback(async()=>{
    const anterior=actual.current;
    const ahora=Date.now();
    if(!anterior || !permiteRenovar(ahora,ultima.current,pendiente.current,AppState.currentState==='active',anterior.expiresIn))return;
    pendiente.current=true;
    ultima.current=ahora;
    try{
      const nueva=await renovarSesion(anterior.accessToken);
      if(nueva.usuario?.id!==anterior.usuario.id || nueva.usuario.rol!=='VENDEDOR'||typeof nueva.accessToken!=='string'||!Number.isSafeInteger(nueva.expiresIn)||nueva.expiresIn<1||nueva.expiresIn>900)return;
      await persistir(async()=>{
        if(actual.current!==anterior)return;
        await guardarSesion(nueva);
        if(actual.current===anterior){actual.current=nueva;setSesion(nueva);}
      });
    }catch(e){
      if(actual.current===anterior && e instanceof ApiError && [401,403].includes(e.status)) await salir();
      // La pérdida de red no equivale a una sesión inválida.
    }finally{pendiente.current=false;}
  },[persistir,salir]);

  if (cargando) {
    return (
      <SafeAreaView style={styles.cargando}>
        <ActivityIndicator size="large" color="#b83b17" />
        <Text style={styles.texto}>Verificando sesión…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.segura} edges={['top', 'bottom']} onTouchStart={()=>void actividad()} onStartShouldSetResponderCapture={()=>{void actividad();return false;}}>
      {sesion ? (
        <VendedorScreen sesion={sesion} onCerrarSesion={salir} />
      ) : (
        <LoginScreen onSesion={iniciar} />
      )}
      {ES_COMPILACION_QA ? <ConsolaQa /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  segura: { flex: 1, backgroundColor: '#f6f5f0' },
  cargando: {
    flex: 1,
    backgroundColor: '#f6f5f0',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  texto: { color: '#66665e', fontSize: 13 },
});
