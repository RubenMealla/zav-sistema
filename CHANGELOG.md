# Cambios de ZAV

## 1.1.1 — preparación de publicación

- Selección de fotografías con vista previa, estado de carga, deshacer y recuperación ante errores en familias y productos.
- Retiro de formularios, funciones y dependencias sin uso; se conservan los módulos operativos y el historial.
- Configuración local separada de producción, plantillas por aplicación y controles automáticos para impedir archivos privados en Git.
- Credenciales sintéticas de CI generadas por ejecución y revisión del historial con valores redactados.
- Actualización compatible de Next.js, NestJS y dependencias transitivas de seguridad. Los avisos pendientes de Expo se registran en el issue #72.

- Protección de migraciones de desarrollo contra destinos remotos no confirmados y parámetros de conexión que puedan cambiar el destino.
- Validación compartida del origen de API para Android QA y CI; el APK release solo se compila desde `main` con versión estable.

- Parches adicionales: Next.js y ESLint 16.4.5, Expo 57.0.34, Expo Router 57.0.32, Expo Constants 57.0.25 y overrides acotados de cross-spawn, ws, node-forge y terser. Auditoría del lockfile resuelto: 23 → 8 avisos (0 críticos, 1 alto, 7 moderados); se conservan los avisos de Expo pendientes en #72.

- Cierre de avisos transitivos de Expo: Expo Splash Screen 57.0.12, decode-uri-component 0.5.1 con adaptación CJS/ESM de query-string y minimatch 11.0.10 acotado a fingerprint. Auditoría del lockfile resuelto: 0 avisos. Se añaden regresiones y Blueprint exclusivo de QA con base nueva y cuentas sintéticas.

La versión preparada es `1.1.1`, build `10109`, pendiente de QA, aprobación e integración. La candidata `1.1.1-rc.4`, build `10108`, se conserva como evidencia. La rc.3/10107 queda como antecedente. La candidata anterior `1.1.1-rc.2`/`10106` y sus evidencias se conservan. No sustituye la versión estable hasta la revisión y aprobación del propietario.

## 1.1.0 — 2026-11-04

### Funcionalidades

- Catálogo de familias, productos comerciales y presentaciones con imágenes, precios, validación comercial y publicación dinámica.
- Venta directa administrativa y móvil, Consumidor final, FEFO, GPS puntual, trazabilidad e idempotencia.
- Cargas, recepción, custodia por vendedor y devolución de sobrantes hacia inspección.
- Códigos SKU y lote asistidos; búsquedas por nombre/código y actualización de consultas entre web y móvil.

### Correcciones y compatibilidad

- Vistas separadas, detalles en ventanas, avisos flotantes y formularios que conservan los datos al fallar.
- Nombres comerciales actuales sin reescribir copias históricas; protección de pedidos comprometidos y stock ajeno.
- Se conserva el circuito Clientes → Pedidos → Retiro → Distribución → Entrega, los IDs históricos y `movimiento` como fuente de inventario.
- Cuatro migraciones incrementales, sin borrado de datos. No se incorporan facturación ni cobros.

La versión fue revisada como `1.1.0-rc.1` y `1.1.0-rc.2`; sus informes y ejecuciones se conservan. El acta de publicación registra los despliegues y respaldos efectivos.

## 1.0.0 — versión anterior

Sistema original de catálogo por SKU, inventario, lotes, clientes, pedidos y distribución. Se mantienen las etiquetas históricas, las ramas, los commits, los issues y las ejecuciones de Actions.
