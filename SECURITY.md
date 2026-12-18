# Política de seguridad

## Reportar una vulnerabilidad

Si encontrás una vulnerabilidad en NewSwindon, enviá un reporte privado a **gabinicogomez@gmail.com**. No publiques detalles explotables en issues, pull requests ni redes sociales antes de que podamos evaluar el impacto y preparar una corrección.

El reporte debería incluir una descripción clara, el componente afectado, pasos reproducibles, impacto estimado y, cuando sea posible, una prueba de concepto mínima. No incluyas datos personales reales de alumnos ni secretos de producción. Para problemas relacionados con cuentas, sesiones, OAuth o formularios, indicá el entorno afectado y la fecha aproximada de observación.

## Alcance

El alcance incluye el sitio público, el panel administrativo, las rutas Express/tRPC, el flujo de Google OAuth, las sesiones, los uploads de imágenes, el almacenamiento de contactos, el envío de correo y los workflows de GitHub Actions. Los servicios externos —Google, Render, Resend y el registrador DNS— deben reportarse también al proveedor correspondiente cuando el problema se encuentre en su infraestructura.

## Controles del proyecto

El repositorio utiliza sesiones `HttpOnly`, `SameSite=Lax` y `Secure` detrás de HTTPS; autorización separada para usuarios y administradores; allowlist de settings públicos; validación Zod; límites de payload y rate limiting; Helmet; uploads con validación de firma mediante Sharp; acciones de GitHub fijadas a SHA; Dependabot; audit de dependencias de producción; y CodeQL para JavaScript/TypeScript.

Las credenciales deben mantenerse fuera del repositorio y configurarse mediante variables de entorno o secretos de Render/GitHub. Antes de publicar una corrección se deben ejecutar typecheck, pruebas unitarias, build, `pnpm audit --prod --audit-level high` y las pruebas E2E disponibles.

## Divulgación

La divulgación pública de una vulnerabilidad debe coordinarse después de que exista una corrección desplegada o una mitigación documentada. La prioridad será proteger a los alumnos, contactos, administradores y datos de formularios sin exponer información personal durante la investigación.
