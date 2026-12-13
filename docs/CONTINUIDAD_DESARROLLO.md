# Continuidad del desarrollo ZAV

## Estado al 12 de diciembre de 2026

- Producción: 1.1.0, build 10104, `main` en `e2a9d19b6accdcc23f026a1e8c9197bd4b587b3e`.
- Rama autorizada: `mantenimiento/limpieza-seguridad-imagenes`, [PR #77](https://github.com/RubenMealla/zav-sistema/pull/77) en borrador. Candidata de este lote: 1.1.1-rc.3, Android/iOS 10107. No publicada.
- Base: `ab73c0016d04be9a1d88f4755dc7f39fbce93f29`. Cuatro commits anteriores; este lote constituye el quinto, quedan cinco de diez. El SHA y estado exacto del nuevo lote se consultan en el PR y Actions; no se anticipan resultados.
- Vercel Preview anterior: `ab73c00`, READY. Render QA anterior: `86f4978` en `desarrollo/ventas-directas-catalogo`; requiere reconfigurar la rama. Conexión efectiva a Neon QA no certificada. Las ramas históricas QA estaban archivadas; no se reactivaron ni modificaron.
- APK QA 10107: por construir y verificar. El APK histórico 10106 de `e43f798` tuvo pruebas nativas aprobadas, pero su artefacto ya no aparece en Actions. No atribuir su hash a otro APK.
- Producción, ramas históricas y etiquetas se conservan. Once migraciones ya registradas en producción, ninguna nueva en este mantenimiento.

## Lote de cierre

Validación previa del destino de migraciones development, extracción del validador de origen Android para compartirlo con CI, regresiones y restricción de compilación release a main estable. Auditoría independiente del lockfile sin excepciones, con código de salida conservado. Versiones de raíz, aplicaciones, Expo y OpenAPI sincronizadas. Sin cambios de reglas de inventario, esquema ni contrato HTTP.

Revisión de avisos del issue #72: el aviso bajo de deepmerge [GHSA-gcqx-w48m-w2h4](https://github.com/advisories/GHSA-gcqx-w48m-w2h4) figura retirado; zod [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) requiere 4.6.6 y decode-uri-component [GHSA-qr28-fpjm-wq7f](https://github.com/advisories/GHSA-qr28-fpjm-wq7f) requiere 0.5.1. Los saltos mayores de glob/minimatch y uuid requieren compatibilidad Expo; no se fuerzan overrides ni se modifica el lockfile sin resolver y probar. El nuevo informe de auditoría determinará el recuento vigente. Mantener seguimiento abierto.

## Pendientes y criterio de salida

1. Verificar trabajos CI del nuevo SHA, incluyendo seguridad, auditoría, API, web, móvil y Android. Registrar resultados efectivos, incluidos fallos.
2. Confirmar host de una base QA con datos sintéticos y ausencia de conexión productiva. Render no permite cambiar la rama del servicio desde el conector actual; usar el panel del servicio QA, sin tocar producción. Configurar host verificado si se usa migración automática, comprobar salud, versión y logs. No ejecutar operaciones de negocio antes de confirmar aislamiento.
3. Comprobar Vercel Preview y APK QA en dispositivo; preservar sesiones y operaciones pendientes. Resolver riesgos de dependencias o documentar decisión explícita del propietario según exposición real.
4. Preparar 1.1.1 estable con contador superior al QA distribuido, validar `pnpm version:check --estable`, respaldos/recuperación y suites finales por SHA. Integrar solo con autorización expresa mediante merge commit, conservar rama y publicar Release y APK firmado con SHA-256. Verificar despliegue por SHA y resolver o documentar el disparador Render (#75).

## Historial de referencia

- `7b840e6`: limpieza y credenciales.
- `38e5141`: selector de fotografías.
- `e43f798`: parches compatibles y rc.2; APK 10106.
- `ab73c00`: corrección de encaje de fotografía; cinco workflows aprobados y compilación Android cancelada. Véase [informe anterior](informes/limpieza-seguridad-1.1.1.md).
