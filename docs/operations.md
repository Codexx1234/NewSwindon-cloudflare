# Operación de NewSwindon

## Producción actual

NewSwindon sirve las landings públicas con Astro SSR y mantiene React/tRPC/Express para el panel y la API. El servicio web corre en Render y la base de datos activa es PostgreSQL en Neon.

La instancia de Render existente fue creada como servicio web normal, no desde el blueprint del repositorio. Por eso no se debe asumir que `preDeployCommand` de `render.yaml` se ejecuta. La preparación de base está integrada de forma idempotente al `pnpm build` mediante `scripts/render-db-prepare.mjs`.

## Variables y secretos

Los valores secretos se configuran en Render y nunca se escriben en logs ni en el bundle del navegador.

- `DATABASE_URL`: conexión PostgreSQL para runtime; en Neon se recomienda la URL pooled.
- `DATABASE_URL_UNPOOLED`: conexión directa recomendada para preparación de esquema.
- `DATABASE_MIGRATION_URL`: override opcional de la URL usada para migraciones.
- `JWT_SECRET`: secreto estable para sesiones. Rotarlo invalida sesiones existentes.
- `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD`: alta inicial cuando no existe ningún usuario.
- `ADMIN_PASSWORD_RESET`: recuperación temporal de una cuenta existente. Debe retirarse después de usarla.
- `DATA_ENCRYPTION_KEY`: 32 bytes en 64 hex o 43 caracteres base64url para campos sensibles.
- `REDIS_URL`: opcional. Si no existe o Redis falla, la app usa cache TTL en memoria del proceso.
- `RESEND_API_KEY` / `EMAIL_FROM`: correo mediante Resend.

Las variables opcionales vacías se consideran no configuradas. Las URLs de PostgreSQL se validan al iniciar y deben comenzar con `postgres://` o `postgresql://`.

## Migraciones y seed

El comando canónico sigue siendo:

```bash
pnpm db:migrate
```

`scripts/verify-migrations.ts` ejecuta las migraciones PostgreSQL explícitas, el seed idempotente y la reparación de contraseñas legacy de administradores. En producción no se ejecuta esta rutina en cada cold start.

Durante el build de Render, `scripts/render-db-prepare.mjs` calcula una huella de los archivos relacionados con la base. Si esa huella ya fue aplicada, sólo hace una comprobación pequeña y omite el trabajo pesado. Si cambió el esquema/seed o existe un `ADMIN_PASSWORD_RESET`, ejecuta `pnpm db:migrate` y registra la huella en `deployment_migrations`.

Los archivos `drizzle/*.sql` y `drizzle/meta/` de la raíz son historial legacy de MySQL/TiDB y no deben ejecutarse contra Neon. `drizzle.config.ts` dirige cualquier futura salida PostgreSQL de Drizzle Kit a `drizzle/migrations/`.

No ejecutar migraciones destructivas contra producción sin backup verificable y revisión previa.

## Administrador y login

El backend espera hashes bcrypt en `users.password`. La rutina de preparación detecta administradores legacy cuyo password no sea bcrypt, elimina únicamente finales CR/LF heredados de copias antiguas y guarda un hash bcrypt. Nunca debe persistirse una contraseña nueva en texto plano.

Para recuperar acceso, usar `ADMIN_PASSWORD_RESET` temporalmente, desplegar, comprobar el login y quitar la variable. No usar `INITIAL_ADMIN_PASSWORD` como mecanismo de reset: sólo sirve para el alta inicial.

## Health y observabilidad

Render consulta `GET /health`. Una respuesta `200` confirma conectividad básica con PostgreSQL. Los logs Pino incluyen `requestId`, código de estado y duración sin registrar cookies ni secretos.

El navegador envía Web Vitals anónimos a `/api/performance/vitals`. No se envían nombre, email ni contenidos de formularios.

## Cache y rendimiento

Los contenidos publicados de página y settings utilizan la interfaz de cache de `server/_core/redis.ts`. Redis es opcional: aun sin un servicio Redis configurado, el proceso conserva una cache TTL acotada en memoria. Esto evita repetir consultas de contenido pesado en cada render SSR mientras la instancia siga viva.

Render y Neon deben vigilarse por separado. Un cold start del servicio web puede ser lento aunque PostgreSQL ya esté activo. Para diagnosticar, comparar tiempos de `/health` con tiempos de `GET /`: si health responde rápido y la página tarda, el cuello no es el motor PostgreSQL en sí.

## Datos después de una migración de proveedor

Crear el esquema en Neon no copia automáticamente datos del proveedor anterior. Verificar expresamente conteos de `users`, `contacts`, `testimonials`, `gallery`, `settings`, `chatbot_faqs`, `pages_content` y demás tablas. Tablas vacías después del cambio de proveedor significan que esos registros históricos no fueron migrados; no se deben inventar ni regenerar como si fueran datos reales.

## Backups

Antes de cambios de esquema importantes, conservar una exportación verificable fuera del servicio web. El script local `scripts/backup-database.sh` usa `pg_dump` y no imprime la URL de conexión.

La restauración de producción requiere una ventana controlada, verificación de integridad y plan de rollback. `DATA_ENCRYPTION_KEY` debe conservarse junto con cualquier backup que contenga campos cifrados.

## Despliegue y rollback

Render hace autodeploy desde `main`. GitHub Actions valida el código; no es el mecanismo de despliegue directo. Después de desplegar, revisar `/health`, `/`, `/empresas`, login admin, chatbot y formulario de contacto. Ante una regresión, usar el rollback de Render al commit conocido y conservar los logs/request IDs de la ventana afectada.
