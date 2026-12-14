# Entornos y archivos privados

Cada aplicación tiene su propia configuración. Un archivo global con todos los secretos dificultaría separar el servidor de los clientes públicos.

| Aplicación | Archivo local activo | Contenido |
|---|---|---|
| API | `apps/api/.env` | PostgreSQL local, JWT privado, puerto y CORS |
| Web | `apps/web/.env.local` | URL de la API para el servidor Next.js |
| Móvil | `apps/mobile/.env`, si se necesita | URLs públicas de API y mapas |

Los tres `.env.example` son plantillas versionadas, no entornos adicionales. No contienen secretos reales. Las variables `EXPO_PUBLIC_*` se incorporan al APK: nunca guardar contraseñas, tokens privados ni conexiones PostgreSQL en ellas. La web utiliza `API_BASE_URL` del lado del servidor.

## Configuración y respaldo

Las configuraciones auxiliares de QA, ensayo y respaldo se archivaron fuera del repositorio, con copias verificadas. No forman parte del arranque habitual ni están versionadas. Los archivos locales de herramientas también permanecen fuera del árbol de trabajo.

La configuración diaria debe apuntar a una base local de desarrollo, separada de `zav_test`. Crear esa base y aplicar las migraciones antes del primer arranque. Comprobar siempre el destino efectivo de `DATABASE_URL`: las variables del proceso tienen prioridad sobre los archivos.

Render y Vercel reciben sus valores mediante la configuración del servicio. En GitHub Actions las contraseñas de usuarios sintéticos y el JWT se generan por ejecución y se enmascaran. La contraseña del contenedor PostgreSQL de CI es desechable y no guarda relación con Neon.

## Controles del repositorio

- `pnpm security:files` rechaza `.env` reales, claves privadas, respaldos y directorios generados incluidos en Git.
- El workflow **07 · Seguridad — Archivos y credenciales** ejecuta Gitleaks sobre el historial alcanzable y redacta los valores del informe.
- `.gitleaksignore` contiene siete huellas históricas revisadas: JWT sintéticos de pruebas locales y un nombre de migración interpretado como clave. No excluye archivos completos ni permite nuevas credenciales con el mismo patrón.
- `knip.json` identifica scripts operativos y sustituciones de Metro. Los módulos nativos `@expo/ui`, `expo-glass-effect`, `expo-symbols` y fuentes se conservan para Expo Router y el enlace nativo. `expo-updates` es una referencia inferida por el analizador, no una dependencia utilizada por la aplicación.

Un escaneo sin hallazgos no demuestra ausencia absoluta de secretos. Si se confirma una filtración, revocar o rotar la credencial afectada y revisar accesos; borrar un archivo del último commit no elimina su historial. Nunca copiar credenciales a informes, Issues o capturas.

## Cierre de mantenimiento y QA remoto

Las migraciones manuales de desarrollo y el arranque automático con `ZAV_ENTORNO=development` aceptan conexiones locales de loopback. Para una conexión remota, configurar `ZAV_DATABASE_HOST_DESARROLLO` con el hostname exacto de la rama QA previamente comprobada en Neon (incluido el sufijo pooler si se utiliza). No es una credencial. La comprobación no demuestra por sí misma la identidad de una rama: contrastar el endpoint en Neon y Render antes de configurar o ejecutar. No usar un host productivo. No pasar parámetros que sustituyan el destino en la URL.

El APK QA permite HTTPS remoto y HTTP únicamente sobre IP privada con puerto; su validador se utiliza también antes de compilar en CI. El canal release requiere `main`, versión estable y origen productivo canónico. Las pruebas Android automatizadas mantienen su PostgreSQL desechable. Los APK y sus evidencias siguen separados por canal y compilación.

### QA remoto dedicado

El proyecto Neon `zav-sistema-qa` es independiente de producción, con PostgreSQL 18, rama `qa` y base vacía `zav_qa`. No contiene copias de datos comerciales. El Blueprint `deploy/render-qa.yaml` está destinado únicamente a adoptar el servicio existente `zav-api-catalogo-qa` en Render (plan free, auto-sync desactivado). No incluye recursos productivos. Antes de aprobar el plan, verificar el servicio exacto y guardar `DATABASE_URL` directa de esa base mediante los secretos de Render, nunca en Git. El arranque rechaza cualquier otro hostname, base o rol, utiliza un JWT QA separado y aplica exclusivamente las migraciones existentes. Render genera contraseñas independientes para `admin@zav.test` y `vendedor@zav.test`; las cuentas se crean una sola vez sin resetear datos ni cambiar contraseñas existentes. El propietario puede consultar las variables QA en el panel privado del servicio. No publicar los valores.


Para preparar Android Studio desde Windows con los perfiles separados y conservar los archivos generados anteriores, consultar [Compilación Android reproducible](android-windows.md). El preparador no distribuye APK ni configura credenciales de firma.
