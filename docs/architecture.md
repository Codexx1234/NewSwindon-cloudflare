# Arquitectura y calidad

## Límites del sistema

NewSwindon es una aplicación web única con dos superficies claramente separadas. Astro SSR entrega `/` y `/empresas` con metadata y contenido público; React se hidrata sólo en islas interactivas. Express contiene el bootstrap, headers, rate limits, uploads, OAuth y el adaptador tRPC. El panel `/admin` permanece en React porque necesita estado y mutaciones administrativas frecuentes.

| Capa                 | Responsabilidad                     | Ubicación                                |
| -------------------- | ----------------------------------- | ---------------------------------------- |
| Rutas/adaptadores    | HTTP, OAuth, health, uploads y tRPC | `server/_core`, `server/routers.ts`      |
| Servicios            | Reglas de negocio y orquestación    | `server/` y módulos de dominio futuros   |
| Repositorios         | Queries Drizzle y cache             | `server/db.ts`                           |
| Modelos/contratos    | Tablas, tipos inferidos y DTOs      | `drizzle/schema.ts`, `shared/`           |
| Presentación pública | SSR Astro e islas React             | `src/pages`, `src/layouts`, `client/src` |

El proyecto adopta una separación pragmática: no se crean carpetas ceremoniales para cada tabla ni se duplica el contrato con REST. Las operaciones de alta frecuencia o riesgo —auth, settings, contacts y metrics— deben extraerse gradualmente a servicios/repositorios nombrados cuando cambien, manteniendo `server/db.ts` como punto de compatibilidad durante la transición.

## Dependencias e inyección

Las funciones de negocio reciben datos y dependencias por parámetros cuando la prueba lo necesita. La aplicación no usa un contenedor DI global: `getDb`, Redis, logger y proveedores de correo se resuelven en módulos pequeños y con fallback explícito. En tests, se mockean módulos o funciones puras; no se requiere levantar Render, Sentry ni Redis.

> **Regla de dependencia:** una capa interna no importa una ruta HTTP; las rutas pueden llamar servicios, los servicios repositorios y los repositorios Drizzle/Redis. El módulo `_core` contiene infraestructura transversal y no debe incorporar reglas de contenido público.

## API y DTOs

tRPC es el contrato único de la API. Los procedimientos protegidos validan con Zod, y la autenticación se obtiene de `ctx.user`. No se agrega un REST paralelo. Para listados administrativos, los inputs deben aceptar `page`, `pageSize`, `status`, `search`, `sortBy` y `sortDirection` con límites y defaults acotados; la respuesta debe separar `items`, `page`, `pageSize`, `totalItems` y `totalPages` para que el cliente no dependa de SQL ni de columnas internas.

Los DTOs de salida sólo deben incluir campos necesarios para cada pantalla. Contactos administrativos pueden devolver datos descifrados únicamente tras autorización; endpoints públicos nunca deben reutilizar ese DTO. No se aceptan nombres de columnas, fragmentos SQL ni direcciones de ordenamiento sin whitelist.

## Errores y logs

`server/_core/errors.ts` contiene `AppError` y un mapeo seguro de códigos. Los errores esperables deben expresar `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT` o `RATE_LIMITED`; los errores desconocidos se convierten en `INTERNAL_ERROR` y sólo se capturan en observabilidad. Pino recibe errores serializados y no payloads crudos.

Cada request obtiene un `x-request-id` validado. Los logs de aplicación deben incluir ese ID cuando esté disponible, duración y operación; nunca cookies, JWT, contraseñas, `DATA_ENCRYPTION_KEY`, parámetros de SQL ni el contenido completo de contactos. Las advertencias legacy de imports no usados se irán reduciendo por dominio, sin bloquear este release.

## TypeScript y frontend

`strict` permanece activo. Se evita activar de una vez `exactOptionalPropertyTypes` y `noUncheckedIndexedAccess` porque el código legado de UI requiere una migración por paquetes; cada dominio nuevo debe escribirse como si ambas reglas estuvieran activas: comprobar índices opcionales, distinguir `undefined` de `null` y no ocultar errores con `any` salvo en límites de proveedores tipados débilmente.

Los formularios usan React Hook Form y Zod cuando existe un contrato compartido. El estado remoto se obtiene con tRPC/React Query; no se incorporan wrappers Axios ni manejo manual de cookies. Cada mutación debe contemplar loading, éxito, error y estado vacío. Los efectos de React no deben llamar hooks ni mutar durante render; ESLint valida esta regla.

## Calidad y flujo de cambios

El flujo mínimo es `pnpm check`, `pnpm lint`, `pnpm format:check`, `pnpm test` y `pnpm build`. Playwright cubre las rutas públicas y la ergonomía móvil; smoke valida SSR/health; Lighthouse sólo mide las dos landings Astro; Artillery es manual. Husky ejecuta las tres comprobaciones rápidas antes de commit, mientras CI ejecuta migración, tests, build, E2E, smoke y reportes de rendimiento.

Los commits deben usar prefijos convencionales (`feat:`, `fix:`, `security:`, `perf:`, `test:`, `docs:`, `ci:`). Cada cambio de esquema debe ser idempotente, revisado y acompañado por una prueba de lectura/escritura o un smoke que demuestre compatibilidad. No se debe introducir blog, recursos editoriales ni reservas como parte de una refactorización.
