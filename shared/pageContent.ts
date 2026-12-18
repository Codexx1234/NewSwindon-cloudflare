export const PAGE_SLUGS = ["home", "empresas"] as const;
export type PageSlug = (typeof PAGE_SLUGS)[number];

export const PAGE_COMPONENT_TYPES = [
  "text",
  "image",
  "section",
  "button",
] as const;
export type PageComponentType = (typeof PAGE_COMPONENT_TYPES)[number];

export type PageComponentProperties = Record<string, unknown>;

export interface PageContentSeed {
  pageSlug: PageSlug;
  componentId: string;
  componentType: PageComponentType;
  section: string;
  label: string;
  sortOrder: number;
  properties: PageComponentProperties;
}

export interface PublicPageComponent {
  componentId: string;
  componentType: PageComponentType;
  section: string;
  label: string;
  sortOrder: number;
  properties: PageComponentProperties;
  isVisible: boolean;
}

export interface PageContentLookupItem {
  componentId: string;
  properties: PageComponentProperties;
  isVisible?: boolean;
}

const text = (
  value: string,
  options: Partial<{
    tag: "p" | "h1" | "h2" | "h3" | "span";
    fontSize: number;
    fontWeight: "normal" | "medium" | "semibold" | "bold" | "black";
    color: string;
    align: "left" | "center" | "right";
    lineHeight: number;
  }> = {}
): PageComponentProperties => ({
  text: value,
  tag: options.tag ?? "p",
  fontSize: options.fontSize,
  fontWeight: options.fontWeight,
  color: options.color,
  align: options.align ?? "left",
  lineHeight: options.lineHeight,
});

const image = (
  imageUrl: string,
  imageAlt: string,
  options: Partial<{
    width: number;
    height: number;
    objectFit: "cover" | "contain";
    loading: "lazy" | "eager";
  }> = {}
): PageComponentProperties => ({
  imageUrl,
  imageAlt,
  width: options.width ?? 100,
  height: options.height,
  objectFit: options.objectFit ?? "cover",
  loading: options.loading ?? "lazy",
});

const button = (
  label: string,
  href: string,
  variant: "coral" | "pink" | "light" | "outline"
): PageComponentProperties => ({
  label,
  href,
  variant,
});

const section = (
  backgroundColor = "",
  options: Partial<{
    paddingTop: number;
    paddingBottom: number;
    radius: number;
  }> = {}
): PageComponentProperties => ({
  backgroundColor,
  paddingTop: options.paddingTop,
  paddingBottom: options.paddingBottom,
  radius: options.radius,
});

const seed = (
  pageSlug: PageSlug,
  componentId: string,
  componentType: PageComponentType,
  sectionName: string,
  label: string,
  sortOrder: number,
  properties: PageComponentProperties
): PageContentSeed => ({
  pageSlug,
  componentId,
  componentType,
  section: sectionName,
  label,
  sortOrder,
  properties,
});

export const PAGE_COMPONENT_SEEDS: readonly PageContentSeed[] = [
  seed("home", "home.hero.section", "section", "hero", "Hero", 10, section()),
  seed(
    "home",
    "home.hero.eyebrow",
    "text",
    "hero",
    "Antetítulo del hero",
    20,
    text("Instituto de inglés en Carapachay", { tag: "span" })
  ),
  seed(
    "home",
    "home.hero.title",
    "text",
    "hero",
    "Título principal",
    30,
    text("Inglés que acompaña cada etapa.", {
      tag: "h1",
      fontWeight: "black",
      fontSize: 64,
    })
  ),
  seed(
    "home",
    "home.hero.description",
    "text",
    "hero",
    "Descripción principal",
    40,
    text(
      "Una propuesta clara para cada etapa: aprender, rendir, trabajar y comunicarse mejor con el acompañamiento de docentes que conocen tu recorrido.",
      { fontSize: 20, color: "#eff6ff", lineHeight: 2 }
    )
  ),
  seed(
    "home",
    "home.hero.primaryCta",
    "button",
    "hero",
    "Botón principal",
    50,
    button("Quiero asesoramiento", "#contacto", "coral")
  ),
  seed(
    "home",
    "home.hero.secondaryCta",
    "button",
    "hero",
    "Botón secundario",
    60,
    button("Ver programas", "#cursos", "outline")
  ),
  seed(
    "home",
    "home.hero.image",
    "image",
    "hero",
    "Imagen principal",
    70,
    image(
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1400&q=82",
      "Estudiantes colaborando en una clase de inglés",
      { width: 100, height: 900, loading: "eager" }
    )
  ),
  seed(
    "home",
    "home.hero.noteTitle",
    "text",
    "hero",
    "Nota del hero",
    80,
    text("Nuestra experiencia", { tag: "span", fontSize: 12 })
  ),
  seed(
    "home",
    "home.hero.noteValue",
    "text",
    "hero",
    "Dato destacado",
    90,
    text("35+ años", { tag: "span", fontSize: 32, fontWeight: "bold" })
  ),
  seed(
    "home",
    "home.hero.noteDescription",
    "text",
    "hero",
    "Descripción del dato",
    100,
    text("acompañando trayectorias con criterio académico y cercanía.")
  ),
  ...[
    ["01", "Desde los 3 años"],
    ["02", "Grupos pequeños"],
    ["03", "Objetivos visibles"],
  ].map(([number, value], index) =>
    seed(
      "home",
      `home.hero.check.${number}`,
      "text",
      "hero",
      `Check del hero ${number}`,
      102 + index,
      text(value, { tag: "span" })
    )
  ),
  seed(
    "home",
    "home.stats.experience",
    "text",
    "stats",
    "Estadística de experiencia",
    110,
    text("35+|años acompañando trayectorias")
  ),
  seed(
    "home",
    "home.stats.students",
    "text",
    "stats",
    "Estadística de estudiantes",
    120,
    text("1000+|estudiantes formados")
  ),
  seed(
    "home",
    "home.stats.organizations",
    "text",
    "stats",
    "Estadística de organizaciones",
    130,
    text("50+|organizaciones capacitadas")
  ),
  seed(
    "home",
    "home.courses.section",
    "section",
    "cursos",
    "Sección programas",
    140,
    section()
  ),
  seed(
    "home",
    "home.courses.eyebrow",
    "text",
    "cursos",
    "Antetítulo de programas",
    150,
    text("Programas", { tag: "span" })
  ),
  seed(
    "home",
    "home.courses.title",
    "text",
    "cursos",
    "Título de programas",
    160,
    text("Elegí el recorrido que mejor acompaña tu objetivo.", { tag: "h2" })
  ),
  seed(
    "home",
    "home.courses.description",
    "text",
    "cursos",
    "Descripción de programas",
    170,
    text(
      "Reordenamos la propuesta para que sea más simple identificar por dónde empezar, qué curso te conviene y qué recorrido tiene más sentido para vos."
    )
  ),
  seed(
    "home",
    "home.stats.section",
    "section",
    "stats",
    "Sección estadísticas",
    105,
    section()
  ),
  ...[
    [
      "01",
      "Inglés para niños",
      "Inglés para niños y adolescentes con clases cercanas, dinámicas y grupos reducidos.",
    ],
    [
      "02",
      "Base sólida",
      "Cursos de inglés general por nivel para estudiar, viajar y comunicarse con más seguridad.",
    ],
    [
      "03",
      "Fluidez real",
      "Conversación para ampliar vocabulario, perder el miedo y responder con naturalidad.",
    ],
    [
      "04",
      "Exámenes Cambridge",
      "Preparación con simulacros, devoluciones y una estrategia clara para rendir.",
    ],
    [
      "05",
      "Formación académica",
      "Acompañamiento para profesorados, traductorados, carreras y objetivos profesionales.",
    ],
    [
      "06",
      "Inglés para trabajo",
      "Programas a medida para reuniones, clientes, presentaciones y equipos.",
    ],
  ].flatMap(([number, title, description], index) => [
    seed(
      "home",
      `home.courses.${number}.title`,
      "text",
      "cursos",
      `Programa ${number}: título`,
      171 + index * 4,
      text(title, { tag: "h3" })
    ),
    seed(
      "home",
      `home.courses.${number}.description`,
      "text",
      "cursos",
      `Programa ${number}: descripción`,
      172 + index * 4,
      text(description)
    ),
    seed(
      "home",
      `home.courses.${number}.button`,
      "button",
      "cursos",
      `Programa ${number}: botón`,
      173 + index * 4,
      button("Consultar programa", "#contacto", "outline")
    ),
  ]),
  seed(
    "home",
    "home.about.section",
    "section",
    "nosotros",
    "Sección propuesta",
    175,
    section()
  ),
  seed(
    "home",
    "home.about.image",
    "image",
    "nosotros",
    "Imagen de propuesta",
    176,
    image(
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=82",
      "Clase de inglés con trabajo colaborativo",
      { width: 100, height: 800, loading: "lazy" }
    )
  ),
  ...[
    [
      "01",
      "Seguimiento que ordena el avance",
      "Cada etapa tiene objetivos visibles, práctica sostenida y devoluciones útiles.",
    ],
    [
      "02",
      "Metodología comunicativa",
      "El idioma se trabaja para usarlo con contexto, no para repetir estructuras.",
    ],
    [
      "03",
      "Trayectos con metas concretas",
      "Exámenes, carreras o inglés laboral con el mismo criterio académico.",
    ],
  ].flatMap(([number, title, description], index) => [
    seed(
      "home",
      `home.about.pillar.${number}.title`,
      "text",
      "nosotros",
      `Pilar ${number}: título`,
      202 + index * 2,
      text(title, { tag: "h3" })
    ),
    seed(
      "home",
      `home.about.pillar.${number}.description`,
      "text",
      "nosotros",
      `Pilar ${number}: descripción`,
      203 + index * 2,
      text(description)
    ),
  ]),
  seed(
    "home",
    "home.benefits.section",
    "section",
    "beneficios",
    "Sección beneficios",
    215,
    section()
  ),
  ...[
    [
      "01",
      "Evaluación inicial",
      "Empezás con una orientación concreta sobre tu nivel, etapa y objetivo.",
    ],
    [
      "02",
      "Grupos reducidos",
      "Cada clase deja espacio real para participar, preguntar y practicar.",
    ],
    [
      "03",
      "Seguimiento docente",
      "Recibís devoluciones útiles para saber cómo avanzar y qué reforzar.",
    ],
    [
      "04",
      "Horarios flexibles",
      "Encontrás opciones de mañana, tarde y noche para sostener la cursada.",
    ],
  ].flatMap(([number, title, description], index) => [
    seed(
      "home",
      `home.benefits.${number}.title`,
      "text",
      "beneficios",
      `Beneficio ${number}: título`,
      232 + index * 2,
      text(title, { tag: "h3" })
    ),
    seed(
      "home",
      `home.benefits.${number}.description`,
      "text",
      "beneficios",
      `Beneficio ${number}: descripción`,
      233 + index * 2,
      text(description)
    ),
  ]),
  seed(
    "home",
    "home.tools.section",
    "section",
    "herramientas",
    "Sección herramientas",
    250,
    section()
  ),
  seed(
    "home",
    "home.tools.eyebrow",
    "text",
    "herramientas",
    "Antetítulo de herramientas",
    251,
    text("Una experiencia completa", { tag: "span" })
  ),
  seed(
    "home",
    "home.tools.title",
    "text",
    "herramientas",
    "Título de herramientas",
    252,
    text("Herramientas que hacen más fácil seguir aprendiendo.", { tag: "h2" })
  ),
  seed(
    "home",
    "home.tools.description",
    "text",
    "herramientas",
    "Descripción de herramientas",
    253,
    text(
      "Combinamos experiencia docente, seguimiento real y recursos útiles para que el aprendizaje tenga continuidad dentro y fuera del aula."
    )
  ),
  ...[
    [
      "01",
      "Viajes de estudio",
      "Experiencias que conectan el idioma con situaciones reales y memorables.",
    ],
    [
      "02",
      "Aulas modernas",
      "Espacios preparados para trabajar con foco, ritmo y participación real.",
    ],
    [
      "03",
      "Campus virtual",
      "Recursos digitales para seguir practicando entre clases sin perder continuidad.",
    ],
    [
      "04",
      "Seguimiento real",
      "Devoluciones claras para saber cómo avanzar y qué reforzar en cada etapa.",
    ],
  ].flatMap(([number, title, description], index) => [
    seed(
      "home",
      `home.tools.${number}.title`,
      "text",
      "herramientas",
      `Herramienta ${number}: título`,
      254 + index * 2,
      text(title, { tag: "h3" })
    ),
    seed(
      "home",
      `home.tools.${number}.description`,
      "text",
      "herramientas",
      `Herramienta ${number}: descripción`,
      255 + index * 2,
      text(description)
    ),
  ]),
  seed(
    "home",
    "home.company.section",
    "section",
    "empresas",
    "Sección corporativa",
    272,
    section()
  ),
  seed(
    "home",
    "home.company.image",
    "image",
    "empresas",
    "Imagen corporativa",
    275,
    image(
      "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=82",
      "Equipo profesional en una capacitación",
      { width: 100, height: 800, loading: "lazy" }
    )
  ),
  seed(
    "home",
    "home.gallery.section",
    "section",
    "galería",
    "Sección galería",
    278,
    section()
  ),
  seed(
    "home",
    "home.testimonials.section",
    "section",
    "testimonios",
    "Sección testimonios",
    278,
    section()
  ),
  seed(
    "home",
    "home.contact.section",
    "section",
    "contacto",
    "Sección contacto",
    279,
    section()
  ),
  seed(
    "home",
    "home.about.eyebrow",
    "text",
    "nosotros",
    "Antetítulo de propuesta",
    180,
    text("Nuestra propuesta", { tag: "span" })
  ),
  seed(
    "home",
    "home.about.title",
    "text",
    "nosotros",
    "Título de propuesta",
    190,
    text("Un método cercano para que el avance se note.", { tag: "h2" })
  ),
  seed(
    "home",
    "home.about.lead",
    "text",
    "nosotros",
    "Descripción de propuesta",
    200,
    text(
      "En NewSwindon el inglés se trabaja con criterio académico y una mirada muy concreta sobre lo que cada estudiante necesita resolver."
    )
  ),
  seed(
    "home",
    "home.benefits.eyebrow",
    "text",
    "beneficios",
    "Antetítulo de beneficios",
    210,
    text("Elegir bien", { tag: "span" })
  ),
  seed(
    "home",
    "home.benefits.title",
    "text",
    "beneficios",
    "Título de beneficios",
    220,
    text("Condiciones claras para sostener la cursada.", { tag: "h2" })
  ),
  seed(
    "home",
    "home.benefits.description",
    "text",
    "beneficios",
    "Descripción de beneficios",
    230,
    text(
      "La experiencia mejora cuando inscribirte, organizar horarios y seguir el ritmo es simple desde el inicio."
    )
  ),
  seed(
    "home",
    "home.company.eyebrow",
    "text",
    "empresas",
    "Antetítulo corporativo",
    240,
    text("Para organizaciones", { tag: "span" })
  ),
  seed(
    "home",
    "home.company.title",
    "text",
    "empresas",
    "Título corporativo",
    250,
    text("Inglés para equipos que necesitan resolver mejor.", { tag: "h2" })
  ),
  seed(
    "home",
    "home.company.description",
    "text",
    "empresas",
    "Descripción corporativa",
    260,
    text(
      "Diseñamos programas corporativos con diagnóstico inicial, contenidos a medida y seguimiento claro para RR. HH. y coordinación."
    )
  ),
  seed(
    "home",
    "home.company.button",
    "button",
    "empresas",
    "Botón corporativo",
    270,
    button("Ver programa corporativo", "/empresas", "light")
  ),
  seed(
    "home",
    "home.contact.eyebrow",
    "text",
    "contacto",
    "Antetítulo de contacto",
    280,
    text("Empezá hoy", { tag: "span" })
  ),
  seed(
    "home",
    "home.contact.title",
    "text",
    "contacto",
    "Título de contacto",
    290,
    text("Contanos qué necesitás y te orientamos.", { tag: "h2" })
  ),
  seed(
    "home",
    "home.contact.lead",
    "text",
    "contacto",
    "Descripción de contacto",
    300,
    text(
      "Completando el formulario podemos sugerirte el programa más adecuado según edad, nivel actual y objetivo."
    )
  ),

  seed(
    "empresas",
    "empresas.hero.section",
    "section",
    "hero",
    "Hero corporativo",
    10,
    section()
  ),
  seed(
    "empresas",
    "empresas.hero.eyebrow",
    "text",
    "hero",
    "Antetítulo corporativo",
    20,
    text("NewSwindon para empresas", { tag: "span" })
  ),
  seed(
    "empresas",
    "empresas.hero.title",
    "text",
    "hero",
    "Título corporativo",
    30,
    text("Equipos que se comunican mejor, trabajan mejor.", {
      tag: "h1",
      fontWeight: "black",
      fontSize: 64,
    })
  ),
  seed(
    "empresas",
    "empresas.hero.description",
    "text",
    "hero",
    "Descripción corporativa",
    40,
    text(
      "Programas de inglés diseñados alrededor de los desafíos reales de tu organización: reuniones, clientes, presentaciones y colaboración internacional.",
      { fontSize: 20, color: "#f5f3ff", lineHeight: 2 }
    )
  ),
  seed(
    "empresas",
    "empresas.hero.primaryCta",
    "button",
    "hero",
    "Botón principal",
    50,
    button("Hablar con un asesor", "#contacto-empresas", "pink")
  ),
  seed(
    "empresas",
    "empresas.hero.secondaryCta",
    "button",
    "hero",
    "Botón secundario",
    60,
    button("Conocer la propuesta", "#propuesta", "outline")
  ),
  seed(
    "empresas",
    "empresas.hero.image",
    "image",
    "hero",
    "Imagen corporativa",
    70,
    image(
      "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1400&q=82",
      "Equipo profesional trabajando en una reunión",
      { width: 100, height: 933, loading: "eager" }
    )
  ),
  seed(
    "empresas",
    "empresas.hero.note",
    "text",
    "hero",
    "Nota corporativa",
    80,
    text("Inglés para resolver|lo que el trabajo real necesita.")
  ),
  seed(
    "empresas",
    "empresas.proposal.eyebrow",
    "text",
    "propuesta",
    "Antetítulo de propuesta",
    90,
    text("Una propuesta concreta", { tag: "span" })
  ),
  seed(
    "empresas",
    "empresas.proposal.title",
    "text",
    "propuesta",
    "Título de propuesta",
    100,
    text("El idioma se entrena en el contexto donde va a usarse.", {
      tag: "h2",
    })
  ),
  seed(
    "empresas",
    "empresas.proposal.description",
    "text",
    "propuesta",
    "Descripción de propuesta",
    110,
    text(
      "Trabajamos con cada organización para que el aprendizaje se conecte con decisiones, conversaciones y resultados cotidianos."
    )
  ),
  seed(
    "empresas",
    "empresas.proposal.section",
    "section",
    "propuesta",
    "Sección propuesta",
    85,
    section()
  ),
  ...[
    [
      "01",
      "Comunicación cotidiana",
      "Inglés para responder mails, mensajes y conversaciones del día a día con claridad.",
    ],
    [
      "02",
      "Reuniones y presentaciones",
      "Práctica guiada para participar, explicar ideas y presentar proyectos con seguridad.",
    ],
    [
      "03",
      "Atención al cliente",
      "Lenguaje, tono y recursos para acompañar mejor a clientes y partners internacionales.",
    ],
    [
      "04",
      "Inglés por industria",
      "Contenidos alineados al sector, los roles y las situaciones reales de cada equipo.",
    ],
  ].flatMap(([number, title, description], index) => [
    seed(
      "empresas",
      `empresas.proposal.${number}.title`,
      "text",
      "propuesta",
      `Resultado ${number}: título`,
      112 + index * 2,
      text(title, { tag: "h3" })
    ),
    seed(
      "empresas",
      `empresas.proposal.${number}.description`,
      "text",
      "propuesta",
      `Resultado ${number}: descripción`,
      113 + index * 2,
      text(description)
    ),
  ]),
  seed(
    "empresas",
    "empresas.change.section",
    "section",
    "cambio",
    "Sección resultados",
    120,
    section()
  ),
  seed(
    "empresas",
    "empresas.change.image",
    "image",
    "cambio",
    "Imagen de resultados",
    121,
    image(
      "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=82",
      "Equipo colaborando durante una capacitación",
      { width: 100, height: 800, loading: "lazy" }
    )
  ),
  ...[
    ["01", "Más participación en reuniones internacionales."],
    ["02", "Mayor seguridad para escribir y responder."],
    ["03", "Un plan visible para RR. HH. y coordinación."],
  ].map(([number, textValue]) =>
    seed(
      "empresas",
      `empresas.change.point.${number}`,
      "text",
      "cambio",
      `Punto ${number}`,
      142 + Number(number),
      text(textValue, { tag: "span" })
    )
  ),
  seed(
    "empresas",
    "empresas.process.section",
    "section",
    "proceso",
    "Sección proceso",
    150,
    section()
  ),
  ...[
    [
      "01",
      "Diagnóstico",
      "Entendemos el nivel, la dinámica del equipo y las situaciones que necesitan resolver.",
    ],
    [
      "02",
      "Diseño",
      "Definimos objetivos, formato, frecuencia y contenidos que tengan sentido para la organización.",
    ],
    [
      "03",
      "Implementación",
      "Las clases combinan práctica, feedback y situaciones reales del entorno laboral.",
    ],
    [
      "04",
      "Seguimiento",
      "Compartimos avances y próximos focos para que la capacitación se sostenga.",
    ],
  ].flatMap(([number, title, description], index) => [
    seed(
      "empresas",
      `empresas.process.${number}.title`,
      "text",
      "proceso",
      `Paso ${number}: título`,
      174 + index * 2,
      text(title, { tag: "h3" })
    ),
    seed(
      "empresas",
      `empresas.process.${number}.description`,
      "text",
      "proceso",
      `Paso ${number}: descripción`,
      175 + index * 2,
      text(description)
    ),
  ]),
  seed(
    "empresas",
    "empresas.stats.section",
    "section",
    "estadísticas",
    "Sección estadísticas",
    184,
    section()
  ),
  ...[
    ["+35", "años de experiencia docente"],
    ["100%", "programas diseñados a medida"],
    ["1", "equipo que acompaña todo el proceso"],
  ].flatMap(([number, label], index) => [
    seed(
      "empresas",
      `empresas.stats.${index + 1}.number`,
      "text",
      "estadísticas",
      `Estadística ${index + 1}: número`,
      185 + index * 2,
      text(number, { tag: "span" })
    ),
    seed(
      "empresas",
      `empresas.stats.${index + 1}.label`,
      "text",
      "estadísticas",
      `Estadística ${index + 1}: etiqueta`,
      186 + index * 2,
      text(label, { tag: "span" })
    ),
  ]),
  seed(
    "empresas",
    "empresas.contact.section",
    "section",
    "contacto",
    "Sección contacto",
    205,
    section()
  ),
  seed(
    "empresas",
    "empresas.change.eyebrow",
    "text",
    "cambio",
    "Antetítulo de resultados",
    120,
    text("Lo que cambia", { tag: "span" })
  ),
  seed(
    "empresas",
    "empresas.change.title",
    "text",
    "cambio",
    "Título de resultados",
    130,
    text("Más claridad para cada conversación importante.", { tag: "h2" })
  ),
  seed(
    "empresas",
    "empresas.change.lead",
    "text",
    "cambio",
    "Descripción de resultados",
    140,
    text(
      "La capacitación no se queda en el aula: se transforma en mejores respuestas, reuniones más fluidas y equipos con más autonomía."
    )
  ),
  seed(
    "empresas",
    "empresas.process.eyebrow",
    "text",
    "proceso",
    "Antetítulo de proceso",
    150,
    text("Cómo trabajamos", { tag: "span" })
  ),
  seed(
    "empresas",
    "empresas.process.title",
    "text",
    "proceso",
    "Título de proceso",
    160,
    text("Un proceso simple para empezar con dirección.", { tag: "h2" })
  ),
  seed(
    "empresas",
    "empresas.process.description",
    "text",
    "proceso",
    "Descripción de proceso",
    170,
    text(
      "La propuesta se adapta a los equipos, pero mantiene una secuencia clara para que cada decisión tenga un propósito."
    )
  ),
  seed(
    "empresas",
    "empresas.contact.eyebrow",
    "text",
    "contacto",
    "Antetítulo de contacto",
    180,
    text("Hablemos de tu equipo", { tag: "span" })
  ),
  seed(
    "empresas",
    "empresas.contact.title",
    "text",
    "contacto",
    "Título de contacto",
    190,
    text("Contanos qué desafío quieren resolver.", { tag: "h2" })
  ),
  seed(
    "empresas",
    "empresas.contact.lead",
    "text",
    "contacto",
    "Descripción de contacto",
    200,
    text(
      "Con algunos datos podemos orientar el formato, la frecuencia y el tipo de programa que mejor encaja con la organización."
    )
  ),
] as const;

export function isPageSlug(value: string): value is PageSlug {
  return (PAGE_SLUGS as readonly string[]).includes(value);
}

export function isPageComponentType(value: string): value is PageComponentType {
  return (PAGE_COMPONENT_TYPES as readonly string[]).includes(value);
}

export function getPageSeed(pageSlug: PageSlug, componentId: string) {
  return PAGE_COMPONENT_SEEDS.find(
    seedItem =>
      seedItem.pageSlug === pageSlug && seedItem.componentId === componentId
  );
}

export function getProperty<T>(
  properties: PageComponentProperties | null | undefined,
  key: string,
  fallback: T
): T {
  const value = properties?.[key];
  return value === undefined || value === null ? fallback : (value as T);
}

export function getText(
  properties: PageComponentProperties | null | undefined,
  fallback: string
): string {
  const value = properties?.text;
  return typeof value === "string" ? value : fallback;
}

export function getImageUrl(
  properties: PageComponentProperties | null | undefined,
  fallback: string
): string {
  const value = properties?.imageUrl;
  return typeof value === "string" && value.trim() ? value : fallback;
}

export function createContentLookup(
  content: readonly PageContentLookupItem[] | null | undefined
) {
  return new Map(
    (content ?? [])
      .filter(item => item.isVisible !== false)
      .map(item => [item.componentId, item.properties])
  );
}

export function createContentVisibilityLookup(
  content: readonly PageContentLookupItem[] | null | undefined
) {
  return new Map(
    (content ?? []).map(item => [item.componentId, item.isVisible !== false])
  );
}

export function safeCssColor(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const color = value.trim();
  if (/^#[0-9a-f]{3,8}$/i.test(color)) return color;
  if (/^(rgb|hsl)a?\([\d\s.,%+-]+\)$/i.test(color)) return color;
  return undefined;
}

export function safeCssNumber(value: unknown, min: number, max: number) {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) return undefined;
  return Math.min(Math.max(number, min), max);
}

export function sectionStyle(
  properties: PageComponentProperties | null | undefined
): string | undefined {
  const styles: string[] = [];
  const backgroundColor = safeCssColor(properties?.backgroundColor);
  if (backgroundColor) styles.push(`background-color:${backgroundColor}`);
  const paddingTop = safeCssNumber(properties?.paddingTop, 0, 240);
  const paddingBottom = safeCssNumber(properties?.paddingBottom, 0, 240);
  const radius = safeCssNumber(properties?.radius, 0, 96);
  if (paddingTop !== undefined) styles.push(`padding-top:${paddingTop}px`);
  if (paddingBottom !== undefined)
    styles.push(`padding-bottom:${paddingBottom}px`);
  if (radius !== undefined && radius > 0)
    styles.push(`border-radius:${radius}px`);
  return styles.length > 0 ? styles.join(";") : undefined;
}

export function buttonVariantClass(
  properties: PageComponentProperties | null | undefined,
  fallback: "coral" | "pink" | "light" | "outline" = "coral"
): string {
  const variant = properties?.variant;
  return variant === "coral" ||
    variant === "pink" ||
    variant === "light" ||
    variant === "outline"
    ? `organic-button-${variant}`
    : `organic-button-${fallback}`;
}

export function imageStyle(
  properties: PageComponentProperties | null | undefined
): string | undefined {
  const styles: string[] = [];
  const objectFit = properties?.objectFit;
  if (objectFit === "cover" || objectFit === "contain") {
    styles.push(`object-fit:${objectFit}`);
  }
  const width = safeCssNumber(properties?.width, 10, 100);
  if (width !== undefined) styles.push(`width:${width}%`);
  const height = safeCssNumber(properties?.height, 0, 2_000);
  if (height !== undefined && height > 0) styles.push(`height:${height}px`);
  return styles.length > 0 ? styles.join(";") : undefined;
}

export function styleFromTextProperties(
  properties: PageComponentProperties | null | undefined
): string | undefined {
  const styles: string[] = [];
  const color = safeCssColor(properties?.color);
  if (color) styles.push(`color:${color}`);
  const fontSize = safeCssNumber(properties?.fontSize, 8, 96);
  if (fontSize !== undefined) styles.push(`font-size:${fontSize}px`);
  const lineHeight = safeCssNumber(properties?.lineHeight, 1, 2.4);
  if (lineHeight !== undefined) styles.push(`line-height:${lineHeight}`);
  const align = properties?.align;
  if (align === "left" || align === "center" || align === "right")
    styles.push(`text-align:${align}`);
  const fontWeight = properties?.fontWeight;
  if (
    fontWeight === "normal" ||
    fontWeight === "medium" ||
    fontWeight === "semibold" ||
    fontWeight === "bold" ||
    fontWeight === "black"
  ) {
    const weight =
      fontWeight === "normal"
        ? 400
        : fontWeight === "medium"
          ? 500
          : fontWeight === "semibold"
            ? 600
            : fontWeight === "bold"
              ? 700
              : 900;
    styles.push(`font-weight:${weight}`);
  }
  return styles.length > 0 ? styles.join(";") : undefined;
}

function plainText(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== "string") return undefined;
  return value.split(String.fromCharCode(0)).join("").slice(0, maxLength);
}

function safeUrl(value: unknown, options: { allowHash?: boolean } = {}) {
  if (typeof value !== "string") return undefined;
  const url = value.trim().slice(0, 2_000);
  if (options.allowHash && url.startsWith("#") && url.length > 1) return url;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  if (/^https?:\/\/[^\s<>"']+$/i.test(url)) return url;
  if (/^(mailto|tel):[^\s<>"']+$/i.test(url)) return url;
  return undefined;
}

function safeEnum<T extends string>(value: unknown, values: readonly T[]) {
  return typeof value === "string" && values.includes(value as T)
    ? (value as T)
    : undefined;
}

function booleanValue(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function pickNumber(
  value: unknown,
  min: number,
  max: number,
  fallback?: number
) {
  const number = safeCssNumber(value, min, max);
  return number === undefined ? fallback : number;
}

export function sanitizePageComponentProperties(
  componentType: PageComponentType,
  input: unknown
): PageComponentProperties {
  const source =
    input && typeof input === "object" && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};

  if (componentType === "text") {
    return {
      text: plainText(source.text, 4_000) ?? "",
      tag:
        safeEnum(source.tag, ["p", "h1", "h2", "h3", "span"] as const) ?? "p",
      fontSize: pickNumber(source.fontSize, 8, 96),
      fontWeight:
        safeEnum(source.fontWeight, [
          "normal",
          "medium",
          "semibold",
          "bold",
          "black",
        ] as const) ?? "normal",
      color: safeCssColor(source.color),
      align:
        safeEnum(source.align, ["left", "center", "right"] as const) ?? "left",
      lineHeight: pickNumber(source.lineHeight, 1, 2.4),
    };
  }

  if (componentType === "image") {
    return {
      imageUrl: safeUrl(source.imageUrl),
      imageAlt: plainText(source.imageAlt, 240) ?? "Imagen de NewSwindon",
      width: pickNumber(source.width, 10, 100, 100),
      height: pickNumber(source.height, 0, 2_000),
      objectFit:
        safeEnum(source.objectFit, ["cover", "contain"] as const) ?? "cover",
      loading: safeEnum(source.loading, ["lazy", "eager"] as const) ?? "lazy",
    };
  }

  if (componentType === "button") {
    return {
      label: plainText(source.label, 120) ?? "Conocer más",
      href: safeUrl(source.href, { allowHash: true }) ?? "#contacto",
      variant:
        safeEnum(source.variant, [
          "coral",
          "pink",
          "light",
          "outline",
        ] as const) ?? "coral",
    };
  }

  return {
    backgroundColor: safeCssColor(source.backgroundColor),
    paddingTop: pickNumber(source.paddingTop, 0, 240),
    paddingBottom: pickNumber(source.paddingBottom, 0, 240),
    radius: pickNumber(source.radius, 0, 96),
    visible: booleanValue(source.visible, true),
  };
}

export function sanitizePageComponentText(value: unknown, maxLength = 4_000) {
  return plainText(value, maxLength) ?? "";
}
