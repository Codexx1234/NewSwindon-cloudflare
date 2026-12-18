# Plan de Correcciones - NewSwindon

## Errores Funcionales Críticos — CORREGIDOS ✅

### 1. Galería - Error de sintaxis `falsefalse` (server/routers.ts)
- [x] Corregir `db.getAllGalleryImages(falsefalse)` → `db.getAllGalleryImages(false)`

### 2. Galería - Validación de URL rechaza URLs relativas (server/routers.ts)
- [x] Cambiar `z.string().url()` a `z.string().min(1)` para aceptar `/uploads/...`

### 3. Contactos - Filtros no funcionan (server/db.ts)
- [x] Agregar parámetro `filters` a `getAllContacts()`
- [x] Implementar lógica de filtrado por status, contactType, search

### 4. Contenidos - Claves no coinciden (server/seed-complete.ts)
- [x] Alinear claves del seed con las que usa Home.tsx (`hero_title`, `hero_subtitle`, `hero_cta_primary`, `hero_cta_secondary`)

### 5. Ajustes - Mejorar persistencia (client/src/pages/Admin.tsx)
- [x] Agregar `onError` a mutación de settings
- [x] Agregar `toast.success` explícito al guardar

### 6. Testimonios - Sin manejo de errores (client/src/pages/Admin.tsx)
- [x] Agregar `onError` a create/update/delete mutations de testimonios

### 7. Galería - Sin manejo de errores (client/src/pages/Admin.tsx)
- [x] Agregar `onError` a create/update/delete mutations de galería

### 8. Roles duplicados (server/routers.ts)
- [x] Eliminar chequeos `!== 'admin'` duplicados en adminProcedure y content routes

### 9. Chatbot - Solo responde con teléfono (server/routers.ts)
- [x] Usar `ENV.geminiApiKey` en vez de `process.env.GEMINI_API_KEY` (ahora sí detecta la API)
- [x] Dar prioridad absoluta al matching de FAQs antes de llamar al LLM
- [x] Mejorar algoritmo de matching con scoring por keywords, palabras de pregunta y respuesta
- [x] Eliminar condición que descartaba respuestas del LLM si contenían "WhatsApp"

## Archivos Modificados
1. `server/routers.ts` — 5 correcciones (galería, chatbot, roles, contenidos)
2. `server/db.ts` — filtros de contactos
3. `server/seed-complete.ts` — claves de contenido alineadas con frontend
4. `client/src/pages/Admin.tsx` — manejo de errores en testimonios, galería, settings

## Nota sobre estilo visual
La consistencia de colores y tipografía ya está bastante unificada en el proyecto (usa el mismo sistema de diseño con Tailwind y variables CSS). Los errores principales eran funcionales, no visuales.

