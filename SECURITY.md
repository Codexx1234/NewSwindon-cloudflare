# Política de seguridad

## Reportar una vulnerabilidad

Si encontrás una vulnerabilidad en NewSwindon, enviá un reporte privado a **gabinicogomez@gmail.com**. No publiques detalles explotables en issues, pull requests ni redes sociales antes de que podamos evaluar el impacto y preparar una corrección.

El reporte debería incluir una descripción clara, el componente afectado, pasos reproducibles, impacto estimado y, cuando sea posible, una prueba de concepto mínima. No incluyas datos personales reales de alumnos ni secretos de producción. Para problemas relacionados con cuentas, sesiones, OAuth o formularios, indicá el entorno afectado y la fecha aproximada de observación.

## Alcance

El alcance incluye el sitio público, el panel administrativo, las rutas Express/tRPC, el flujo de Google OAuth, las sesiones, los uploads de imágenes, el almacenamiento de contactos, el envío de correo y los workflows de GitHub Actions. Los servicios externos —Google, Render, Resend y el registrador DNS— deben reportarse también al proveedor correspondiente cuando el problema se encuentre en su infraestructura.

## Estándares y controles del proyecto

La aplicación toma como referencia OWASP Top 10, OWASP ASVS 4.0.3 (nivel 2 para las rutas administrativas), OWASP API Security Top 10, los controles de gestión de secretos de NIST SP 800-57 y las recomendaciones de Cloudflare para Workers.

En el código se aplican, entre otros, estos controles:

- Sesiones JWT firmadas con algoritmo permitido explícitamente, expiración, revocación y cookies `HttpOnly`, `SameSite=Lax` y `Secure` detrás de HTTPS.
- Autorización separada para usuarios, administradores y superadministradores; el editor y las subidas a R2 no son públicos.
- Validación de entrada con Zod, límites de tamaño de solicitudes, límites específicos para imágenes y comprobación de la firma real del archivo.
- Protección de mutaciones contra orígenes externos, bloqueo de intentos repetidos del editor y auditoría de accesos administrativos.
- Cabeceras de seguridad: CSP, HSTS, `frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, aislamiento de origen y restricciones de contenido cruzado.
- Prevención de clickjacking: la vista previa del editor solo permite ser embebida por el mismo origen cuando existe una sesión administrativa válida.
- Acciones de GitHub fijadas a SHA, Dependabot, auditoría de dependencias y CodeQL para JavaScript/TypeScript.

Las credenciales deben mantenerse fuera del repositorio y configurarse mediante variables de entorno o secretos de Render/GitHub. Antes de publicar una corrección se deben ejecutar typecheck, pruebas unitarias, build, `pnpm audit --prod --audit-level high` y las pruebas E2E disponibles.

## Checklist de producción

Antes de desplegar, verificar que `JWT_SECRET` y `DATA_ENCRYPTION_KEY` sean secretos nuevos y suficientemente largos, que `EDITOR_ACCESS_CODE` no esté en el código, que Hyperdrive apunte a la base correcta, que R2 no sea público salvo por la ruta controlada de imágenes y que el dominio de producción esté configurado en `PUBLIC_SITE_URL`.

En Cloudflare, activar WAF Managed Rules, protección contra bots y rate limiting para `/api/*`, con un límite más estricto para `/api/trpc/auth.verifyEditorCode` y `/api/upload`. Estos controles perimetrales no deben reemplazarse por un rate limiter en memoria del Worker, porque los Workers pueden ejecutarse en múltiples ubicaciones.

## Divulgación

La divulgación pública de una vulnerabilidad debe coordinarse después de que exista una corrección desplegada o una mitigación documentada. La prioridad será proteger a los alumnos, contactos, administradores y datos de formularios sin exponer información personal durante la investigación.
