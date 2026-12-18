# TODO - Correcciones Post-Revisión

## Errores Críticos
- [x] 1. `server/_core/email.ts` - Arreglar `__dirname` para ESM (usar `import.meta.url`)
- [x] 2. `server/_core/index.ts` - Arreglar ruta de uploads (usar `client/public/uploads`)
- [x] 3. `server/db.ts` - `updateGalleryImage` debe actualizar `updatedAt`
- [x] 4. `client/src/pages/Admin.tsx` - Arreglar invalidaciones de caché (contacts/appointments invalidaban testimonials)
- [x] 5. `server/routers.ts` - Seguridad: solo super_admin puede crear/eliminar super_admins
- [x] 6. `server/routers.ts` - Eliminar rutas de appointments/calendar (funcionalidad inútil)
- [x] 7. `server/_core/index.ts` - Eliminar setInterval de recordatorios y uso de reminders
- [x] 8. `client/src/index.css` - Eliminar `.flex` que sobrescribe Tailwind
- [x] 9. `client/src/components/InlineEditable.tsx` - Arreglar `<span>` envolviendo elementos de bloque
- [x] 10. Eliminar archivo duplicado `drizzle/schema.ts.new`
- [x] 11. `server/reminders.ts` - Corregir status "pendiente" → "confirmada" (aunque quedará sin uso)
- [x] 12. `client/src/pages/Admin.tsx` - Eliminar componente AppointmentsManagement y navegación
- [x] 13. Verificar Testimonios y Galería funcionen correctamente

