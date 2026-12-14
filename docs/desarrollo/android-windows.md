# Compilación Android reproducible en Windows

Estado: candidato en validación. No sustituye el APK oficial ni acredita una compilación Windows completa.

## Requisitos

- Git, Node.js 24, pnpm 12.4.2, JDK 17 y Android Studio. No actualizar Gradle desde avisos del IDE.
- SDK Manager: Platform-Tools, CMake 3.31.6 (Ninja >= 1.12), plataforma y NDK solicitados por Gradle. Emulador opcional.
- Windows: LongPathsEnabled=1 y reinicio. Se admite la carpeta original del repositorio (ruta local sin espacios). Se advierte sobre rutas largas; C:\z es solo una alternativa diagnóstica, no una obligación. El preparador no modifica el Registro ni instala software global.
- Cerrar Android Studio antes de preparar. No copiar node_modules de otro clon. El almacén virtual pnpm se acorta a 40 caracteres; para una instalación previa, usar --renovar-dependencias una vez.

## QA para Android Studio

Antes de modificar archivos, desde la raíz del repositorio:

    node scripts/preparar-android.mjs qa --diagnostico

El diagnóstico es de solo lectura. Informa ruta, rama, SHA, SDK, Worklets e instalación prevista. Detener servidores API/web/Metro y cerrar Android Studio antes de renovar dependencias.

Desde la raíz de un clon limpio:

    node scripts/preparar-android.mjs qa --abrir

En un clon donde ya existe Android generado y dependencias del esquema anterior:

    node scripts/preparar-android.mjs qa --regenerar --renovar-dependencias --abrir

En un clon dedicado al móvil se usa instalación filtrada congelada. Si existen dependencias de API/web, se exige renovación con respaldo y se reinstala el workspace completo sin cambiar el lockfile. En Windows, la instalación completa usa temporalmente `--ignore-scripts` para evitar el fallo del lanzador de Argon2 (pnpm 12.4.2). Se verifica previamente que Argon2 sea el único build autorizado y que no existan hooks de instalación propios. Después se comprueba directamente el binario precompilado mediante el `build-test.js` de node-gyp-build 4.8.4 y se exige hash Argon2id, verificación correcta y rechazo de una contraseña distinta; también se comprueba Next. Si el binario no es compatible o cambia la política o versión fijada, se detiene; no se sustituye Argon2 ni se desactiva globalmente el control de scripts. La instalación normal y CI Linux mantienen sus procedimientos. Si falla, se aparta la instalación fallida y se devuelven las carpetas originales. Expo CLI se ejecuta mediante Node desde apps/mobile. No se modifica .env de API/web ni bases de datos. Se conserva el Android anterior y, cuando corresponde, dependencias y .env.local en backups/ (ignorado por Git). No copiar esos respaldos al repositorio. El preparador restaura solamente los cambios conocidos de los scripts de Expo; si hay otros cambios, se detiene. Conserva los cuatro ABI por defecto, para verificar la solución de rutas antes de limitar arquitecturas.

El proceso del IDE recibe CMAKE_VERSION, el destino API y canal explícitos; no abrir otra instancia anterior. En el asistente Build → Generate Signed App Bundle or APK → APK → elegir keystore de pruebas → release → Create. No usar una clave de producción para ensayos. Verificar el paquete bo.zav.gestion.vendedor.qa, versión, firma, instalación y conexión QA antes de escribir datos. Si ya existe un APK QA firmado por otra clave, usar un AVD aparte; no desinstalar la aplicación ni borrar operaciones pendientes. El certificado local no actualiza el APK QA distribuido por CI.

## Release

El preparador reconoce release solo desde main estable y limpio, después de integrar este mantenimiento con autorización. No firma ni publica: el procedimiento oficial conserva sus secretos de firma, controles de SHA y aprobación. Si se realiza una compilación gráfica productiva autorizada, usar exclusivamente el certificado oficial, comprobar identidad/firma contra la versión anterior y nunca instalar una variante firmada con clave de pruebas sobre producción. Un build local no equivale a una publicación. Nunca compartir contraseñas ni claves en Git.

## Actualizaciones

Un solo repositorio para VS Code (raíz) y Android Studio (apps/mobile/android). Cerrar Android Studio antes de cambiar de rama o regenerar. Actualizar con git pull --ff-only en la rama autorizada y preparar nuevamente si cambió el código nativo/configuración o dependencias. Los perfiles se generan uno por vez; no mezclar los APK. El código React Native es compartido, QA y release tienen paquetes y API distintos.

## Validación y limitaciones

Ejecutar node --test scripts/preparar-android.test.mjs y node scripts/verificar-version.mjs --estable. Validar desde Windows real: clon limpio, sincronización, APK firmado QA autónomo, verificación de los ABI y prueba en emulador y celular. Las pruebas de lógica no reemplazan Gradle ni pruebas físicas. Si Ninja falla, conservar el mensaje completo Stat(...) y la ruta efectiva de CMakeCache.txt. No borrar cachés globales, deshabilitar la arquitectura nueva ni degradar dependencias como solución general.

Referencias: https://docs.swmansion.com/react-native-reanimated/docs/guides/building-on-windows/ ; https://docs.gradle.org/9.3.1/userguide/gradle_daemon.html ; https://pnpm.io/settings

## Selección gráfica de variantes (candidato)

Después de una preparación exitosa y sin cambios de lockfile, cerrar Android Studio y ejecutar desde la raíz:

    node scripts/preparar-android.mjs variantes --regenerar --reutilizar-dependencias --abrir

La opción de reutilizar omite la instalación; solo usar cuando las dependencias existentes corresponden al lockfile actual. El preparador conserva el Android anterior, genera el proyecto con namespace base y aplica dos product flavors. El modo `variantes` es local y no modifica el workflow oficial ni la generación Expo por canal. Los dos APK son autónomos; no se ofrecen variantes debug.

En Android Studio: View → Tool Windows → Build Variants → app → qaRelease. Build → Generate Signed App Bundle or APK → APK → clave QA existente → qaRelease. `productionRelease` aparece en la selección pero se bloquea al compilar fuera de main estable y limpio; la firma oficial y publicación requieren autorización separada. No usar firma debug ni la QA para actualizar producción. El modo variantes usa un proceso Node por tarea para imponer canal, URL y exclusiones Metro, y un asset app.config por variante. Validar que el APK QA contenga package .qa, etiqueta QA, URL QA, HTTP permitido y config Expo de QA; para producción verificar ID canónico, etiqueta sin QA, URL productiva y ausencia de consola QA/HTTP, solo en una etapa autorizada. No instalar un APK sobre datos existentes con otra firma.

Pendiente de ensayo real de Gradle/Android Studio y comprobación de los APK. Si la sincronización de variantes falla, conservar evidencia y usar el preparador QA por canal anterior con --regenerar --reutilizar-dependencias. No reinstalar dependencias para alternar canales.

## Recuperación dirigida de Prefab después de una compilación fallida

Si Expo Modules Core y Reanimated muestran símbolos `worklets::` indefinidos y Worklets ya produjo la biblioteca, cerrar Android Studio y ejecutar `node scripts/revisar-prefab-android.mjs` para inspeccionar las configuraciones CMake por ABI. La opción `--reparar` respalda únicamente la carpeta `.cxx` de consumidores que tengan un modelo release de solo cabeceras y un binario Worklets release no vacío de la misma ABI. No borra el almacén pnpm, librerías, SDK, claves ni cachés globales. Gradle debe regenerar esos modelos. Si no se identifica un modelo obsoleto, conservar la salida y diagnosticar, no reinstalar dependencias. Validar primero con `:app:assembleQaRelease --dry-run` y tareas CMake x86 dirigidas; después abrir el Android existente y generar exclusivamente qaRelease con la clave QA. La guarda de producción ya no depende de `preProductionReleaseBuild` (AGP puede incluirla al preparar QA), sino de las tareas de empaquetado productivo y del lanzador JS/config.
