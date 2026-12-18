# Prompt para Jules — migración NewSwindon a Cloudflare

Trabajá exclusivamente sobre la rama `codex/cloudflare-fixed-code-editor`. No hagas merge a `main` y no borres datos de PostgreSQL.

## Objetivo

Adaptar el repositorio para ejecutarlo en Cloudflare Workers manteniendo:

- Todas las páginas públicas y su apariencia actual.
- El Live View existente, sin crear un editor nuevo ni rediseñarlo.
- La edición y publicación de `home` y `empresas`.
- La persistencia actual de contenido en PostgreSQL.
- Los formularios públicos guardando contactos en PostgreSQL.

La base de datos activa documentada por el proyecto es Neon PostgreSQL. No asumir Render como proveedor de base de datos.

Arquitectura objetivo:

```text
Cloudflare Worker
  ├─ Hyperdrive → Neon PostgreSQL existente
  ├─ R2 → imágenes subidas por el Live View
  └─ Workers Static Assets → frontend compilado
```

## Decisiones ya tomadas

- Resend debe eliminarse completamente.
- No deben enviarse correos desde los formularios ni desde tareas administrativas.
- Los formularios deben seguir guardándose en PostgreSQL.
- Google OAuth debe eliminarse completamente.
- El panel administrativo antiguo debe eliminarse, salvo las piezas que el Live View necesite.
- La nueva ruta privada será `/editar`.
- `/editar` debe pedir un código fijo y, luego de validarlo, mostrar el Live View actual.
- El código nunca puede viajar al frontend ni quedar en texto plano.
- La sesión debe usar cookie segura y proteger todas las mutaciones del editor.

## Trabajo ya realizado en esta rama

- Se creó y publicó la rama independiente `codex/cloudflare-fixed-code-editor`.
- Se eliminó del flujo de `contacts.submit` el envío de confirmaciones y notificaciones por correo.
- Los contactos siguen guardándose y se mantiene el registro de métricas.
- La respuesta pública del formulario ahora informa que la consulta fue guardada y que la respuesta llegará por WhatsApp u otro medio indicado.
- Se actualizaron los textos visibles del formulario para no prometer emails.

## Archivos importantes

- Live View: `client/src/components/VisualPageEditor.tsx`
- Preview embebida: `client/src/components/LivePagePreview.tsx`
- Contrato de contenido: `shared/pageContent.ts`
- API tRPC: `server/routers.ts`
- Persistencia: `server/db.ts`
- Esquema PostgreSQL: `drizzle/schema.ts`
- Autenticación actual a reemplazar: `server/_core/sdk.ts`, `server/_core/rateLimit.ts`
- Rutas actuales del panel: `client/src/App.tsx`, `client/src/pages/Admin.tsx`
- OAuth a eliminar: `server/_core/oauth.ts`, `client/src/pages/LoginPage.tsx`
- Email a eliminar: `server/_core/email.ts`, `server/emails/`, `server/reminders.ts` si sólo se usan para email

## Implementación requerida

1. Crear la ruta `/editar`.
2. Crear una pantalla de acceso con un único campo de código.
3. Agregar una tabla o registro seguro para el hash del código en PostgreSQL.
4. Usar Argon2id compatible con Workers si es viable; si no, documentar la alternativa criptográfica y el motivo.
5. Permitir inicialización mediante un secreto de entorno sólo durante el bootstrap.
6. Crear sesión segura con expiración configurable, logout y cookies HttpOnly/Secure/SameSite.
7. Aplicar rate limit a intentos fallidos y devolver mensajes genéricos.
8. Validar la sesión en backend para `pages.getContent` y todas las mutaciones `pages.*`.
9. Mantener `VisualPageEditor` y `LivePagePreview` sin alterar su distribución visual.
10. Eliminar las rutas `/admin`, `/admin/login` y callbacks OAuth antiguos.
11. Eliminar dependencias, variables e imports relacionados con Resend, Google OAuth, SMTP/Gmail y Cloudinary si R2 los reemplaza.
12. Sustituir Sharp y filesystem local por una estrategia compatible con Workers/R2.
13. Adaptar Drizzle/PostgreSQL para Hyperdrive. Revisar especialmente `postgres`, prepared statements y ciclo de vida de conexiones.
14. Crear configuración de Cloudflare siguiendo la herramienta elegida para este proyecto. No introducir Wrangler si se decide usar la nueva CLI `cf`; usar una sola herramienta de despliegue.
15. Añadir variables documentadas para:
    - binding Hyperdrive;
    - binding R2;
    - secreto de sesión;
    - código inicial de acceso;
    - duración de sesión;
    - origen público.
16. Actualizar README y `docs/operations.md` con Neon, Hyperdrive, R2, secretos, bootstrap y despliegue.

## Restricciones

- No reconstruir la página pública.
- No crear un editor alternativo.
- No eliminar tablas ni datos sin comprobar dependencias.
- No incluir URLs de conexión, códigos reales, tokens ni credenciales en Git.
- No afirmar que está listo para producción sin probar el Worker desplegado.

## Validación mínima

- `pnpm check`
- `pnpm lint`
- `pnpm test`
- `pnpm build`
- Pruebas de `/editar` con código incorrecto y correcto.
- Verificación de logout y expiración de sesión.
- Verificación de que las mutaciones `pages.*` rechazan solicitudes sin sesión.
- Edición, guardado, publicación y recarga del contenido.
- Prueba contra una base Neon de staging mediante Hyperdrive.
- Prueba de subida y lectura de una imagen en R2.
- Prueba de páginas públicas y formularios.

Antes de declarar terminado, informar cualquier parte que requiera una cuenta, secreto o configuración manual de Cloudflare/Neon.
