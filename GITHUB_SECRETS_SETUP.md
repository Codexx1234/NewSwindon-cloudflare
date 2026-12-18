# Configuración de secretos para NewSwindon

NewSwindon usa **PostgreSQL (Neon) + Drizzle**, no MySQL/TiDB. Los secretos de producción pertenecen a Render; GitHub Actions sólo necesita los valores que cada workflow declare explícitamente.

## Producción en Render

Variables principales:

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | URL PostgreSQL pooled para tráfico normal de la aplicación. |
| `DATABASE_URL_UNPOOLED` | URL PostgreSQL directa de Neon para preparación/migraciones. Recomendada. |
| `DATABASE_MIGRATION_URL` | Override opcional para migraciones; tiene prioridad sobre `DATABASE_URL_UNPOOLED`. |
| `JWT_SECRET` | Firma de sesiones. Debe ser estable y de al menos 16 caracteres; usar un secreto largo y aleatorio. |
| `INITIAL_ADMIN_EMAIL` | Email del administrador inicial cuando la tabla `users` está vacía. |
| `INITIAL_ADMIN_PASSWORD` | Contraseña usada únicamente para crear el primer administrador. |
| `ADMIN_PASSWORD_RESET` | Recuperación temporal de contraseña. Dejar sin configurar normalmente y retirarla después de usarla. |
| `ADMIN_EMAIL` | Destinatario administrativo y fallback para correos autorizados. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URI` | OAuth de Google, si se habilita. |
| `GOOGLE_ALLOWED_EMAILS` | Lista de emails autorizados para Google OAuth. |
| `RESEND_API_KEY` / `EMAIL_FROM` | Envío de emails mediante Resend. |
| `DATA_ENCRYPTION_KEY` | Clave de 32 bytes para cifrado de campos sensibles. |
| `REDIS_URL` | Cache distribuida opcional. Sin Redis, la app usa cache en memoria por proceso. |

No colocar `DATABASE_URL=...` dentro del valor del secreto, ni comillas, ni espacios/saltos de línea adicionales. Las URLs de PostgreSQL deben comenzar con `postgres://` o `postgresql://`.

## GitHub Actions

Los workflows E2E levantan su propio PostgreSQL de servicio y usan credenciales de prueba definidas por el workflow. No deben apuntar a la base de producción de Neon.

Los secretos de despliegue o proveedores externos sólo deben agregarse a GitHub si un workflow actual los consume. Evitar mantener secretos históricos sin uso.

## Recuperación del administrador

`INITIAL_ADMIN_PASSWORD` no modifica una cuenta que ya existe. Para recuperar una cuenta existente, configurar temporalmente `ADMIN_PASSWORD_RESET` en Render, desplegar, comprobar el acceso y luego quitar esa variable. El proceso de preparación de base convierte hashes legacy de administradores a bcrypt y no debe guardar contraseñas en texto plano.

## Base de datos y migraciones

El esquema activo es `drizzle/schema.ts` y el backend PostgreSQL está en `server/db.ts`. Los archivos `drizzle/*.sql` y `drizzle/meta/` de la raíz son historial legacy de MySQL/TiDB y **no deben ejecutarse contra Neon**. Cualquier salida futura de Drizzle Kit para PostgreSQL se genera en `drizzle/migrations/`.

En Render, `pnpm build` ejecuta un preparador de base idempotente (`scripts/render-db-prepare.mjs`). Sólo vuelve a ejecutar migraciones/seed cuando cambia la huella de archivos relacionados con la base o cuando se solicita explícitamente un reset de contraseña.

## Seguridad

Nunca pegar contraseñas, tokens ni URLs completas con credenciales en issues, logs o documentación. Si un secreto se expone, rotarlo en el proveedor y actualizar Render.
