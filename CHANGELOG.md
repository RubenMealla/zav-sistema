# Cambios de ZAV

## 1.2.0 — publicación autorizada 2026-12-14

- Administración de usuarios y clientes; sesión renovable por actividad, expiración por inactividad y duración máxima, invalidación tras cambio de contraseña. Las sesiones antiguas requieren nuevo acceso.
- Catálogo y códigos asistidos; selectores con imágenes, filtros y estado de lote; historiales de condiciones y movimientos adaptables; referencia de traslado opcional y validación de disponibilidad, compromisos y FEFO.
- Navegación pública/administrativa, avisos de operación y mejoras de lectura y accesibilidad. Compilación Android reproducible y canales QA/producción separados.
- Versión coordinada web, API y móvil 1.2.0; contrato `/api/v1` y compilación Android/iOS 10112. Sin migraciones nuevas ni cambios de configuración productiva.

El propietario aprobó las pruebas manuales de web y backend de la candidata 1.2.0-rc.1/10111. La validación del nuevo SHA, respaldo vigente y publicación efectiva se acreditan en el acta y en GitHub Actions/Release, no por este registro de autorización.

## 1.1.1 — publicación autorizada 2026-12-13

- Selección de fotografías con vista previa, estado de carga, deshacer y recuperación ante errores en familias y productos.
- Retiro de formularios, funciones y dependencias sin uso; se conservan los módulos operativos y el historial.
- Configuración local separada de producción, plantillas por aplicación y controles automáticos para impedir archivos privados en Git.
- Credenciales sintéticas de CI generadas por ejecución y revisión del historial con valores redactados.
- Actualización compatible de Next.js, NestJS y dependencias transitivas de seguridad. Los avisos pendientes de Expo se registran en el issue #72.

- Protección de migraciones de desarrollo contra destinos remotos no confirmados y parámetros de conexión que puedan cambiar el destino.
- Validación compartida del origen de API para Android QA y CI; el APK release solo se compila desde `main` con versión estable.

- Parches adicionales: Next.js y ESLint 16.4.5, Expo 57.0.34, Expo Router 57.0.32, Expo Constants 57.0.25 y overrides acotados de cross-spawn, ws, node-forge y terser. Auditoría del lockfile resuelto: 23 → 8 avisos (0 críticos, 1 alto, 7 moderados); se conservan los avisos de Expo pendientes en #72.

- Cierre de avisos transitivos de Expo: Expo Splash Screen 57.0.12, decode-uri-component 0.5.1 con adaptación CJS/ESM de query-string y minimatch 11.0.10 acotado a fingerprint. Auditoría del lockfile resuelto: 0 avisos. Se añaden regresiones y Blueprint exclusivo de QA con base nueva y cuentas sintéticas.

La versión 1.1.1 con build QA 10109 superó las siete ejecuciones de CI y las pruebas manuales del propietario. La compilación oficial utiliza el contador 10110, sin cambios funcionales adicionales. No incorpora migraciones nuevas. Las candidatas rc.2/10106, rc.3/10107 y rc.4/10108 y sus evidencias se conservan. La integración y la disponibilidad del APK firmado se acreditan en la Release v1.1.1.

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
