er # TODO — Quinta Pasada: Livianizar, Visualizar, Corregir Contraste y Compactar

## FASE 1 — DESCONGESTIONAR LA SECCIÓN DE IMPLEMENTACIÓN (Empresas.tsx)
- [x] Simplificar bloque introductorio de ProcessSection (título más corto, sin párrafo redundante)
- [x] Eliminar bloque de bullets superior redundante
- [x] Compactar los 4 pasos: de 6 elementos a 3 (icono, título, resultado)
- [x] Crear nuevo estilo visual tipo "nota editorial" con fondos pastel y bordes asimétricos

## FASE 2 — EXPANDIR LENGUAJE VISUAL QUE FUNCIONA
- [x] Aplicar criterio visual de "¿Por qué elegirnos?" (Home) a ProcessSection (Empresas): fondos pastel, bordes asimétricos, menos rigidez
- [x] Revisar otras secciones de Empresas para más aire y menos rigidez (WhyChooseUs, ContactSection)

## FASE 3 — CORREGIR CONTRASTE GLOBAL
- [x] Footer.tsx: subir opacidad de textos blancos (62→80, 68→85, 76→85, 80→90)
- [x] Verificar text-muted-foreground en index.css: #35485f sobre blanco = 7.5:1 ✓
- [x] Verificar secciones azules, overlays, tarjetas: todos con contraste real

## FASE 4 — COMPACTAR BLOQUES GIGANTES
- [x] Empresas.tsx: quitar h-full de shells, reducir padding (p-5→p-4)
- [x] Home.tsx: reducir min-h-[320px]→260px, quitar h-full, reducir padding
- [x] Home.tsx: reducir padding vertical de EmpresasCTA (py-10→py-8)

## ARCHIVOS EDITADOS
1. `client/src/pages/Empresas.tsx` — ProcessSection overhaul + compactación general
2. `client/src/pages/Home.tsx` — Compactación de AcademicStory, ContactSection, EmpresasCTA
3. `client/src/components/Footer.tsx` — Contraste: opacidades aumentadas

## VERIFICACIÓN FINAL
- [ ] Build sin errores
- [ ] Contraste verificado visualmente
- [ ] Secciones no se ven infladas

## FASE 1 — DESCONGESTIONAR LA SECCIÓN DE IMPLEMENTACIÓN (Empresas.tsx)
- [ ] Simplificar bloque introductorio de ProcessSection (menos texto, más directo)
- [ ] Eliminar bloque de bullets superior redundante
- [ ] Compactar los 4 pasos: menos elementos por tarjeta, más visual, menos explicado
- [ ] Crear nuevo estilo visual tipo "nota editorial" para los pasos

## FASE 2 — EXPANDIR LENGUAJE VISUAL QUE FUNCIONA
- [ ] Aplicar criterio visual de "¿Por qué elegirnos?" (Home) a ProcessSection (Empresas)
- [ ] Revisar otras secciones de Empresas para más aire y menos rigidez
- [ ] Revisar Home: BenefitsSection, AcademicStorySection para aplicar mismo criterio

## FASE 3 — CORREGIR CONTRASTE GLOBAL
- [ ] Footer.tsx: subir opacidad de textos blancos (62→80, 68→85, 76→85)
- [ ] ContactForm.tsx: verificar text-muted-foreground tenga contraste suficiente
- [ ] Revisar globales en index.css: text-muted-foreground, text-slate-500
- [ ] Verificar secciones azules, overlays, tarjetas, títulos, botones

## FASE 4 — COMPACTAR BLOQUES GIGANTES
- [ ] Empresas.tsx: quitar h-full de shells, reducir padding vertical
- [ ] Home.tsx: reducir min-h-[320px], quitar h-full, reducir padding
- [ ] index.css: crear variantes compactas de utilidades si es necesario
- [ ] Revisar todos los page-band py-10 md:py-12 → ajustar donde haya poco contenido

## ARCHIVOS A EDITAR
1. `client/src/pages/Empresas.tsx`
2. `client/src/pages/Home.tsx`
3. `client/src/index.css`
4. `client/src/components/Footer.tsx`
5. `client/src/components/ContactForm.tsx`

## VERIFICACIÓN FINAL
- [ ] Build sin errores
- [ ] Contraste verificado visualmente
- [ ] Secciones no se ven infladas

