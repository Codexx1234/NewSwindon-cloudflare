# Información de acceso del panel de administración

## Estado actual

El panel utiliza autenticación local por **email y contraseña** y solo acepta usuarios cuyo rol sea `admin` o `super_admin`. La contraseña no se compara ni se guarda en texto plano: al crear el usuario inicial o un usuario nuevo se procesa con `bcryptjs` y en la tabla `users` se almacena únicamente el resultado de `bcrypt.hashSync`.

No hay una contraseña real escrita en el repositorio. Tampoco es posible recuperar una contraseña existente desde la base de datos: si se perdió, debe restablecerse generando un nuevo hash y actualizando el usuario.

## Usuario inicial

| Dato | Configuración |
|---|---|
| Email predeterminado | `admin@newswindon.com` |
| Variable para cambiarlo | `INITIAL_ADMIN_EMAIL` |
| Contraseña inicial | Debe definirse mediante `INITIAL_ADMIN_PASSWORD` en el entorno del servidor |
| Rol asignado | `super_admin` |
| Método | `local` |
| Creación | `server/seed-complete.ts`, únicamente si la tabla `users` está vacía |

El valor de `INITIAL_ADMIN_PASSWORD` **no debe agregarse a `.env.example`, al repositorio, a los logs ni a tickets**. En Render debe cargarse como secreto privado del servicio. El seed aplica bcrypt antes de insertar el registro.

## Creación inicial

Al iniciar el servidor, se ejecutan las migraciones y luego `seedComplete()`. Si no existen usuarios, el proceso exige `INITIAL_ADMIN_PASSWORD`, usa `INITIAL_ADMIN_EMAIL` —o `admin@newswindon.com` si no se indicó— y crea un usuario `super_admin`. Si ya existe al menos un usuario, el seed no reemplaza ni modifica sus credenciales.

Por seguridad, no se debe borrar toda la tabla `users` en una instalación con datos reales solo para volver a disparar el seed. La alternativa preferida es actualizar el hash del usuario existente.

## Restablecimiento recomendado

1. Generar una contraseña nueva, larga y exclusiva para este panel. No reutilizar una contraseña personal ni enviarla por chat.
2. En un entorno administrativo seguro, generar el hash con la utilidad existente:

   ```bash
   pnpm exec tsx -e 'import { hashPassword } from "./server/passwordUtils"; console.log(hashPassword(process.env.NEW_ADMIN_PASSWORD!))'
   ```

   Ejecutar el comando con `NEW_ADMIN_PASSWORD` definido solo en el entorno del proceso; no escribir la contraseña en el comando ni en un archivo versionado.

3. Actualizar exclusivamente la columna `password` del usuario administrador en PostgreSQL con el hash producido. La columna debe contener un hash bcrypt que comience normalmente por `$2b$` o `$2a$`, nunca la contraseña original. Verificar también que el rol siga siendo `admin` o `super_admin`.
4. Si no existe ningún usuario, definir `INITIAL_ADMIN_EMAIL` e `INITIAL_ADMIN_PASSWORD` como secretos del servicio y reiniciar una vez para que `server/seed-complete.ts` cree el primer administrador. Después del alta inicial, retirar o rotar `INITIAL_ADMIN_PASSWORD` para evitar reutilizarlo accidentalmente.
5. Cerrar las sesiones activas si el procedimiento operativo lo requiere y probar el acceso en una ventana privada. Las sesiones nuevas duran 24 horas y el logout invalida la cookie del navegador.

## Google OAuth

El botón de Google se muestra únicamente cuando el servidor confirma que están configurados simultáneamente `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` y al menos un correo en `GOOGLE_ALLOWED_EMAILS`. Si falta alguno, el panel ofrece solo el acceso local y no presenta un botón que fallará.

En producción, la URI de callback debe coincidir exactamente con:

```text
https://<dominio-publico>/api/oauth/google/callback
```

Las credenciales de Google deben permanecer en los secretos privados de Render. Nunca deben importarse desde código del cliente ni commitearse. El correo autenticado además debe estar incluido en `GOOGLE_ALLOWED_EMAILS`.

## Controles implementados

El login local aplica un límite por IP mediante `express-rate-limit` y un bloqueo temporal adicional por combinación de IP y email después de cinco fallos dentro de 15 minutos. Un intento correcto limpia ese contador. Las rutas tRPC de administración verifican la sesión y el rol en el servidor mediante `protectedProcedure` y `adminProcedure`; el ocultamiento de pantallas en React no es el control de seguridad.

El token de sesión se firma con `JWT_SECRET`, expira en 24 horas, se transporta en una cookie `httpOnly` con `SameSite=Lax` y en producción requiere `Secure`. El servidor redirige a HTTPS en producción y publica HSTS mediante Helmet.

## Variables que deben existir solo en el servidor

`DATABASE_URL`, `JWT_SECRET`, `INITIAL_ADMIN_PASSWORD`, `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY` y `BUILT_IN_FORGE_API_KEY` son secretos o credenciales de servidor. El repositorio contiene únicamente nombres, documentación y valores de ejemplo sin secretos reales. El cliente solo consulta el booleano `auth.googleEnabled`; nunca recibe las credenciales OAuth.

## Archivos de referencia

- `server/routers.ts`: login local, logout, comprobación de OAuth y autorización de procedimientos.
- `server/passwordUtils.ts`: hash y verificación bcrypt.
- `server/seed-complete.ts`: creación del administrador inicial.
- `server/_core/rateLimit.ts`: rate limiting y bloqueo temporal.
- `server/_core/sdk.ts`: firma, validación y expiración de sesiones.
- `server/_core/index.ts`: HTTPS, Helmet y middleware de límites.
- `client/src/pages/LoginPage.tsx`: interfaz del login, sin secretos.
