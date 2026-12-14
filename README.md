# Sistema ZAV

Sistema web y móvil para la gestión de productos terminados, pedidos y distribución de Fiambres y Embutidos ZAV. Trabajo Final del Diplomado en Desarrollo Web y Aplicaciones Móviles de la Universidad Autónoma Juan Misael Saracho (UAJMS), Tarija, Bolivia, gestión 2026.

## Estado de esta revisión

Esta revisión prepara **1.2.0** (Android/iOS build **10112**), cuya integración y publicación han sido autorizadas por el propietario. La disponibilidad efectiva se acredita en [GitHub Releases](https://github.com/RubenMealla/zav-sistema/releases). Incluye administración de usuarios, renovación de sesión por actividad, mejoras de catálogo, disponibilidad, selectores de inventario y compilación Android reproducible. La API conserva `/api/v1`; no hay migraciones nuevas. El estado de la entrega se documenta en [el acta de publicación](docs/operacion/acta-publicacion-1.2.0.md).

La configuración de cada aplicación se explica en [Entornos y archivos privados](docs/desarrollo/entornos.md). Solo se publican plantillas `.env.example`; los archivos reales permanecen ignorados. Ejecutar `pnpm security:files`, `pnpm version:check` y las comprobaciones indicadas más adelante.

## Alcance y roles

La solución se organiza como un monorepo con una API REST central y dos clientes diferenciados por rol:

- **Administrador — aplicación web:** autenticación, catálogo relacional, fotografías y publicación; lotes, condición comercial, inventario, pedidos, Venta y Despacho; ventas directas, cargas, custodia y devoluciones.
- **Vendedor — aplicación móvil:** clientes, pedidos, retiro, organización de reparto y entrega con GPS puntual; mercancía libre propia, ventas directas y devolución de sobrantes.
- **Acceso público:** landing y catálogo dinámico publicado, sin acceso al inventario ni a datos personales.

No se incluyen materias primas, recetas, proveedores, compras, costos de producción, facturación fiscal, seguimiento GPS continuo ni optimización automática de rutas.

## Arquitectura

```text
Next.js / React (Administrador)
             |
             | HTTPS / JSON
             v
      NestJS REST API
             |
             | PostgreSQL
             v
      Neon PostgreSQL (rama de datos `production`)

React Native / Expo (Vendedor)
             |
             +---- HTTPS / JSON ----> misma API
```

La API concentra autenticación, autorización y reglas de negocio. Los permisos no dependen de ocultar botones en los clientes.

La aplicación móvil utiliza MapLibre React Native con OpenFreeMap y `expo-location`. La búsqueda y geocodificación de direcciones se realizan a través del backend, que integra Geoapify cuando la clave está configurada. La aplicación web estable incluye el mapa administrativo de Distribución para configurar el punto de salida de Venta y Despacho.

## Modelo de inventario

El modelo original conserva sus entidades de negocio:

`Usuario, Cliente, Producto, Lote, Ubicacion, Movimiento, Pedido, DetallePedido`.

Desde 1.1.0 se añaden familia, producto comercial, fotografías y operaciones de venta directa/custodia. `Producto` conserva su identidad como presentación o SKU para mantener las relaciones históricas.

**Movimiento es la fuente de verdad del inventario físico.** El saldo actual se obtiene mediante la vista SQL `saldo_inventario`, calculada desde los movimientos de entrada y salida por lote y ubicación. No existe un endpoint para sobrescribir saldos.

`lote_condicion_historial` se conserva como estructura técnica de auditoría de cambios de condición. No constituye una entidad principal de negocio.

## Tecnologías

| Capa | Tecnologías principales |
|---|---|
| Web | Next.js 16.4.5, React 19.2.8, TypeScript |
| Móvil | React Native 0.86.3, Expo SDK 57, Expo Router, TypeScript |
| Mapas móvil | MapLibre React Native, OpenFreeMap, expo-location |
| API | NestJS 12, Node.js 24, TypeScript, TypeORM |
| Datos | PostgreSQL 18, Neon |
| Web pública | Vercel |
| API pública | Render |
| QA | Vitest, Supertest, Playwright, GitHub Actions |
| Gestión | GitHub Issues/PR/Actions y Trello Kanban |

Las versiones efectivas de dependencias se encuentran en los archivos `package.json` y `pnpm-lock.yaml`.

## Versiones de los componentes

Los componentes de esta revisión se versionan de forma coordinada:

| Componente | Versión de esta revisión | Fuente |
|---|---|---|
| ZAV Web | **1.2.0** | `apps/web/package.json` |
| ZAV API | **1.2.0** | `apps/api/package.json` |
| ZAV Vendedor (Android) | **1.2.0** · compilación **10112** | `apps/mobile/package.json` y `apps/mobile/app.json` |

La API expone `GET /api/v1/version`. El prefijo `/api/v1` identifica el contrato HTTP y no debe confundirse con la versión del paquete. Desde 1.1.0 se sincronizan las versiones de raíz, API, web, móvil y contratos; `pnpm version:check` comprueba su coherencia.

La política vigente está en [Versionado y publicación](docs/operacion/versionado.md). Se conservan [Versionado inicial](docs/gestion/versionado-aplicaciones.md) e [Historial de versiones](docs/gestion/historial-versiones.md) como antecedentes.

## Entornos y URLs de revisión

- Web estable: https://zav-sistema.vercel.app
- API estable: https://zav-api-2026.onrender.com
- Salud: https://zav-api-2026.onrender.com/api/v1/salud
- Versión pública de la API: https://zav-api-2026.onrender.com/api/v1/version
- Repositorio: https://github.com/RubenMealla/zav-sistema
- Base Neon verificada directamente: `neondb`, rama `production`; el esquema y las migraciones están consultados. La conexión exacta configurada en Render debe comprobarse en las variables del servicio, sin divulgar secretos.

**Vercel Production** sigue la rama Git `main`.  
**Render `zav-api-2026`** sigue la rama Git `main`.  
El servicio `zav-api-e3-dev` se conserva temporalmente como entorno histórico/de desarrollo y no se considera la API canónica.

La ruta de salud responde:

```json
{"estado":"ok"}
```

## Localización del código y entornos de trabajo

La [guía de ubicación del código](docs/desarrollo/guia-codigo.md) permite encontrar con rapidez estilos, textos, formularios, controladores, validaciones y componentes Android.

Para pruebas, utilizar una rama Git desde `main` y una rama independiente de Neon. `development-pc-20261011` contiene datos copiados inicialmente de `production`; no es una base vacía. Ningún proceso de desarrollo debe modificar producción.

**Android QA:** los APK de revisión utilizan `http://10.0.2.2:3001` para el emulador, o la variable de repositorio `ZAV_QA_API_BASE_URL` para otra API de pruebas. El workflow impide apuntar la compilación QA a la API de producción. Los APK release mantienen su configuración de producción.

## Ejecución local

Desde la raíz:

```bash
pnpm install
```

Web:

```bash
pnpm --filter @zav/web dev
```

API:

```bash
pnpm --filter @zav/api start:dev
```

Móvil:

```bash
pnpm --filter @zav/mobile start
```

## Variables de entorno

La API documenta su configuración en `apps/api/.env.example`. Los valores reales permanecen fuera de Git.

Variables principales:

```dotenv
NODE_ENV=development
PORT=3001
DATABASE_URL=postgresql://...
CORS_ORIGINS=http://localhost:3000,https://zav-sistema.vercel.app
JWT_SECRET=
GEOAPIFY_API_KEY=
```

Nunca se versionan archivos `.env`, cadenas de conexión reales, tokens, contraseñas válidas ni claves de servicio.

## Seguridad

- Contraseñas almacenadas con Argon2id.
- JWT de acceso con expiración.
- Autorización por rol comprobada en NestJS.
- Una ruta protegida sin token responde 401.
- Un usuario autenticado con rol incorrecto responde 403.
- Validación de entrada en servidor y validación de usabilidad en los clientes.
- CORS restringido a los orígenes web configurados.
- Los errores internos no exponen trazas, contraseñas ni secretos.
- La baja de Producto es lógica y preserva trazabilidad histórica.
- Los smoke tests públicos no almacenan credenciales válidas en el repositorio.

## API REST

El contrato completo y versionado se encuentra en `docs/api/openapi-e3.yaml`. Resumen de rutas principales:

| Método | Ruta | Rol |
|---|---|---|
| GET | `/api/v1/salud` | Público |
| GET | `/api/v1/version` | Público |
| POST | `/api/v1/auth/login` | Público |
| GET | `/api/v1/auth/me` | Autenticado |
| GET | `/api/v1/productos` | Administrador / Vendedor |
| POST/PATCH | `/api/v1/productos...` | Administrador |
| GET/POST | `/api/v1/lotes` | Administrador |
| POST | `/api/v1/lotes/:id/liberar` | Administrador |
| POST | `/api/v1/lotes/:id/bloquear` | Administrador |
| POST | `/api/v1/movimientos/traslado` | Administrador |
| GET/POST/PATCH | `/api/v1/clientes...` | Vendedor |
| GET/POST/PATCH | `/api/v1/pedidos...` | Vendedor |
| POST | `/api/v1/pedidos/:id/retiro` | Vendedor |
| POST | `/api/v1/pedidos/retiros` | Vendedor |
| POST | `/api/v1/pedidos/:id/entrega` | Vendedor |
| POST | `/api/v1/pedidos/:id/cancelacion` | Vendedor |
| POST | `/api/v1/pedidos/planificacion` | Vendedor |
| GET | `/api/v1/pedidos/disponibilidad` | Vendedor |
| GET | `/api/v1/admin/pedidos` | Administrador |
| GET | `/api/v1/geografia/*` | Vendedor |
| GET | `/api/v1/ubicaciones/venta-despacho` | Autenticado |
| PATCH | `/api/v1/ubicaciones/:id/georreferencia` | Administrador |

Los comandos críticos utilizan `operacionClave` para idempotencia. Repetir la misma operación con los mismos datos no duplica movimientos; reutilizar la misma clave para una operación diferente se rechaza.

La [guía de GitHub Actions](docs/desarrollo/guia-actions.md) explica los seis workflows operativos y el archivo de procesos históricos. Para probar cambios locales, seguir la [guía de pruebas manuales](docs/desarrollo/pruebas-manuales.md).

## Pruebas

API:

```bash
pnpm --filter @zav/api lint
pnpm --filter @zav/api build
pnpm --filter @zav/api test
pnpm --filter @zav/api test:e2e
```

Web:

```bash
pnpm --filter @zav/web lint
pnpm --filter @zav/web build
pnpm --filter @zav/web test:e2e
```

Móvil:

```bash
pnpm --filter @zav/mobile lint
pnpm --filter @zav/mobile exec tsc --noEmit
pnpm --filter @zav/mobile test
```

GitHub Actions ejecuta QA con PostgreSQL aislado. Los reportes, logs y capturas se conservan como evidencia. Los errores y ejecuciones fallidas reales también se conservan; una ejecución satisfactoria posterior no borra el historial de incidencias.

La [auditoría integral del 12/10/2026](docs/pruebas/auditoria-integral-2026-10-12.md) registra las correcciones de inventario, seguridad y Android QA, las mediciones reproducibles y las limitaciones pendientes antes de integrar el PR #71.

La documentación de QA y sus antecedentes incluye:

- `docs/pruebas/matriz-qa-e3.md`;
- `docs/pruebas/indice-evidencias-web-api.md`;
- `docs/pruebas/registro-defectos-e3.md`;
- evidencias Playwright de 400, 401, 403, 404, 409 y 503;
- evidencia web de validación doble: la API devuelve 400 aun cuando se evita deliberadamente la validación del formulario del navegador, y la interfaz muestra el error;
- evidencias web de error para fecha inválida de Lote (400), condición repetida (409) y acceso del Vendedor al panel administrativo (403);
- cobertura E2E del 500 y rollback transaccional;
- validación física de ZAV Vendedor 1.0.0;
- build APK firmado y versionado.


## Verificación operativa, rendimiento y recuperación

Las mediciones siguientes corresponden a entregas anteriores. Se conservan como historial y no representan nuevas ejecuciones de esta candidata.

La ruta pública `GET /api/v1/salud` ejecuta `SELECT 1` sobre PostgreSQL; responde HTTP 200 con `{"estado":"ok"}` cuando la consulta funciona y HTTP 503 ante un error de acceso a base, sin divulgar detalles de la conexión.

- **Disponibilidad:** el workflow `.github/workflows/verificacion-publica-e4.yml` programa una comprobación aproximada una vez por hora de API y acceso web, con reintentos, historial de ejecución y alertas por incidencias de GitHub. El horario programado de GitHub no es un acuerdo de nivel de servicio; deben revisarse las ejecuciones efectivamente generadas. La ejecución tras la integración en `main` resultó satisfactoria: https://github.com/RubenMealla/zav-sistema/actions/runs/38098308673
- **Respuesta HTTP de la ruta de salud:** el workflow `.github/workflows/medicion-rendimiento-e4.yml` separa reactivación y respuesta con servidor activo. Veinte solicitudes consecutivas devolvieron HTTP 200, con mediana de 0,103 s y p95 de 0,129 s. Esta medición se ejecutó antes del último despliegue de la consulta SQL y no representa el rendimiento de las operaciones de pedidos, carga de pantalla o usuarios concurrentes. Referencia: https://github.com/RubenMealla/zav-sistema/actions/runs/38098191932
- **Consulta relacional de pedidos:** se realizó un ensayo no modificador con `EXPLAIN ANALYZE` en PostgreSQL sobre una selección de pedidos vinculados con Cliente y Usuario. Con 24 registros reales, cinco ejecuciones dieron 0,173; 0,152; 0,119; 0,116 y 0,118 ms de ejecución dentro de PostgreSQL. No son tiempos de respuesta HTTP. Véase `docs/operacion/verificacion-operativa-final.md`.
- **Prueba de recuperación aislada:** se creó una rama Neon desde `production`, sin alterar esta última; coincidieron el esquema, las siete migraciones y los conteos de entidades examinadas. Esta ramificación no equivale a una restauración comprobada de una copia externa o a una política de respaldos periódicos.
- **Android:** la compilación original firmada `ZAV Vendedor 1.0.0` (build 10000) está disponible como publicación verificable con suma SHA-256 en https://github.com/RubenMealla/zav-sistema/releases/tag/zav-vendedor-v1.0.0. Se conserva además el historial original de las pruebas de compilación.

- **Rendimiento autenticado y recuperación:** el ensayo aislado de cien pedidos mediante NestJS y PostgreSQL, y la restauración de una copia con `pg_dump`/`pg_restore`, se documentan en [las verificaciones operativas](docs/operacion/verificacion-operativa-final.md). Ninguno de esos resultados se confunde con una recuperación productiva.

No se almacenan credenciales de demostración ni valores reales de variables de entorno en este README.

## Kanban y trazabilidad

El proyecto utiliza Kanban en Trello con estas columnas:

`Pendiente → Por realizar → En desarrollo (máx. 1) → En verificación → Terminado`.

La trazabilidad de una tarea técnica sigue, cuando corresponde:

`Trello → GitHub Issue → rama → commits → Pull Request → GitHub Actions → reporte/captura → requisito del documento`.

El límite WIP de la columna **En desarrollo es 1**, coherente con un desarrollo individual.

Tablero: https://trello.com/b/Tn5elZCY/zav-2026-desarrollo-del-sistema-kanban

## Estado integrado

La lista siguiente documenta la base original. La versión 1.1.0 incorpora además el catálogo administrable, ventas directas y custodia descritos al inicio.

**Integrado y estable en `main`:**

- autenticación JWT y autorización por roles en servidor;
- productos, lotes, condición comercial, movimientos y traslados;
- Movimiento como fuente de verdad y vista `saldo_inventario`;
- Cliente y georreferenciación dentro de Tarija;
- Pedido y DetallePedido;
- disponibilidad con compromisos de pedidos registrados;
- Retiro FEFO hacia `EN_DISTRIBUCION`;
- Entrega con GPS puntual;
- idempotencia de Retiro y Entrega;
- auditoría del Vendedor responsable;
- aplicación **ZAV Vendedor 1.0.0**, validada físicamente el 04/10/2026;
- APK release firmado y pipeline de QA.

**QA/documentación:** Issue #54 y la rama `pruebas/evidencias-qa-reales` reúnen las capturas verificables de Swagger UI y de la interfaz web utilizadas en el documento. La ejecución web de referencia es Playwright #765, asociada al commit `e386dfa18207ef8b4f60d05a58a5f86821f6f184`, con resultado satisfactorio.

**Interfaz web estable:** `main` contiene la landing, login, panel administrativo, tablas, filtros, confirmaciones, mensajes visibles de error, CRUD de Producto y módulo Distribución.

**Capturas Android automatizadas:** se conservan tanto los intentos fallidos históricos como las ejecuciones satisfactorias posteriores de los casos funcionales, con informes y capturas obtenidos en un entorno aislado de pruebas. No representan entregas comerciales reales.

No se considera una funcionalidad implementada únicamente porque aparezca diseñada o documentada.

## Política de ramas y evidencia

Para preservar la trazabilidad del Trabajo Final:

- no se eliminan ramas históricas;
- no se reescribe ni elimina el historial de commits;
- las ramas ya integradas se conservan como evidencia de evolución;
- las ramas de intentos de QA fallidos también se conservan;
- cada rama debe interpretarse por su estado documentado: activa, integrada, experimental o histórica;
- `main` representa la versión estable integrada;
- la clasificación detallada se mantiene en `docs/gestion/estado-repositorio-e3.md`.

## Autor

**Rubén Darío Mealla Lerma**  
Diplomado en Desarrollo Web y Aplicaciones Móviles  
Universidad Autónoma Juan Misael Saracho  
Tarija, Bolivia — 2026
