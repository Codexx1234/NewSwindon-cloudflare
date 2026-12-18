# Matriz de implementación GTD y backlog técnico

## Alcance aplicado

Esta iteración prioriza el **Live/Visual Page Editor** sin convertir el sitio en un constructor arbitrario. El editor opera sobre un registro explícito de componentes de `home` y `empresas`, con tipos seguros (`text`, `image`, `button` y `section`), propiedades allowlisted, sanitización server-side, borradores, publicación transaccional, historial, restauración, duplicado, ocultamiento lógico, auditoría y caché invalidable. Las landings públicas siguen siendo **Astro SSR** y únicamente consumen el snapshot publicado.

Se mantienen las restricciones del producto: no se incorpora blog ni sección editorial, no se reactivan ni se exponen reservas, y el acceso Google OAuth continúa limitado a `gabinicogomez@gmail.com`.

## Estado del backlog de 300 propuestas

| Grupo                                      | Propuestas | Estado                                           | Decisión técnica                                                                                                                                                                                                                                                                                        |
| ------------------------------------------ | ---------: | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Autenticación, sesión y seguridad de Admin |       1–20 | Parcialmente cubierto / pendiente de decisión    | Ya existen OAuth PKCE con allowlist, revocación JWT, RBAC básico, auditoría y controles de origen. 2FA, whitelist IP, password expiry, lockout, API keys y webhooks requieren elección de proveedor, UX y política operativa; no se activan con secretos ficticios.                                     |
| Cifrado, backups y recuperación            |      21–25 | Parcialmente cubierto / requiere infraestructura | Existe cifrado opt-in de campos sensibles y estrategia de migración. Rotación automatizada, backup cifrado y disaster recovery necesitan acceso real al proveedor de base de datos, retención y una prueba de restauración aprobada.                                                                    |
| Base de datos y operación                  |      26–46 | Mayormente cubierto / operativo                  | Ya existen `/health`, pooling, índices, migraciones idempotentes, timeouts y logging estructurado. Replicación, vacuum/bloat monitoring, circuit breaker y alertas de capacidad dependen de escala y observabilidad de producción.                                                                      |
| HTTP, cache y Redis                        |      47–70 | Implementado en parte y reforzado                | Ya existen compresión, headers de caché, Redis opcional, namespace/TTL e invalidación del snapshot publicado. ETag/If-None-Match, cluster, persistencia, backup y monitorización requieren controlar CDN/Redis de producción y no se inventan configuraciones.                                          |
| Paginación, filtros y búsqueda             |      71–80 | Implementado en parte                            | Contactos ya usan paginación server-side y filtros. Cursor pagination, full-text search, facets y typo tolerance no se añaden sin una necesidad demostrada y un volumen que justifique el índice.                                                                                                       |
| Exportación, batch e importación           |     81–100 | Pendiente con migración/decisión                 | Son cambios de datos con riesgo de privacidad y validación. Requieren formato aprobado, permisos, límites de tamaño, preview, auditoría, backup probado y política de importación antes de activarse.                                                                                                   |
| Email y notificaciones                     |    101–150 | Parcialmente cubierto / dependiente de proveedor | Existe envío transaccional seguro y plantilla pública. Verificación, SPF/DKIM/DMARC, bounces, tracking, SMS, preferencias y scheduling requieren proveedor, consentimiento y política de privacidad; no se habilitan por defecto.                                                                       |
| Alertas, mantenimiento y jobs              |    151–190 | Pendiente de operación                           | Health, logs, métricas y estado operativo ya existen. Alertas escaladas, maintenance windows, cleanup jobs, data profiling y lineage requieren scheduler, canales y retención definidos.                                                                                                                |
| Configuración y feature flags              |    191–216 | Parcialmente cubierto                            | Settings dinámicos, historial/auditoría, validación y el flag de chatbot ya existen. El Live Editor agrega versionado y rollback para contenido. Rollouts A/B y experimentation framework quedan fuera por falta de objetivo y medición acordados.                                                      |
| Dashboard y widgets                        |    217–246 | Mejorado de forma focalizada                     | El dashboard existente conserva métricas, estado operativo y performance summary; se aplicó caché por frecuencia de cambio. Un dashboard drag-and-drop, sharing, drill-down y widgets configurables sería otro producto y no se incorpora sin alcance de diseño.                                        |
| Auditoría y change management              |    247–270 | Cubierto para el cambio de contenido             | Ya existen audit logs; el editor registra acciones con before/after, usuario y motivo operativo implícito en la acción. Aprobación multiusuario, change calendar, delegación y emergency process requieren más de un administrador y un flujo de aprobación formal.                                     |
| UX del Admin y productividad               |    271–300 | Mejorado parcialmente / backlog futuro           | El Admin mantiene navegación responsive, diálogos accesibles, dirty guards, estado operativo, paginación y ahora Live Editor dedicado. Dark mode, command palette, offline sync, impersonation, bookmarks y custom dashboards no se agregan sin una especificación de producto y revisión de seguridad. |

## Criterios de no implementación automática

No se agregan cambios que creen una dependencia externa sin credenciales reales, que impliquen borrar o transformar datos sin backup verificable, que expongan información sensible, o que reintroduzcan reservas. Tampoco se acepta HTML, CSS o JavaScript arbitrario desde el panel: los valores editables se normalizan por tipo y las URLs se limitan a rutas internas, `https`, `mailto`, `tel` y anclas permitidas.

## Criterios de aceptación del Live Editor

1. Solo un `super_admin` puede leer o mutar el editor, tanto en la UI como en tRPC.
2. Un guard de salida impide abandonar `/admin/editor` con cambios sin guardar.
3. Guardar modifica el borrador y crea una versión before/after; publicar copia el borrador al snapshot publicado dentro de una transacción.
4. La restauración crea una nueva versión y no destruye el historial anterior.
5. Ocultar un componente se refleja en el HTML SSR público; no vuelve a aparecer por un fallback de plantilla.
6. Home y Empresas mantienen sus rutas y comportamiento de contacto, mapa, chatbot y CTA.
7. El contenido publicado se cachea por página durante cinco minutos y se invalida después de guardar, publicar, restaurar, duplicar o borrar.
8. Los tests cubren sanitización de texto, URLs, enumeraciones, límites CSS y metadata de visibilidad.

## Próximos pasos que requieren decisión

La ampliación de seguridad más importante pendiente es 2FA para el único administrador permitido. Antes de implementarla hay que definir el método (TOTP o passkey), recuperación, dispositivo de respaldo y procedimiento de pérdida. La siguiente ampliación operativa es backup/restauración gestionado por el proveedor de PostgreSQL con una prueba documentada; no debe simularse dentro de la aplicación.

## Actualización de implementación — 2026-08-22

Además del alcance del Live Editor ya descrito, se implementaron mejoras locales de robustez que no requieren secretos ni proveedores nuevos:

| Mejora                            | Implementación                                                                                                                                          | Cobertura                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Timeouts de servicios externos    | OAuth Google y Gemini usan `fetchWithTimeout` con abortado a los 10 segundos; el correo Resend tiene una espera máxima acotada.                         | Pruebas unitarias del helper HTTP y fallback existente del chatbot. |
| Logging estructurado y privacidad | Correo y Gemini usan Pino; se eliminaron cuerpos de error del proveedor y se redactan email, teléfono, mensaje y otros campos personales.               | Typecheck, lint y pruebas unitarias.                                |
| Resiliencia del login             | El registro en memoria de fallos de OAuth tiene una capacidad máxima de 10.000 claves y poda la entrada más antigua.                                    | Se conserva la ventana/bloqueo existente; no cambia la allowlist.   |
| Caché HTTP                        | Las páginas públicas Astro usan una caché corta; la preview `editor_preview=1` fuerza `Cache-Control: no-store` para no reutilizar borradores antiguos. | Pruebas unitarias de reconocimiento de preview y smoke HTTP local.  |

Continúan deliberadamente fuera de la implementación automática la 2FA/passkeys, la whitelist de IP, la rotación y restauración de backups del proveedor PostgreSQL, la configuración SPF/DKIM/DMARC, las alertas operativas y los rollouts A/B. Esos puntos necesitan una decisión de método, credenciales reales, políticas de recuperación/retención o configuración del proveedor; activarlos dentro del código sin esa información podría bloquear el único acceso administrativo o producir una falsa sensación de recuperación.

## Actualización de implementación — 2026-08-25

Se aplicó una nueva tanda de mejoras de frontend y calidad sin incorporar dependencias externas:

| Mejora                 | Implementación                                                                                                                                                                                 | Estado                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Chatbot accesible      | El launcher y el cierre tienen estados ARIA, foco restaurable, cierre con Escape, preguntas frecuentes persistentes, controles con área táctil mínima y respuesta segura ante payloads vacíos. | Implementado y cubierto por E2E focalizado.                                |
| Chatbot y animación    | El botón `X` queda centrado de forma explícita; el panel anima solo opacidad y transformación, con compatibilidad para `prefers-reduced-motion`.                                               | Implementado.                                                              |
| Formulario de contacto | Se conserva la API y se añade foco automático al primer campo inválido, estados de carga/éxito/error, `aria-busy`, `noValidate` con validación propia y prevención de doble envío.             | Implementado.                                                              |
| Navegación y CTAs      | La navegación expone `aria-current`, la barra móvil conserva áreas seguras y los controles flotantes mantienen separación responsive.                                                          | Implementado.                                                              |
| Imágenes               | `ResponsiveImage` asigna carga diferida y decodificación asíncrona por defecto; las imágenes hero SSR continúan con `loading="eager"` y `fetchpriority="high"`.                                | Implementado.                                                              |
| Live Editor            | Se agregan presets desktop/tablet/celular, grupo accesible de viewport, validaciones previas a publicar y confirmación con resumen de componentes activos y ocultos.                           | Implementado.                                                              |
| Rendimiento            | Los umbrales existentes de Lighthouse pasan de advertencia a error para hacer efectivos los presupuestos de rendimiento, accesibilidad, SEO, buenas prácticas y tamaño de recursos.            | Implementado en CI.                                                        |
| Pruebas                | El E2E del chatbot valida geometría, apertura, cierre, foco, Escape y preguntas frecuentes; la suite estática mantiene typecheck, lint y formato.                                              | Implementado; el E2E local requiere PostgreSQL, mientras CI lo provisiona. |

No se activaron 2FA/passkeys, allowlist de IP, backups/PITR, rotación de claves, DNS de correo, alertas escaladas, A/B testing, importación masiva ni dashboards custom. Todos requieren una decisión operativa, proveedor, política de recuperación o alcance de producto.

Las landings siguen siendo Astro SSR, el editor continúa limitado a componentes allowlisted y no se reintrodujeron blog/editorial ni reservas.

## Actualización de implementación — 2026-08-27

Se amplió el Visual Editor sobre el modelo seguro existente, sin permitir HTML, CSS ni JavaScript arbitrario:

| Mejora                   | Implementación                                                                                                                                                                                                | Estado                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Catálogo y navegación    | Búsqueda por nombre/ruta, filtros por sección y tipo, opción para mostrar u ocultar elementos ocultos, conteo filtrado, limpieza rápida de filtros y paneles anclados en escritorio.                          | Implementado.                              |
| Propiedades de texto     | Edición de contenido plano, etiqueta semántica, alineación, peso, interlineado, tamaño, color mediante campo seguro y selector visual, además de contador de caracteres.                                      | Implementado y sanitizado por el servidor. |
| Propiedades de imágenes  | Edición de URL permitida, texto alternativo, ajuste `cover/contain`, ancho, alto limitado y carga `lazy/eager`; la preview y el SSR consumen esos valores.                                                    | Implementado.                              |
| Propiedades de botones   | Edición de etiqueta, destino validado y variante visual, conservando la allowlist de enlaces.                                                                                                                 | Implementado.                              |
| Propiedades de secciones | Edición de color de fondo, padding superior/inferior y radio, con selector visual complementario y límites numéricos.                                                                                         | Implementado.                              |
| Preview y publicación    | La preview same-origin aplica en vivo las propiedades de imagen, muestra los presets de viewport y conserva la confirmación, validaciones, historial, duplicado, ocultar, restaurar y publicación existentes. | Implementado.                              |

La ampliación no incorpora edición libre de layout, CSS, scripts, plantillas ni proveedores externos. Contacto, mapa, horarios y coordenadas continúan editándose desde sus secciones administrativas soportadas, no mediante campos arbitrarios del Live Editor. Las landings siguen siendo Astro SSR y las restricciones de producto permanecen vigentes: sin blog/editorial, sin reservas y OAuth de Google limitado a `gabinicogomez@gmail.com`.

## Actualización de implementación — 2026-08-27 (segunda ampliación del editor)

Se reforzó la experiencia del Live/Visual Editor sin cambiar el modelo de contenido allowlisted ni habilitar edición arbitraria:

| Mejora               | Implementación                                                                                                                                                                              | Estado                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Preview conectada    | El panel muestra el estado de conexión de la preview SSR same-origin, conserva la vista desktop/tablet/celular y ofrece recarga explícita.                                                  | Implementado.                                                          |
| Recentrado visual    | El botón “Ir al componente seleccionado” envía un mensaje de foco al iframe; el elemento se resalta y se desplaza al centro solo por selección/foco explícito, no en cada edición de texto. | Implementado; respeta `prefers-reduced-motion`.                        |
| Navegación accesible | La lista de componentes expone nombres y tipos, admite flechas, Inicio/Fin y Enter, y enfoca el botón destino cuando la selección no está bloqueada por cambios sin guardar.                | Implementado.                                                          |
| Edición reversible   | Se añadió deshacer/rehacer local acotado a los últimos 20 checkpoints del componente actual, con Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z o Ctrl/Cmd+Y. Los campos de texto conservan su undo nativo.   | Implementado; se limpia al guardar, cambiar de componente o descartar. |
| Estado del borrador  | El encabezado diferencia “Borrador sin guardar” de “Borrador guardado”; la publicación continúa bloqueada hasta guardar y pasar sus validaciones.                                           | Implementado.                                                          |
| Cobertura del bridge | El E2E de preview ahora verifica selección, aplicación de texto, resaltado y recentrado explícito del componente SSR.                                                                       | Implementado; la suite completa de CI provisiona PostgreSQL.           |

El historial local no sustituye al historial persistido ni permite editar layout libre, HTML, CSS, JavaScript, plantillas, URLs fuera de allowlist o elementos sin `data-editor-id`. El bridge mantiene la comprobación estricta de `event.origin` y `event.source === window.parent`, y las landings continúan siendo Astro SSR. Se mantienen las restricciones de producto: sin blog/editorial, sin reservas y OAuth de Google limitado a `gabinicogomez@gmail.com`.
