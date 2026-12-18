# Cloudflare + Neon

La base de datos de producción de este proyecto es Neon PostgreSQL. Cloudflare no reemplaza esa base: el Worker se conectará mediante Hyperdrive.

## Arquitectura

```text
Visitante → Cloudflare Worker → Hyperdrive → Neon PostgreSQL
                                      └── R2 para imágenes
```

Hyperdrive debe configurarse con la URL pooled de Neon y TLS habilitado. La URL directa queda reservada para migraciones ejecutadas desde un entorno controlado. No subir ninguna URL de conexión a GitHub.

## Datos que deben configurarse fuera del repositorio

- Configuración Hyperdrive apuntando a Neon.
- Binding del Worker, por ejemplo `HYPERDRIVE`.
- Bucket R2 para imágenes, por ejemplo `newswindon-media`.
- Secreto de sesión.
- Código inicial de acceso para `/editar`.
- URL pública del sitio.

El código inicial sólo debe existir como secreto durante la inicialización. Después de generar el hash y almacenarlo en PostgreSQL, se debe retirar el secreto de bootstrap.

## Neon

Antes de ejecutar migraciones:

1. Crear un backup.
2. Verificar que el proyecto Neon esté activo.
3. Usar la URL pooled para tráfico normal.
4. Usar la URL directa sólo para migraciones o tareas administrativas controladas.
5. Confirmar que las tablas `pages_content`, `pages_content_versions`, `content_blocks`, `gallery`, `settings` y `contacts` mantienen sus datos.

## R2

Las imágenes nuevas deben guardarse en R2. El contenido de PostgreSQL debe continuar almacenando la URL o clave del objeto, no el binario completo. Las imágenes existentes deben conservarse hasta completar una migración comprobada.

## Verificación

No considerar el despliegue terminado hasta comprobar:

- conexión del Worker a Neon;
- lectura de contenido publicado;
- guardado y publicación desde `/editar`;
- rechazo de mutaciones sin sesión;
- subida y lectura de imágenes en R2;
- carga de todas las páginas públicas.
