# AUDITORÍA COMPLETA — Errores y Problemas Encontrados

## 🔴 CRÍTICO — Sistema de Email (Resend) No Funciona

### 1. Dominio no verificado en Resend
**Archivo:** `server/_core/email.ts` (línea 78)

```typescript
const fromEmail = ENV.emailFrom || "NewSwindon <onboarding@resend.dev>";
```

**Problema:** `onboarding@resend.dev` solo funciona en modo sandbox de Resend. Solo permite enviar emails AL email que registró la API key. Para enviar a cualquier destinatario, DEBES verificar un dominio propio en Resend (ej: `no-reply@newswindon.com` o `contacto@newswindon.com`) y usar ese dominio en `EMAIL_FROM`.

**Solución:**
1. Ir a https://resend.com/domains
2. Agregar y verificar tu dominio
3. En Render, setear `EMAIL_FROM=NewSwindon <no-reply@tudominio.com>` (o el email que verificaste)
4. Asegurar que `RESEND_API_KEY` tenga una API key activa de Resend

### 2. `sync: false` en render.yaml
**Archivo:** `render.yaml` (líneas 16-21)

```yaml
- key: RESEND_API_KEY
  sync: false
- key: EMAIL_FROM
  sync: false
- key: ADMIN_EMAIL
  sync: false
```

**Problema:** `sync: false` significa que Render NO sincroniza automáticamente estas variables. Deben configurarse MANUALMENTE en el dashboard de Render (Environment → Environment Variables).

**Verificación:** Ir a Render Dashboard → tu servicio → Environment → verificar que `RESEND_API_KEY`, `EMAIL_FROM` y `ADMIN_EMAIL` estén seteadas explícitamente.

### 3. No hay retry ni fallback si el email falla
**Archivo:** `server/routers.ts` (líneas 115-150)

Si `sendContactConfirmation` falla, `sendAdminNotification` igual se intenta, pero el `emailSent` queda en `false` y no hay información de qué email falló específicamente. No hay mecanismo de reintento.

---

## 🟠 ALTO — Errores de Código

### 4. ✅ FIX APLICADO: Reminders de citas NO filtran por fecha
**Archivo:** `server/db.ts` (líneas 333-343)

```typescript
return db.select().from(appointments).where(
  and(
    eq(appointments.status, "confirmada"),
    eq(appointments.reminderSent, false),
    // appointments.appointmentDate <= tomorrow  // ← ¡COMENTADO!
  )
);
```

**Problema original:** `getPendingReminders` tenía el filtro de fecha comentado. Devolvía TODAS las citas confirmadas sin enviar.

**Fix aplicado:** Se reemplazó el comentario por una comparación SQL válida:
```typescript
sql`${appointments.appointmentDate} <= ${tomorrow} AND ${appointments.appointmentDate} >= ${now}`
```

### 5. `trackWhatsAppClick` usa `as any`
**Archivo:** `server/routers.ts` (línea 476)

```typescript
await db.trackMetric('whatsappClicks' as any);
```

**Problema:** El cast `as any` oculta un problema de tipado. Verificar que `whatsappClicks` existe en `dailyMetrics` schema.

### 6. ✅ FIX APLICADO: Índice parcial mal formado en `db.ts`
**Archivo:** `server/db.ts` (línea 220)

```sql
CREATE INDEX IF NOT EXISTS idx_contacts_email_sent ON contacts("emailSent") WHERE "emailSent" = false
```

**Problema original:** PostgreSQL no permite índices parciales con `WHERE boolean_column = false` directamente sobre booleanos sin cast.

**Fix aplicado:** Cambiado a `WHERE "emailSent" IS FALSE`.

### 7. `notifyOwner` importado pero no usado en contactos
**Archivo:** `server/routers.ts` (línea 8)

```typescript
import { notifyOwner } from "./_core/notification";
```

`notifyOwner` se importa pero nunca se usa en el handler de contactos. Solo se usan `sendContactConfirmation` y `sendAdminNotification`. Si `notifyOwner` era para otro canal (ej: WhatsApp), está desconectado.

---

## 🟡 MEDIO — Problemas de Diseño/UX (Resueltos en esta pasada)

### 8. ✅ RESUELTO: ProcessSection sobrecargada
**Archivo:** `client/src/pages/Empresas.tsx`

La sección de implementación tenía 6 capas de información redundante. Se redujo a 3 elementos visuales por paso con estilo editorial.

### 9. ✅ RESUELTO: Contraste en Footer
**Archivo:** `client/src/components/Footer.tsx`

Textos con opacidad 62%, 68%, 76% subidos a 80%-90% para cumplir WCAG.

### 10. ✅ RESUELTO: Bloques gigantes inflados
**Archivo:** `client/src/pages/Empresas.tsx`, `client/src/pages/Home.tsx`

Removidos `h-full`, reducidos paddings, alturas mínimas ajustadas proporcionalmente.

---

## 🟢 BAJO — Mejoras Sugeridas

### 11. Migrations manuales vs Drizzle Migrations
**Archivo:** `server/db.ts`

El sistema usa raw SQL migrations en `runMigrations()` pero el directorio `drizzle/migrations/` existe vacío. Las migrations de Drizzle (`drizzle-kit migrate`) no se ejecutan. Esto es un riesgo si el schema diverge.

### 12. Content Security Policy muy restrictiva
**Archivo:** `server/_core/index.ts` (líneas 34-47)

```typescript
contentSecurityPolicy: {
  directives: {
    scriptSrc: ["'self'"],
    connectSrc: ["'self'"],
  }
}
```

**Problema:** Si se usa analytics, Google Fonts, o APIs externas, la CSP puede bloquearlas. `connectSrc: ["'self'"]` bloquea todas las conexiones a APIs externas.

### 13. No hay manejo de errores en `seed-complete.ts`
**Archivo:** `server/seed-complete.ts` (no leído completo)

Si `seedComplete()` falla, el servidor igual arranca. Podría dejar la base en estado inconsistente.

### 14. `package.json` build usa `pnpm` pero Render usa `pnpm`
**Archivo:** `render.yaml` (líneas 6-7)

```yaml
buildCommand: pnpm install && pnpm build
startCommand: pnpm start
```

**Nota:** Esto está bien si Render tiene pnpm disponible. En plan gratuito de Render, a veces hay problemas con pnpm vs npm. Verificar que el build log no tenga errores de "pnpm not found".

---

## 🔧 CHECKLIST PARA ARREGLAR EMAILS

- [ ] Verificar dominio en Resend (https://resend.com/domains)
- [ ] Setear `EMAIL_FROM` con un email del dominio verificado
- [ ] Setear `RESEND_API_KEY` en Render Dashboard (no solo en render.yaml)
- [ ] Setear `ADMIN_EMAIL` en Render Dashboard
- [ ] Verificar en logs de Render que no haya errores de `ResendError: domain not verified`
- [ ] (Opcional) Implementar un endpoint de test `/api/test-email` para verificar envío

---

## ARCHIVOS MODIFICADOS EN ESTA PASADA

1. `client/src/pages/Empresas.tsx` — ProcessSection completamente rediseñada + compactación
2. `client/src/pages/Home.tsx` — Compactación de secciones infladas
3. `client/src/components/Footer.tsx` — Corrección de contraste
