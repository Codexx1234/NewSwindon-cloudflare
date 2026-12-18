# Mejoras, Optimizaciones y Features Sugeridos - NewSwindon

## Índice
1. [Performance](#1-performance)
2. [UX/UI](#2-uxui)
3. [SEO & Accesibilidad](#3-seo--accesibilidad)
4. [Seguridad](#4-seguridad)
5. [Backend & Base de Datos](#5-backend--base-de-datos)
6. [Features Nuevos de Valor](#6-features-nuevos-de-valor)
7. [Calidad de Código & DevOps](#7-calidad-de-código--devops)

---

## 1. Performance

### 1.1 React Query - Stale Time y Cache Estratégico
**Problema**: Muchas queries se refetchean innecesariamente al cambiar de pestaña o componente.

```tsx
// En Admin.tsx - SettingsManagement actualmente hace:
const { data: allSettings } = trpc.settings.getAll.useQuery();

// Mejor: cachear settings por más tiempo (cambian poco)
const { data: allSettings } = trpc.settings.getAll.useQuery(undefined, {
  staleTime: 1000 * 60 * 5, // 5 minutos
  gcTime: 1000 * 60 * 30,   // 30 minutos en cache
});
```

### 1.2 Prefetching de Rutas
**Mejora**: Precargar datos de `/empresas` cuando el usuario hace hover en el link.

```tsx
// En Navbar.tsx
const prefetchEmpresas = trpc.useUtils().settings.get.useQuery;

<Link 
  href="/empresas"
  onMouseEnter={() => {
    // Precargar settings que usa Empresas
    utils.settings.get.prefetch({ key: 'site_phone' });
    utils.settings.get.prefetch({ key: 'site_email' });
    utils.settings.get.prefetch({ key: 'site_hours' });
  }}
>
  Empresas
</Link>
```

### 1.3 Virtualización de Listas Largas
**Problema**: Si hay 500+ contactos, el DOM se vuelve lento.
**Solución**: Usar `@tanstack/react-virtual` para la tabla de contactos del admin.

### 1.4 Code Splitting por Página
**Estado actual**: `Empresas`, `Admin`, `LoginPage` ya usan `lazy()` ✅
**Mejora**: Agregar `preload` estratégico:

```tsx
// En App.tsx
const Empresas = lazy(() => import("./pages/Empresas"));
// Precargar cuando el usuario está en home y scroll cerca del CTA de empresas
```

### 1.5 Optimización de Imágenes
**Problema**: `GallerySection` y `Home` usan `<img>` sin `loading="lazy"` ni `srcset`.
**Solución**:
```tsx
<img 
  src={image.url}
  loading="lazy"
  decoding="async"
  srcSet={`${image.url}?w=400 400w, ${image.url}?w=800 800w`}
  sizes="(max-width: 768px) 100vw, 33vw"
  alt={image.caption}
/>
```

### 1.6 Service Worker para Offline
**Feature**: Agregar un SW básico que cachee assets estáticos y la home page.

---

## 2. UX/UI

### 2.1 Skeleton Loading States
**Problema**: El admin muestra spinner genérico mientras carga datos.
**Mejora**: Skeletons específicos por sección:

```tsx
// Skeleton para tabla de contactos
function ContactsTableSkeleton() {
  return (
    <div className="space-y-3">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex gap-4 p-4">
          <div className="w-32 h-4 bg-muted animate-pulse rounded" />
          <div className="w-48 h-4 bg-muted animate-pulse rounded" />
          <div className="w-24 h-4 bg-muted animate-pulse rounded" />
        </div>
      ))}
    </div>
  );
}
```

### 2.2 Toast de Confirmación para Acciones Destructivas
**Problema**: `confirm()` nativo del browser rompe el flujo visual.
**Mejora**: Usar un dialog de confirmación con estilo del sistema:

```tsx
// Reemplazar todos los confirm() por:
<AlertDialog>
  <AlertDialogTrigger>
    <Button variant="destructive" size="icon"><Trash2 /></Button>
  </AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>¿Eliminar contacto?</AlertDialogTitle>
      <AlertDialogDescription>
        Esta acción no se puede deshacer. Se eliminará a {contact.fullName}.
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Cancelar</AlertDialogCancel>
      <AlertDialogAction onClick={handleDelete} className="bg-destructive">
        Eliminar
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

### 2.3 Empty States Ilustrados
**Problema**: "No hay contactos registrados" es muy genérico.
**Mejora**: Empty states con ilustración y CTA:

```tsx
<div className="text-center py-20">
  <div className="w-24 h-24 bg-muted rounded-full mx-auto mb-4 flex items-center justify-center">
    <Inbox className="w-12 h-12 text-muted-foreground" />
  </div>
  <h3 className="text-lg font-semibold mb-2">No hay contactos aún</h3>
  <p className="text-muted-foreground mb-4">
    Los contactos aparecerán aquí cuando alguien complete el formulario.
  </p>
  <Button variant="outline" asChild>
    <a href="/" target="_blank">Ver el sitio</a>
  </Button>
</div>
```

### 2.4 Feedback Visual en Botones de Acción Rápida
**Problema**: Los botones de tel/WA/email en la tabla no dan feedback al clickear.
**Mejora**: Agregar tooltip y estado activo:

```tsx
// Ya implementado parcialmente, mejorar con:
<TooltipProvider>
  <Tooltip>
    <TooltipTrigger asChild>
      <a href={`tel:${phone}`} className="...">
        <Phone className="h-4 w-4" />
      </a>
    </TooltipTrigger>
    <TooltipContent>
      <p>Llamar a {contact.fullName}</p>
    </TooltipContent>
  </Tooltip>
</TooltipProvider>
```

### 2.5 Modo Oscuro Persistente
**Problema**: El ThemeContext existe pero no hay toggle visible en la UI pública.
**Feature**: Agregar un toggle de tema en el Navbar o Footer.

### 2.6 Animaciones de Entrada Más Suaves
**Mejora**: Usar `framer-motion` para animaciones de página completas:

```tsx
// En App.tsx - PageTransition mejorado
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  exit={{ opacity: 0, y: -20 }}
  transition={{ duration: 0.3, ease: "easeOut" }}
>
  {children}
</motion.div>
```

---

## 3. SEO & Accesibilidad

### 3.1 Meta Tags Dinámicos por Página
**Problema**: Solo `Home` y `Empresas` usan `<Helmet>`, pero no hay meta tags dinámicos.
**Mejora**: Crear un hook `usePageSEO`:

```tsx
// hooks/usePageSEO.ts
export function usePageSEO({
  title,
  description,
  ogImage = '/og-image.jpg',
  canonical,
}: SEOProps) {
  const fullTitle = `${title} | NewSwindon - Academia de Inglés`;
  
  return {
    title: fullTitle,
    meta: [
      { name: 'description', content: description },
      { property: 'og:title', content: fullTitle },
      { property: 'og:description', content: description },
      { property: 'og:image', content: ogImage },
      { rel: 'canonical', href: canonical },
    ],
  };
}
```

### 3.2 Breadcrumbs
**Feature**: Agregar breadcrumbs en `/empresas` y futuras páginas internas para mejor navegación y SEO.

### 3.3 ARIA Labels y Roles
**Problema**: Varios botones de acción en el admin no tienen `aria-label`.
**Mejora**: Agregar a todos los icon buttons:
```tsx
<button aria-label="Eliminar contacto de María González">
  <Trash2 />
</button>
```

### 3.4 Skip Link
**Feature**: Agregar "Skip to main content" para navegación por teclado:
```tsx
<a href="#main-content" className="sr-only focus:not-sr-only">
  Saltar al contenido principal
</a>
```

### 3.5 Focus Visible
**Problema**: El outline de focus puede ser invisible en algunos elementos.
**Mejora**: Agregar estilos globales:
```css
:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
```

### 3.6 Schema.org Adicional
**Feature**: Agregar schema para `Course` individual y `Review` de testimonios:
```json
{
  "@type": "Review",
  "reviewRating": { "@type": "Rating", "ratingValue": "5" },
  "author": { "@type": "Person", "name": "María González" },
  "reviewBody": "Excelente academia..."
}
```

---

## 4. Seguridad

### 4.1 Rate Limiting Más Estricto
**Problema**: El rate limiter global es muy permisivo.
**Mejora**: Diferenciar por endpoint:

```ts
// En server/_core/rateLimit.ts
export const contactRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 3, // máximo 3 contactos por IP
  message: 'Demasiados mensajes. Intentá más tarde.',
});

export const uploadRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 10, // máximo 10 uploads por IP
});
```

### 4.2 Validación de Archivos Subidos
**Problema**: El upload endpoint solo valida por extensión base64.
**Mejora**: Validar MIME type real y tamaño:

```ts
// En server/_core/index.ts - upload endpoint
const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
const maxSize = 5 * 1024 * 1024; // 5MB

if (!allowedTypes.includes(mimeType)) {
  return res.status(400).json({ error: 'Tipo de archivo no permitido' });
}
if (buffer.length > maxSize) {
  return res.status(400).json({ error: 'Archivo demasiado grande' });
}
```

### 4.3 Sanitización de HTML
**Problema**: Los contenidos editables via InlineEditable se guardan como HTML plano.
**Mejora**: Sanitizar con `DOMPurify` antes de guardar:

```ts
import DOMPurify from 'isomorphic-dompurify';

// En el router de content.update
const cleanValue = DOMPurify.sanitize(input.value, {
  ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'br'],
  ALLOWED_ATTR: ['href'],
});
```

### 4.4 CSRF Protection
**Feature**: Agregar tokens CSRF para el formulario de contacto (aunque con tRPC es menos crítico).

### 4.5 Headers de Seguridad Adicionales
**Mejora**: En `server/_core/index.ts`:
```ts
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
}));
```

---

## 5. Backend & Base de Datos

### 5.1 Índices en PostgreSQL
**Problema**: No hay índices explícitos en las tablas más consultadas.
**Mejora**: Agregar índices en `server/db.ts`:

```sql
-- En runMigrations()
CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(status);
CREATE INDEX IF NOT EXISTS idx_contacts_contact_type ON contacts("contactType");
CREATE INDEX IF NOT EXISTS idx_contacts_created_at ON contacts("createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments("appointmentDate");
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_testimonials_active ON testimonials("isActive") WHERE "isActive" = true;
CREATE INDEX IF NOT EXISTS idx_gallery_active ON gallery("isActive") WHERE "isActive" = true;
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs("userId");
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs("createdAt" DESC);
```

### 5.2 Paginación en el Admin
**Problema**: `getAllContacts()` y `getAllAppointments()` traen TODOS los registros.
**Mejora**: Agregar paginación:

```ts
// En server/db.ts
export async function getAllContacts(
  filters?: {...},
  pagination?: { page: number; limit: number }
) {
  const limit = pagination?.limit ?? 50;
  const offset = ((pagination?.page ?? 1) - 1) * limit;
  
  return runQuery(async (db) => {
    let query = db.select().from(contacts);
    // ... filtros ...
    return query.orderBy(desc(contacts.createdAt)).limit(limit).offset(offset);
  });
}

// Y un count para la paginación
export async function getContactsCount(filters?: {...}) {
  return runQuery(async (db) => {
    const result = await db.select({ count: sql<number>`count(*)` }).from(contacts);
    return result[0].count;
  });
}
```

### 5.3 Soft Delete
**Feature**: En vez de `DELETE` físico, agregar `deletedAt`:
```ts
// En schema.ts
export const contacts = pgTable("contacts", {
  // ... campos existentes ...
  deletedAt: timestamp("deletedAt"), // null = activo
});
```

### 5.4 Transactions para Operaciones Compuestas
**Problema**: Si falla el email después de crear un contacto, queda inconsistente.
**Mejora**: Usar transacciones de Drizzle:

```ts
// En routers.ts - contacts.submit
await db.transaction(async (tx) => {
  const contact = await tx.insert(contacts).values(cleanInput).returning();
  await tx.insert(auditLogs).values({
    action: 'CREATE_CONTACT',
    entityType: 'contact',
    entityId: contact[0].id,
  });
});
```

### 5.5 Backup Automático de Base de Datos
**Feature**: Script de backup diario para Railway PostgreSQL:
```bash
# scripts/backup-db.sh
pg_dump $DATABASE_URL > backup-$(date +%Y%m%d).sql
```

---

## 6. Features Nuevos de Valor

### 6.1 Calendario de Disponibilidad Visual
**Feature**: En el formulario de contacto, mostrar un calendario con los horarios disponibles para entrevistas de nivel (integrado con las citas existentes).

### 6.2 Notificaciones Push
**Feature**: Notificar al admin por email cuando llega un contacto nuevo (ya parcialmente implementado, mejorar con templates HTML ricos).

### 6.3 Dashboard de Métricas en Tiempo Real
**Feature**: Gráficos más avanzados en el admin:
- Tasa de conversión (visitas → contactos)
- Funnel de estados de contactos
- Comparativa mensual/anual
- Mapa de calor de horarios de contacto

### 6.4 Exportar a Excel (no solo CSV)
**Feature**: Usar `xlsx` para exportar con múltiples hojas (Contactos, Reservas, Métricas).

### 6.5 Sistema de Tags/Labels para Contactos
**Feature**: Permitir etiquetar contactos ("urgente", "empresa-grande", "cambridge", etc.) para mejor organización.

### 6.6 Autoresponder Inteligente
**Feature**: Si un contacto llega fuera de horario, enviar email automático: "Recibimos tu mensaje, te contactaremos mañana a las 9hs."

### 6.7 Página de Blog/Noticias
**Feature**: CMS simple para publicar artículos sobre inglés, tips de estudio, fechas de exámenes Cambridge. Mejora SEO masivamente.

### 6.8 Sistema de Referidos
**Feature**: "Recomendá NewSwindon y ganá un mes gratis". Track de referidos con código único.

### 6.9 Integración con Google Calendar (Frontend)
**Feature**: Botón "Agregar a mi Google Calendar" en el email de confirmación de cita.

### 6.10 Chatbot Mejorado
**Feature**: Historial de conversaciones del chatbot guardado en DB para análisis de intenciones.

### 6.11 Página de Precios Transparente
**Feature**: Tabla de precios editable desde el admin. Muy solicitado por usuarios.

### 6.12 Galería con Lightbox
**Feature**: Al hacer click en una imagen de la galería, abrir lightbox con navegación.

---

## 7. Calidad de Código & DevOps

### 7.1 Tests Automatizados
**Prioridad alta**: El proyecto no tiene tests. Mínimo necesario:

```ts
// server/routers.test.ts
import { appRouter } from './routers';

describe('contacts router', () => {
  it('should create a contact', async () => {
    const caller = appRouter.createCaller({...});
    const result = await caller.contacts.submit({
      fullName: 'Test User',
      email: 'test@example.com',
      contactType: 'individual',
    });
    expect(result.success).toBe(true);
  });
});
```

### 7.2 GitHub Actions CI/CD
**Feature**: Pipeline que corra `tsc`, `vitest` y `build` en cada PR:

```yaml
# .github/workflows/ci.yml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm run check
      - run: pnpm test
      - run: pnpm run build
```

### 7.3 ESLint + Prettier Estricto
**Mejora**: Agregar reglas de ESLint para:
- No usar `any`
- Importar React explícitamente
- Ordenar imports
- No dejar `console.log` en producción

### 7.4 Monitoreo de Errores
**Feature**: Integrar Sentry para trackear errores en producción:
```ts
// En client
import * as Sentry from '@sentry/react';
Sentry.init({ dsn: ENV.SENTRY_DSN });

// En server
Sentry.init({ dsn: ENV.SENTRY_DSN });
app.use(Sentry.Handlers.requestHandler());
```

### 7.5 Logging Estructurado
**Mejora**: Reemplazar `console.log` por `pino`:
```ts
import pino from 'pino';
const logger = pino({ level: ENV.isProduction ? 'warn' : 'debug' });
logger.info({ contactId: 123 }, 'Contact created');
```

### 7.6 Documentación de API
**Feature**: Generar docs automáticas de tRPC con `trpc-openapi` o al menos un `API.md`.

### 7.7 Health Check Endpoint
**Feature**: Endpoint `/api/health` que verifique DB, email, y LLM:
```ts
app.get('/api/health', async (req, res) => {
  const dbHealthy = await checkDbConnection();
  const emailHealthy = !!getTransporter();
  res.json({
    status: dbHealthy && emailHealthy ? 'ok' : 'degraded',
    services: { db: dbHealthy, email: emailHealthy },
    timestamp: new Date().toISOString(),
  });
});
```

---

## Priorización Recomendada

### 🔴 Alta Prioridad (Impacto inmediato)
1. **Índices en PostgreSQL** - Mejora performance drásticamente
2. **Paginación en admin** - Evita crash con muchos datos
3. **Tests básicos** - Previene regresiones
4. **Sanitización de inputs** - Seguridad
5. **Rate limiting por endpoint** - Protección

### 🟡 Media Prioridad (Mejora UX)
6. **Skeleton loading states**
7. **Empty states ilustrados**
8. **Confirm dialogs en vez de confirm()**
9. **Prefetching de rutas**
10. **Meta tags dinámicos**

### 🟢 Baja Prioridad (Features nuevos)
11. Blog/Noticias
12. Sistema de referidos
13. Calendario visual
14. Exportar a Excel
15. Monitoreo con Sentry

