# Plan de Implementación - Fixes NewSwindon

## Pasos completados:

- [x] **1.** `server/routers.ts` - Fix validaciones Zod: bajar `content.min(10)` a `min(5)` en testimonios; agregar mensajes en español a todos los `.min()`.
- [x] **2.** `client/src/pages/Admin.tsx` - Validación visual frontend para Testimonios y FAQ (longitud mínima).
- [x] **3.** `client/src/index.css` - Definir clase `.icon-container` faltante con estilos consistentes y animación hover.
- [x] **4.** `client/src/pages/Home.tsx` - Iconos de contacto ahora usan `.icon-container` con hover suave.
- [x] **5.** `client/src/pages/Empresas.tsx` - Iconos de contacto corporativo con hover suave.
- [x] **6.** `client/public/robots.txt` - Reorganizado: `Disallow` primero, luego `Allow`; agregado `Host:`.
- [x] **7.** `client/public/sitemap.xml` - Fechas actualizadas a 2025-01-28, prioridades ajustadas.
- [x] **8.** `client/index.html` - Agregados metas SEO faltantes: PWA, apple-mobile-web-app, dns-prefetch, manifest.
- [x] **9.** `client/public/manifest.json` - Creado manifest web app para mejorar descubrimiento móvil.
- [x] **10.** `client/src/components/ContactForm.tsx` - Sincronizadas validaciones Zod con el servidor (max lengths, mensajes en español).
- [x] **11.** `client/src/components/ImageUpload.tsx` - Reescrito con async FileReader, manejo de errores, preview funcional.
- [x
