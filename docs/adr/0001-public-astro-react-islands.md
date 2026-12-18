# ADR 0001: Astro SSR para landings y React islands para interacción

- **Estado:** Aceptada
- **Fecha:** 2026-08-22
- **Decisores:** Equipo NewSwindon

## Contexto

Las landings públicas necesitaban SSR, metadata canónica, buen rendimiento y una experiencia visual estable, mientras que formulario, mapa, chatbot, galería, testimonios y navegación requieren estado de navegador. El panel administrativo ya depende de React, tRPC y React Query.

## Decisión

Se usa Astro SSR para `/` y `/empresas`, con React islands pequeñas para interacciones puntuales. Express sigue siendo el bootstrap y fallback de la API/panel. Se mantiene un fallback React legacy para casos en los que el artefacto Astro no esté disponible durante desarrollo o recuperación.

## Consecuencias

La primera respuesta pública puede contener HTML y metadata sin esperar hidratación. Cada island puede tener su propio runtime y QueryClient, por lo que no se debe asumir estado compartido entre islas. La navegación pública usa un hook compatible con Astro y ESLint protege las reglas de hooks.

No se incorpora blog, CMS editorial, recursos de blog ni rutas de reservas. Cualquier futura necesidad que cambie estos límites debe ser una decisión independiente, con alcance, datos y pruebas propios.
