# Continuidad del desarrollo ZAV

## Estado anterior al lote de seguridad (12 de diciembre de 2026)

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

## Lote de seguridad rc.4 (12 de diciembre de 2026)

- Base comprobada: `bc28dc4a1a16c2138e46f8326d61c314f58a8aa8`; main permanece en `e2a9d19`. Sexto commit de la rama; quedan cuatro de diez. Candidata 1.1.1-rc.4, Android/iOS 10108. No publicada ni fusionada.
- Se resolvió el lockfile en Vercel Sandbox temporal, Node 24.24.0 y pnpm 12.4.2, con red acotada a GitHub y npm, sin credenciales de producción. `pnpm install --lockfile-only --ignore-scripts` y `git diff --check` aprobados. Blob del lockfile: `73ffecce7a4c2064d9638852fd7a8bdd83f11dfa`. Se verificó identidad del blob entre sandbox y GitHub antes de publicar.
- Next.js y eslint-config-next 16.4.5; Expo 57.0.34, Expo Constants 57.0.25 y Expo Router 57.0.32; overrides acotados a cross-spawn 7.0.6 → 7.1.1, ws 7.5.13 → 7.5.14 y 8.21.3 → 8.23.0, node-forge 1.4.3 → 1.4.4, terser 5.51.2 → 5.51.3. Sin cambios de contratos ni migraciones.
- Auditoría anterior [49063467428](https://github.com/RubenMealla/zav-sistema/actions/runs/49063467428): 23 avisos (1 crítico, 6 altos, 15 moderados, 1 bajo). Auditoría sobre lockfile resuelto: 8 (0 críticos, 1 alto, 7 moderados, 0 bajos). Persisten decode-uri-component 0.2.2, uuid 7.0.3, glob 13.0.6 y minimatch 10.2.6. No se fuerza una sustitución incompatible de CommonJS por ESM ni saltos mayores de herramientas Expo. Resolver o evaluar exposición real antes de integrar; no ocultar avisos. Se emitieron avisos de peer dependencies y dependencias obsoletas en la resolución; verificar en CI.
- Pruebas anteriores de rc.3: API, web, móvil, seguridad de archivos y recuperación aprobadas; no atribuirlas a rc.4. Nuevas ejecuciones por SHA necesarias. Render QA sigue en rama histórica; aislamiento Neon y APK físico pendientes. No se modificó producción.

## Preparación final de 1.1.1 (13 de diciembre de 2026)

- Base `3d9ff5372ea6dbf0885d816170227dbd26a56347`; séptimo commit de la rama, quedan tres de diez. Versión preparada 1.1.1, Android/iOS 10109, sin merge ni Release. Main sigue en `e2a9d19`.
- Lockfile producido en sandbox aislado con Node 24.24.0/pnpm 12.4.2 y blob `1bc18f3f27a6e640153f25464b6782abcd6f6388`. Expo Splash Screen 57.0.12 corrige los caminos de config-plugins/xcode/glob; override acotado de decode-uri-component 0.5.1 más parche CJS/ESM reproducible de query-string 7.1.3; minimatch 11.0.10 acotado a @expo/fingerprint 0.20.17, con verificación de API CommonJS y fingerprint real. `pnpm audit --prod --json`: 0 críticos, altos, moderados, bajos e informativos, 799 dependencias totales. Avisos de peer dependencies/deprecación del instalador permanecen y no equivalen a vulnerabilidades de esa auditoría.
- En sandbox aprobaron instalación congelada, TypeScript móvil, 23 pruebas Node, fingerprint Android y bundles QA/release con sus mapas verificados. Se incorporan regresiones permanentes; nueva CI debe validar SHA definitivo, APK y pruebas nativas. La auditoría anterior de GitHub [49065356232](https://github.com/RubenMealla/zav-sistema/actions/runs/49065356232) confirmó 8 avisos de rc.4. No confundir resultados por SHA.
- Neon QA nuevo: proyecto `steep-math-50265570`, rama `br-polished-scene-b6tqxy4w`, base `zav_qa`, PostgreSQL 18, endpoint directo exclusivo. Se comprobó esquema vacío; no se clonaron datos. No hay cambios en proyecto productivo. La transferencia de credencial al sandbox fue bloqueada; no se insistió ni se escribieron datos allí. El Blueprint QA y el arranque protegido permiten inicializar el esquema al desplegar Render con la conexión correcta, y crear dos cuentas sintéticas con secretos de plataforma. Plan de adopción debe revisarse y aprobarse explícitamente; sin tocar Render producción ni sus credenciales.
- Pendiente: plan de Render exclusivo del servicio `srv-dbj4ia8u01pc73ef4850`, guardar conexión directa de Neon QA mediante canal autorizado, aprobación del plan, comprobar salud/version/migraciones/roles, Vercel Preview, APK físico, respaldo verificable y autorización de merge. No ejecutar pruebas en producción. Mantener ramas y PR.

## Cierre autorizado — 13 de diciembre de 2026

- HEAD validado `5445299c654f4867452f6b7d27addce94adbcab2`, merge de prueba `9eb9f9bb930dad168179618726cae134ad07313a`. Los siete workflows aprobaron; Android [49066291214](https://github.com/RubenMealla/zav-sistema/actions/runs/49066291214) aprobó compilación, ventas y hora nativas. APK QA build 10109, SHA-256 `615d50aab240ef0425fef4977f8008602104f951e178877db5e1131646e3f932`. El propietario confirmó aceptación manual y autorizó explícitamente integración y publicación. Véase [aceptación](https://github.com/RubenMealla/zav-sistema/pull/77#issuecomment-7674102515).
- Vercel Preview READY en el SHA aprobado, Render QA LIVE `dep-dcf1tu56e07s73b9b18g`, Neon QA exclusivo, 11 migraciones, dos roles sintéticos y comprobaciones HTTP 200/401 aprobadas. No se copiaron datos a QA.
- Respaldo Git de main previo `e2a9d19b6accdcc23f026a1e8c9197bd4b587b3e`: rama `respaldo/main-1.1.0-20261213`. Se añade generación de bundle completo verificable del repositorio público en Actions antes de integrar.
- Neon Free: instantánea de production rechazada por ser rama no raíz; límite de 10 ramas. El propietario autorizó eliminar exclusivamente la rama histórica QA `qa-migracion-saldos-e3` (`br-patient-mud-b6enqfc6`), sin dependencias. Eliminación confirmada. Nueva copia aislada `respaldo-production-20261213-antes-1.1.1`, `br-divine-pond-b6ptsbmw`, padre production `br-dry-hat-b6mxo2xi`, LSN `0/AADEEE8`, ready. Comparación de solo lectura: 18 tablas con conteos y huellas idénticas; 182 columnas, 245 restricciones, tres vistas y sus saldos, secuencia y 11 migraciones coinciden. No se ejecutaron escrituras ni pruebas sintéticas en producción. La copia es una rama nativa de Neon legible y conciliada, no un pg_dump independiente; permanece dentro de la misma cuenta. Sin cambios de plan, credenciales, endpoint o rama productiva. No hay migraciones nuevas en el diff.
- Octavo commit: solo contador Android/iOS 10110, documentación y automatización de respaldo de Git y publicación específica 1.1.1. Sin cambio de dependencias, contratos ni lógica de negocio. La Release no se crea hasta compilar y verificar el APK release, contrastar su firma con 1.1.0 y comprobar versión/salud de API y web productivas. No se mueve una etiqueta existente. Pendiente validación de este nuevo SHA y merge commit autorizado; no afirmar despliegue o publicación antes de verificar.


## Mantenimiento de compilación Android reproducible (13 de diciembre de 2026)

- Rama autorizada `mantenimiento/compilacion-android-reproducible`, base `fe70f7e4216d0734979c40d1b17ff201ec083fdc`, producción 1.1.1/build 10110 intacta. Primer lote (1 de 10). No se distribuye un nuevo APK ni se cambia versión en este lote.
- En Windows: instalación filtrada del móvil correcta, Expo Prebuild generado, sincronización exitosa desde C:\z con JDK 17 y CMake 3.31.6; firma de ensayo creada por propietario. Falló la variante release de Worklets/Ninja para armeabi-v7a; mensaje Stat incompleto, no se confirma la causa exacta. Se acortan rutas del almacén virtual pnpm, se conserva configuración generada y se incorpora preparación verificable con perfiles QA/release, sin exponer firma ni cambiar APIs. No se reduce ABI.
- Guía `docs/desarrollo/android-windows.md`. Pruebas de lógica incorporadas; CI y validación Windows real pendientes. No atribuir éxito de sincronización previa a este SHA. Siguiente paso: preparar C:\z desde la rama, conservar configuración local anterior y probar APK firmado QA autónomo. Mantener producción, worktrees, respaldos y certificados.


### Lote 2: conservar el repositorio de trabajo original

- El propietario solicita mantener su carpeta habitual de VS Code. Se elimina la obligación de clonar en C:\z: el preparador acepta rutas locales sin espacios, advierte si son extensas y añade diagnóstico sin cambios. La reducción de rutas pnpm sigue siendo una hipótesis de solución, no un APK certificado.
- Si API/web tienen dependencias instaladas, se requiere renovación con respaldo, instalación completa congelada y verificación Argon2/Next; ante fallo se aparta la nueva instalación y se restauran las carpetas anteriores. No se modifican configuraciones API/web, datos, firmas ni producción. No borrar C:\z ni respaldos.
- Sobre bf7ce9f se aprobaron 4 pruebas de lógica, sintaxis, versiones y control de archivos (401) en clon Linux/Node 24.24.0. La instalación del sandbox no terminó antes de expirar; no se da por aprobada. Validar el nuevo SHA y ejecutar primero diagnóstico en Windows. Segundo commit de 10, sin cambio de versión.


### Lote 3: instalación Windows y Argon2

- Diagnóstico del propietario sobre 1256a61 aprobado en el repositorio original: Git limpio, Java 17, Ninja 1.12.1 y rutas largas habilitadas. La instalación completa volvió a fallar en el lanzador node-gyp-build (MODULE_NOT_FOUND), y el preparador restauró las carpetas anteriores. No se generó Android ni se tocó producción.
- Se aplica una excepción limitada al preparador Windows: instalación congelada sin ejecución automática de hooks, guardas sobre allowBuilds/manifiestos y versiones fijadas, prueba directa del binario precompilado y comprobación positiva/negativa Argon2id. Sin cambio de lockfile, política de seguridad ni CI Linux. No hay fallback silencioso si falla la comprobación; se conserva recuperación. Tercer commit de diez; pruebas unitarias y ensayo Windows pendientes para el nuevo SHA. El fallo Ninja release sigue sin resolver.

- Revisión del lote 3: el SHA `4349229` tuvo un error de sintaxis por duplicación durante la publicación del texto; no se indicó al propietario instalarlo. Cuarto commit corrige la inserción; sintaxis, 7 pruebas unitarias, versión y archivos privados aprobados sobre el contenido corregido en sandbox Node 24. Windows y compilación nativa pendientes.

### Lote 4: contraste con manifiestos publicados

- Windows, SHA e52187c: 7/7 pruebas y 1127 paquetes instalados correctamente con lockfile congelado; la guarda rechazó `./build-test.js`, ruta real del manifiesto node-gyp-build 4.8.4. Se restauraron las dependencias anteriores. Se admite exclusivamente la ruta equivalente con o sin `./`; se conserva rechazo de otras rutas/versiones. Antes de publicar se verificó sintaxis, 7 pruebas, versión, seguridad de archivos, manifiestos npm reales y hash/verificación Argon2id en Linux aislado. Quinto commit de diez; validación Windows, APK y Ninja pendientes. Sin cambio de versión, firmas ni producción.


### Lote 5: variantes gráficas Android (solicitud del propietario)

- Validación Windows del SHA 3756ca6: siete pruebas, instalación congelada de 1127 paquetes (44.7 s), hash/verificación Argon2id, Prebuild QA y apertura de Android Studio desde el repositorio original correctos. La captura muestra módulos nativos; no acredita APK ni prueba de Ninja.
- Se incorpora modo local `variantes`, con namespace base y qaRelease/productionRelease, canal por tarea RNGP, manifiesto parametrizado y asset Expo por variante. Se deshabilitan variantes debug, firma debug implícita y compilación productiva fuera de main estable limpio. Se preserva el workflow oficial, firmas y versión 1.1.1/build 10110. Reutilización explícita de dependencias evita repetir instalación si lockfile no cambió.
- Contraste con paquetes publicados RNGP 0.86.3, Expo Constants 57.0.25 y plantilla Expo 57.0.34. Falta sincronización real y verificación del APK firmado por variante. Sexto commit de diez; no se publica release. Advertencia npm anterior Argon2 0.45.1 pendiente de evaluación aparte de este cambio.

### Lote 6: aislamiento del grafo QA y diagnóstico Prefab

- Windows 229f44b: Android Studio reconoce qaRelease y productionRelease; `:app:assembleQaRelease` ejecutó inesperadamente verificarProduccionZav por la dependencia a preProductionReleaseBuild. Se corrige hacia tareas de empaquetado productivo, conservando el control de canal/branch en el lanzador. No se desactiva la protección.
- El registro confirma compilación Worklets para cuatro ABI y fallo de enlace Expo Modules Core y Reanimated x86 (símbolos worklets indefinidos, la línea de enlace de Expo no contiene libworklets.so). Se incorpora inspección/recuperación dirigida de modelos Prefab de solo cabeceras, condicionada a la existencia del binario release de la misma ABI. Hipótesis de caché obsoleta, pendiente de comprobar con el diagnóstico local; no se cambian dependencias, ABI ni políticas de seguridad. Conservar evidencia de 27m9s. Séptimo commit de diez; Windows y APK pendientes.


### Ensayo de defensa — navegación y avisos

- Confirmado por el propietario: APK QA manual bcbc23e funciona en emulador; heap local 3072m, metaspace 768m, 2 workers, parallel false. Pendiente automatizar el ajuste. Rama abierta con excepción al límite de commits durante ensayos.
- Volver desde el sitio público reutiliza la sesión válida; enlace explícito en panel. Avisos con identidad por operación, no por renderizado, y limpieza de parámetros. Swagger muestra origen efectivo. Sin cambios de esquema ni de producción. Sesión deslizante, catálogo y administración se verifican en lotes separados.

### Administración de personas durante ensayo

- Se incorporan usuarios (creación, consulta, edición de nombre/identificador, contraseña Argon2id y estado), con proyección sin hash, rol histórico inmutable y protección transaccional del administrador activo. Consulta de clientes por ambos roles; escritura exclusiva de vendedor. Panel paginado y contraseña con visibilidad y confirmación. Sin alterar tablas. Revocación inmediata de JWT tras cambio de contraseña y renovación por actividad se tratan en el lote de autenticación; no se afirma resuelto todavía.

### Catálogo y formularios de ensayo

- Orden actual por familia/producto y siguiente sugerido, consulta de SKU (incluye inactivos) y nueva comprobación antes del guardado; UNIQUE sigue siendo autoridad. Selectores de presentación y empaque conservan valores históricos; peso separado; precio numérico y positivo para nuevas confirmaciones, cero provisional/histórico compatible con Anexo H. Validaciones de campo compartidas muestran motivo y conservan el modelo de datos. Pendiente comprobación funcional en navegador.

### Política de autenticación

- JWT HS256 de 15 minutos renovable únicamente con token vigente mediante POST auth/renovar, con inicio firmado y límite absoluto de 8 horas. Sin tabla nueva. Huella HMAC de la credencial invalida tokens anteriores al cambiar la contraseña; no se adjunta hash a la solicitud. Tokens emitidos antes de este cambio exigirán un nuevo login al desplegar. Renovación de web y móvil en lotes siguientes; no se habilita producción hasta validación integral.

- Web: renovación desde eventos confiables de interacción (puntero, teclado, desplazamiento), limitada a una cada 30 segundos; las actualizaciones automáticas no renuevan. Cookie HttpOnly por sesión y puntero independiente previenen resurrección por respuesta tardía tras cerrar sesión. Landing reutiliza sesión válida. Pruebas visuales y expiración extremo a extremo pendientes. La duración efectiva es 15 minutos desde la última renovación, con diferencia de hasta 30 segundos por limitación de frecuencia.

- Android: renovación por interacción táctil en primer plano y límite de frecuencia, guardado SecureStore serializado para impedir restauración tras logout. No renueva por sondeos periódicos ni en segundo plano. Se mantiene compatibilidad con la API antigua (404 de renovación no borra la sesión). Pendiente prueba de APK en dispositivo y publicación estable autorizada.

### Candidata de ensayo 1.2.0-rc.1 / build 10111

- Se alinea versión de cuatro manifiestos, Expo y ambos OpenAPI; no es una publicación estable. Se adaptan pruebas Playwright a controles select y numéricos y se agregan casos de sesión/usuarios para PostgreSQL aislado de CI. Resultados dirigidos: 10 API y 1 móvil aprobadas, TypeScript de las tres aplicaciones aprobado. Validación integral de CI y APK oficial pendiente. El propietario autorizó superar diez commits solo en esta rama; no hay autorización expresa de merge ni release estable. Producción conserva 1.1.1/10110.


## Correcciones de prueba manual — 14 de diciembre de 2026

- Rama única `mantenimiento/compilacion-android-reproducible`, PR #79 en borrador; base main `fe70f7e4216d0734979c40d1b17ff201ec083fdc`, HEAD previo `184293922f504f44d79e7dade8c0ef4686d27f61`. El propietario autoriza expresamente superar el límite de commits en esta rama. Lote 15; no se crean ramas ni se modifica main.
- Consultas vacías compatibles y filtros opcionales de personas; orden consecutivo de familias y productos por familia bajo bloqueo de jerarquía con auditoría de desplazamientos; detalles y estado del catálogo; búsqueda de presentaciones sin join en la paginación ORM, miniaturas y familia; sugerencia de lote sin prefijo duplicado, comprobación de disponibilidad, acción de condición con lote preseleccionado. Se conservan etiquetas históricas y las reglas de inventario.
- Neon QA y producción: 12 presentaciones LEGADO confirmadas por entorno en transacciones independientes con bloqueos y 12 registros de auditoría por entorno. Verificación posterior 13/13 confirmadas, precios positivos, actor/fecha completos, precios y códigos preservados. Sin migraciones ni despliegue productivo.
- Pruebas nuevas de consulta, orden y códigos; actualizar regresiones de lote. Consultar CI del nuevo SHA, sin atribuir resultados del HEAD anterior. Validación manual y CI completas pendientes antes de cualquier integración.


## Selector de lotes y gestión de usuarios — 14/12/2026

- Rama única `mantenimiento/compilacion-android-reproducible` (PR #79), base main `fe70f7e4216d0734979c40d1b17ff201ec083fdc`, HEAD previo `5010394df9792cc59b71390e8f77f7781e2f3862`, 15 commits. Excepción de límite ratificada por el propietario. Nuevo lote 16, sin otras ramas ni integración.
- Selector compartido de lotes con ficha comercial, imagen, estado y filtro remoto por condición, fecha de vencimiento y existencias físicas; búsqueda sin join externo que interfiera con paginación TypeORM. Aplicado a gestión de condición, ambos historiales y traslado; selección directa conserva lote fijo.
- Referencia automática de traslado basada en operacionClave, opcional y editable. Rechazo transaccional de referencias nuevas repetidas entre traslados, después de reenvío idempotente. Referencias históricas repetidas comprobadas en QA/producción; no se modifican. Motivo sigue manual y contrato compatible. No migraciones.
- Usuarios: detalles y confirmación de activar/desactivar mediante PATCH autorizado, sin exponer contraseñas y preservando reglas de auto-desactivación y último administrador.
- CI del HEAD anterior: API, móvil, APK, seguridad y auditoría aprobados; web Playwright 43 aprobadas y 3 fallidas (formulario catálogo, URL de sesión y altura modal móvil). No atribuir esos resultados al nuevo SHA; validar CI y pruebas manuales antes de integrar.


## Rediseño de selectores y visibilidad FEFO — 14/12/2026

- Rama única `mantenimiento/compilacion-android-reproducible`; PR #79 en borrador, base main `fe70f7e4216d0734979c40d1b17ff201ec083fdc`, HEAD previo `f204af37501b448bcd2b5c6592ff26502999198b`. Lote 17, autorización expresa del propietario para continuar esta misma rama; sin otras ramas ni integración.
- Selectores visuales únicos en alta de lote, gestión de condición y traslados; se retira el select nativo duplicado. Familias y productos comerciales con selector de imagen en editor de catálogo. Filtros remotos, paginación, tarjetas adaptativas; historial de condición compacto y de movimientos a ancho completo. La selección se conserva al filtrar y puede quitarse. 
- Referencia de traslado opcional y vacía inicialmente; generación explícita de serie corta TR-001 y siguientes. No reserva la propuesta; se conserva la comprobación transaccional de duplicados, la idempotencia y las referencias históricas. Vista de saldo y proyección origen/destino.
- Venta directa y preparación de carga: filtro de familia, producto y disponibilidad; por defecto stock libre. Desglose de existencia física, liberada vigente, retenida vigente, bloqueada vigente y vencida; compromisos por presentación, no por lote. FEFO visible mediante fecha y lotes elegibles; la asignación transaccional FEFO existente se conserva.
- Diagnóstico de solo lectura Neon QA: Chorizo Parrillero ZAV-CHO-002, lote nuevo con 50 unidades en producción y 50 en despacho; 2 unidades de un pedido REGISTRADO del 29/10/2026; 48 libres. Otras 8 unidades físicas en despacho pertenecen a lote retenido vencido; no son elegibles. Sin modificación de datos ni configuración.
- CI del SHA anterior: API, móvil, seguridad y auditoría aprobados; Web 45/48 Playwright (nombre de formulario, aserción de avisos y altura en móvil). APK en ejecución al consultar. Se añadieron regresiones de referencia, desglose y FEFO y se actualizaron pruebas a los controles únicos; pendiente validar el nuevo SHA completo. No despliegues ni migraciones.


## Corrección de historiales responsivos — 14/12/2026

- Rama única `mantenimiento/compilacion-android-reproducible`, PR #79 en borrador. Base main `fe70f7e4216d0734979c40d1b17ff201ec083fdc`, HEAD previo `52ebde8af7d6d048aac0898b70df60cf0367d5e5`. Lote 18: propietario ratificó continuidad sin límite de commits. No se crean ramas ni se integra main.
- Condiciones: sustituir únicamente el select de consulta por desplegable con miniatura, producto, lote y condición; conservar línea de tiempo, filtros y paginación. Movimientos: tabla compacta de selección con imagen, vencimiento, condición y consulta por fila, filtros existentes, orden FEFO y desplazamiento contenido. Altura intrínseca de fichas para evitar solapamiento en lotes y modales. Reutilizar miniatura compartida.
- Regresiones Playwright: selección de ambos historiales, imágenes/estados, dimensiones a 1366 y 390 px; corregir nombre accesible del campo precio para la prueba pendiente. No se cambian reglas de inventario, API, móvil, datos ni dependencias.
- CI previo: 47/48 Playwright; API, móvil, APK, seguridad y auditoría aprobadas. Revisión móvil previa confirma contrato compartido de disponibilidad, registro, compromisos y retiro FEFO; falta ensayo físico Android contra QA. Validar CI por nuevo SHA y revisión visual antes de integrar. No despliegue productivo.


## Cierre autorizado 1.2.0 — 14/12/2026

- Propietario confirma web y API locales funcionando contra Neon QA y autoriza merge a main, despliegue productivo y APK release por Actions; conservar rama de desarrollo y todas las evidencias. Candidata verificada `64bb89118558f7139b824c25b10fde03499a7ff9`. API, web, móvil, seguridad y auditoría aprobadas; APK QA run 49356020218 aún en ejecución al revisar.
- Preparación estable 1.2.0/build 10112, cuatro manifiestos, Expo, ambos OpenAPI, README, changelog, acta. Automatización de respaldo Git y publicación desde workflow_run de APK main exitoso, firma comparada con v1.1.1, SHA-256, salud y versión pública. No compilar release desde rama de desarrollo. Main anterior `fe70f7e4216d0734979c40d1b17ff201ec083fdc` preservado en `respaldo/main-1.1.1-20261214`.
- Vercel producción READY dpl_3ZNURrb6g9sCmYkNUfhPdFzaN9vJ, Render producción live dep-dcfbj8qvcj2c73cmkfog, ambos main anterior. Neon production br-dry-hat-b6mxo2xi/neondb y QA separado. No hay migraciones nuevas; no cambiar secretos ni conexión.
- Bloqueo de respaldo vigente: Neon rechazó snapshot de rama no raíz (400) y creación de copia (422, límite 10). Copia del 13/12 br-divine-pond-b6ptsbmw legible, pero 6 de 18 tablas difieren de producción actual (auditoría, familia, imagen, lote, historial de condición, producto). No sustituye una copia vigente. No eliminar ramas ni modificar plan sin permiso. Mantener main y producción intactos hasta disponer de respaldo vigente verificado y CI del nuevo SHA aprobada. Acta en docs/operacion/acta-publicacion-1.2.0.md.


### Respaldo vigente y autorización de integración — 14/12/2026

- Resuelto el bloqueo de Neon sin borrar ramas: pg_dump 18.7 de production/neondb en modo solo lectura, 3.798.251 bytes, SHA-256 `879337216197426dce10164c51b25be3708f4b351c64782feb5135626cacbe2c`. Restauración aislada exitosa, 18/18 tablas conciliadas por conteos y huellas, 11 migraciones. Snapshot privado Vercel, sin puertos, red denegada y retención de siete días. El archivo no se publica en GitHub; conservar copia privada de largo plazo. No hay migraciones nuevas ni cambios en Neon.
- Bundle Git aprobado run 49359972986, artefacto 16793502346. Candidata `64bb891`: APK QA 49356020218 con compilación, hora y ventas aprobadas individualmente (estado agregado cancelado); artefactos preservados. SHA estable `f63c34b`: API, web, móvil, auditoría y seguridad aprobadas, nuevo APK QA 49359973100 en compilación. Último ajuste exclusivamente documental. La compilación de producción se realiza por Actions desde main y no reutiliza un APK QA.
- Autorización de merge y publicación vigente; comprobar PR #79 y preservar rama. Verificación de despliegues productivos y APK Release pendientes hasta observar resultados reales.
