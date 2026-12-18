import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  GraduationCap,
  HeartHandshake,
  Mail,
  MapPin,
  Phone,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import {
  useCounterAnimation,
  useScrollAnimation,
} from "@/hooks/useScrollAnimation";
import { TestimonialsCarousel } from "@/components/TestimonialsCarousel";
import { ContactForm } from "@/components/ContactForm";
import { GallerySection } from "@/components/GallerySection";
import { Helmet } from "@/components/Helmet";
import { WaveDivider } from "@/components/WaveDivider";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { MapView } from "@/components/Map";

const heroImage =
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1400&q=80";

const bgImage4 =
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80";

const companyImage =
  "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80";

const coursePaths = [
  {
    eyebrow: "Inglés para niños",
    title: "Primer contacto con el idioma",
    description:
      "Clases lúdicas y grupos reducidos para empezar con confianza, hábitos de cursada y acompañamiento cercano.",
    highlight: "Desde los 3 años",
  },
  {
    eyebrow: "Base sólida y continuidad",
    title: "Inglés general",
    description:
      "Cursos por nivel para adolescentes y adultos con trabajo equilibrado de speaking, listening, reading y writing.",
    highlight: "Todos los niveles",
  },
  {
    eyebrow: "Práctica real",
    title: "Conversación y fluidez",
    description:
      "Encuentros para ganar soltura, ampliar vocabulario y usar el idioma con más naturalidad en situaciones cotidianas.",
    highlight: "Grupos pequeños",
  },
  {
    eyebrow: "Cambridge",
    title: "Exámenes internacionales",
    description:
      "Preparación con simulacros, devoluciones y estrategia para rendir con más seguridad y mejor criterio.",
    highlight: "FCE y CPE",
  },
  {
    eyebrow: "Profesorado y traductorado",
    title: "Formación académica",
    description:
      "Trabajo específico de comprensión, escritura y expresión oral para ingresar con una base más sólida.",
    highlight: "Ingreso a profesorado",
  },
  {
    eyebrow: "Equipos y profesionales",
    title: "Inglés para trabajo",
    description:
      "Programas a medida para reuniones, presentaciones, clientes y necesidades concretas del ámbito laboral.",
    highlight: "Capacitación corporativa",
  },
] as const;

const courseAccentClass = "bg-[#f6c85f]";

const educationalBenefits = [
  {
    icon: CheckCircle2,
    title: "Sin matrícula de ingreso",
    description: "Podés empezar sin sumar un costo extra al comienzo.",
  },
  {
    icon: Award,
    title: "Evaluación de nivel incluida",
    description: "La orientación inicial forma parte del acompañamiento.",
  },
  {
    icon: Users,
    title: "Grupos reducidos",
    description: "Cada clase deja espacio real para participar y preguntar.",
  },
  {
    icon: CalendarDays,
    title: "Horarios flexibles",
    description: "Opciones de mañana, tarde y noche para sostener la cursada.",
  },
  {
    icon: GraduationCap,
    title: "Docentes especializados",
    description:
      "Profesores con criterio didáctico y foco en comunicación real.",
  },
  {
    icon: HeartHandshake,
    title: "Devolución clara",
    description: "Sabés cómo venís y qué conviene reforzar en cada etapa.",
  },
];

const heroHighlights = [
  "Grupos reducidos y acompañamiento real",
  "Programas para cada etapa",
  "Objetivos claros desde el primer día",
];

const teachingPillars = [
  {
    title: "Seguimiento que ordena el avance",
    description:
      "Cada etapa tiene objetivos visibles, práctica sostenida y devoluciones útiles.",
  },
  {
    title: "Metodología comunicativa",
    description:
      "El idioma se trabaja para usarlo con contexto, no para repetir estructuras.",
  },
  {
    title: "Trayectos con metas concretas",
    description:
      "Exámenes, carreras o inglés laboral con el mismo criterio académico.",
  },
];

function HeroSection() {
  return (
    <section
      id="inicio"
      className="organic-hero-surface relative overflow-hidden text-white"
    >
      <div className="container relative z-10 grid gap-10 py-14 md:py-20 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-16 lg:py-24">
        <div className="reveal-on-load max-w-2xl">
          <span className="section-kicker inline-flex rotate-[-2deg] border-white/20 !bg-white/10 font-handwriting text-lg !text-white backdrop-blur-md">
            <BookOpen className="h-4 w-4 text-[#f6c85f]" /> Instituto de inglés
            en Carapachay
          </span>
          <h1 className="gradient-heading mt-6 max-w-xl text-4xl font-bold leading-[1.02] tracking-[-0.04em] text-white md:text-6xl">
            Inglés que acompaña cada etapa con una propuesta más clara.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-blue-50 md:text-xl">
            Desde los primeros pasos hasta exámenes internacionales o programas
            para empresas, ordenamos el aprendizaje para que avanzar sea
            concreto y sostenible.
          </p>
          <p className="mt-4 max-w-xl text-base leading-7 text-blue-100">
            <span className="font-semibold text-[#f6c85f]">
              Orientación inicial:
            </span>{" "}
            te ayudamos a elegir el programa según tu etapa, nivel y objetivo.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="btn-shine min-h-12 rounded-full bg-[#c76f4f] px-7 text-base font-bold text-white shadow-xl shadow-[#071a38]/30 hover:bg-[#d48363]"
            >
              <a href="#contacto" className="cta-animate">
                Quiero asesoramiento{" "}
                <ArrowRight className="cta-arrow ml-2 h-5 w-5" />
              </a>
            </Button>
            <a
              href="#cursos"
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/30 px-6 font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c85f]"
            >
              Ver programas
            </a>
          </div>
          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-blue-50">
            {heroHighlights.map(item => (
              <span key={item} className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#f6c85f]" />
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="reveal-on-load reveal-from-right relative min-w-0 min-h-[360px] lg:min-h-[470px]">
          <div
            aria-hidden="true"
            className="absolute -inset-4 rotate-3 rounded-[42%_58%_56%_44%/46%_42%_58%_54%] bg-[#f6c85f]"
          />
          <div className="relative h-[360px] overflow-hidden rounded-[48%_52%_42%_58%/38%_45%_55%_62%] border-[10px] border-white/90 shadow-2xl shadow-[#071a38]/40 lg:h-[470px]">
            <ResponsiveImage
              src={heroImage}
              alt="Estudiantes en una clase colaborativa"
              width={1400}
              height={900}
              sizes="(min-width: 1024px) 50vw, 100vw"
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#071a38]/75 via-transparent to-transparent"
            />
          </div>
          <div className="absolute -bottom-5 left-4 max-w-[270px] rotate-[-3deg] rounded-2xl bg-white p-4 text-[#102a5c] shadow-xl lg:-left-8 lg:bottom-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c76f4f]">
              Nuestra experiencia
            </p>
            <p className="mt-1 text-2xl font-extrabold">35+ años</p>
            <p className="text-sm leading-5 text-slate-600">
              acompañando trayectorias con grupos reducidos y objetivos
              concretos.
            </p>
          </div>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="absolute bottom-[-1px] left-0 h-10 w-full bg-[#fff9f2] [clip-path:polygon(0_100%,100%_0,100%_100%)] md:h-16"
      />
    </section>
  );
}

function StatItem({
  icon: Icon,
  target,
  suffix,
  label,
}: {
  icon: typeof Users;
  target: number;
  suffix: string;
  label: string;
}) {
  const { count, ref } = useCounterAnimation<HTMLDivElement>(target, 2200);

  return (
    <div className="stat-card flex items-center gap-4">
      <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-[var(--primary)] text-white shadow-lg shadow-slate-900/10">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <div
          ref={ref}
          className="organic-stat-number text-3xl font-extrabold text-slate-900"
        >
          {count}
          {suffix}
        </div>
        <p className="text-sm text-slate-600">{label}</p>
      </div>
    </div>
  );
}

function StatsBand() {
  const { ref, isVisible } = useScrollAnimation<HTMLDivElement>();

  return (
    <section className="page-band bg-[#fff9f2] py-8 md:py-10">
      <div className="container">
        <div
          ref={ref}
          className={cn(
            "organic-stats-band grid gap-3 rounded-[32px] p-6 shadow-xl shadow-[#102a5c]/10 md:grid-cols-3 md:p-8 fade-in-up",
            isVisible && "visible"
          )}
        >
          <StatItem
            icon={Clock3}
            target={35}
            suffix="+"
            label="años acompañando trayectorias"
          />
          <StatItem
            icon={Users}
            target={1000}
            suffix="+"
            label="estudiantes formados"
          />
          <StatItem
            icon={Building2}
            target={50}
            suffix="+"
            label="organizaciones capacitadas"
          />
        </div>
      </div>
    </section>
  );
}

function LearningPathways() {
  const { ref, isVisible } = useScrollAnimation<HTMLDivElement>({
    threshold: 0.12,
  });

  return (
    <section
      id="cursos"
      className="landing-soft-surface relative overflow-hidden py-16 md:py-24"
    >
      <WaveDivider position="top" color="#fff9f2" />

      <div className="container relative z-10 mt-8">
        <div
          ref={ref}
          className={cn(
            "mx-auto max-w-3xl text-center fade-in-up",
            isVisible && "visible"
          )}
        >
          <span className="section-kicker inline-flex rotate-[-2deg] !bg-[#f6c85f] !text-[#102a5c] font-handwriting text-lg shadow-md">
            <BookOpen className="h-4 w-4 mr-2" />
            Programas
          </span>
          <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-[#102a5c] md:text-5xl">
            Elegí el programa según el objetivo que querés resolver
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-slate-600 md:text-xl">
            Reordenamos la propuesta para que sea más simple identificar por
            dónde empezar, qué curso te conviene y qué recorrido tiene más
            sentido para vos.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {coursePaths.map((path, index) => (
            <article
              key={path.title}
              style={{ animationDelay: `${index * 60}ms` }}
              className="organic-card reveal-on-scroll rounded-[26px] border border-[#102a5c]/10 !bg-white p-6 !text-[#102a5c] shadow-lg shadow-[#102a5c]/5 transition-transform motion-safe:hover:-translate-y-1"
            >
              <div
                aria-hidden="true"
                className={cn(
                  "mb-5 h-1.5 w-14 rounded-full",
                  courseAccentClass
                )}
              />
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#c76f4f]">
                {path.eyebrow}
              </p>
              <h3 className="mt-4 text-2xl font-bold text-[#102a5c]">
                {path.title}
              </h3>
              <p className="mt-3 text-sm leading-7 text-slate-600 md:text-[0.97rem]">
                {path.description}
              </p>
              <div className="mt-5 inline-flex rounded-full bg-[#e7f0ff] px-3 py-1 text-xs font-semibold text-[#102a5c]">
                {path.highlight}
              </div>
            </article>
          ))}
        </div>
        <div className="mt-10 flex justify-center">
          <Button
            asChild
            size="lg"
            className="btn-shine rounded-full bg-[#102a5c] px-7 font-bold text-white hover:bg-[#173b68]"
          >
            <Link href="/cursos">
              Ver todos los cursos <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

function AcademicStorySection() {
  const { ref, isVisible } = useScrollAnimation<HTMLDivElement>({
    threshold: 0.2,
  });

  return (
    <section
      id="nosotros"
      className="page-band relative overflow-hidden py-10 md:py-16"
    >
      <WaveDivider position="top" color="#faf8f5" />
      <div className="container mt-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.96fr)_minmax(0,1.04fr)] lg:items-center">
          <div className={cn("slide-in-left", isVisible && "visible")}>
            <div className="polaroid-frame relative rotate-[-3deg] z-10 mx-auto max-w-[500px]">
              <ResponsiveImage
                src={bgImage4}
                alt="Clase de inglés con trabajo en grupo"
                width={1200}
                height={800}
                sizes="(min-width: 768px) 500px, 100vw"
                className="h-[300px] md:h-[400px] w-full object-cover object-center"
                loading="lazy"
                decoding="async"
              />
              <p className="font-handwriting text-center mt-4 text-gray-700 text-xl font-bold">
                Aprender compartiendo
              </p>

              <div className="absolute -right-6 -bottom-10 z-20 max-w-[200px] rotate-[10deg] note-card p-3 shadow-lg">
                <p className="font-handwriting text-lg text-center leading-tight">
                  ¡Más de 35 años enseñando!
                </p>
              </div>
            </div>
          </div>

          <div
            ref={ref}
            className={cn(
              "relative p-4 md:p-5 slide-in-right",
              isVisible && "visible"
            )}
          >
            <div className="relative">
              <span className="section-kicker font-handwriting text-xl rotate-[-1deg] inline-block mb-2 !bg-[var(--accent)] !text-white shadow-md">
                <GraduationCap className="h-4 w-4 mr-2" />
                Nuestra propuesta
              </span>
              <h2 className="mt-3 text-3xl font-serif font-bold text-[var(--foreground)] md:text-4xl">
                Aprender con continuidad cambia el resultado
              </h2>
              <p className="mt-4 text-base leading-7 text-[var(--muted-foreground)] md:text-lg">
                En NewSwindon el inglés se trabaja con criterio académico y
                cercanía docente. El objetivo es sostener un proceso claro para
                usar el idioma con más seguridad.
              </p>

              <div className="mt-6 grid gap-4">
                {teachingPillars.map(pillar => (
                  <div
                    key={pillar.title}
                    className="flex items-start gap-4 p-4 rounded-xl bg-white shadow-sm border border-[var(--border)] hover:border-[var(--accent)] transition-colors"
                  >
                    <div className="mt-1 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[var(--secondary)] text-[var(--primary)]">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold font-serif text-[var(--foreground)]">
                        {pillar.title}
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  "Evaluación inicial para ubicarte mejor desde el comienzo.",
                  "Preparación para Cambridge, carreras y contextos laborales.",
                ].map(item => (
                  <div
                    key={item}
                    className="flex items-center gap-2 rounded-xl bg-[var(--primary)]/5 px-4 py-3 text-sm font-medium text-[var(--primary-dark)]"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BenefitsSection() {
  const { ref, isVisible } = useScrollAnimation<HTMLDivElement>();

  return (
    <section
      id="beneficios"
      className="landing-soft-dark relative overflow-hidden py-16 text-white md:py-24"
    >
      <WaveDivider position="top" color="#fff9f2" />
      <div className="container mt-8">
        <div
          ref={ref}
          className={cn("mb-10 text-center fade-in-up", isVisible && "visible")}
        >
          <span className="section-kicker inline-flex rotate-[2deg] !bg-[#f6c85f] !text-[#102a5c] font-handwriting text-lg shadow-md">
            <HeartHandshake className="h-4 w-4 mr-2" />
            Elegir bien
          </span>
          <h2 className="mt-4 text-3xl font-serif font-bold text-white md:text-5xl">
            Condiciones claras para sostener la cursada
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-white/80 md:text-lg">
            La experiencia mejora cuando inscribirte, organizar horarios y
            seguir el ritmo es simple desde el inicio.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {educationalBenefits.map((benefit, index) => (
            <div
              key={benefit.title}
              style={{ animationDelay: `${index * 60}ms` }}
              className={cn(
                "organic-card reveal-on-scroll rounded-[26px] p-6 shadow-xl shadow-[#071a38]/20",
                index % 2 === 1
                  ? "bg-[#31556f] text-white"
                  : "bg-white text-[#102a5c]"
              )}
            >
              <div
                className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-2xl mb-4",
                  index % 2 === 1
                    ? "bg-white/15 text-white"
                    : "bg-[#f6c85f] text-[#102a5c]"
                )}
              >
                <benefit.icon className="h-6 w-6" />
              </div>
              <h3
                className={cn(
                  "text-xl font-bold",
                  index % 2 === 1 ? "text-white" : "text-[#102a5c]"
                )}
              >
                {benefit.title}
              </h3>
              <p
                className={cn(
                  "mt-2 text-sm leading-relaxed md:text-base",
                  index % 2 === 1 ? "text-blue-50" : "text-slate-600"
                )}
              >
                {benefit.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function EmpresasCTA() {
  const { ref, isVisible } = useScrollAnimation<HTMLDivElement>();

  return (
    <section
      id="empresas"
      className="landing-soft-accent page-band relative overflow-hidden py-12 md:py-20"
    >
      <WaveDivider position="top" color="#fff9f2" />
      <div className="absolute inset-0 opacity-20 mix-blend-overlay pointer-events-none">
        <ResponsiveImage
          src={companyImage}
          alt=""
          width={1200}
          height={800}
          sizes="100vw"
          className="h-full w-full object-cover object-center grayscale"
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className="container relative z-10 mt-8">
        <div
          ref={ref}
          className={cn(
            "relative overflow-visible rounded-[30px] border border-white/20 bg-[#0f2b46] p-5 text-slate-50 shadow-2xl shadow-slate-950/20 md:p-8 lg:p-10 fade-in-up",
            isVisible && "visible"
          )}
        >
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-stretch xl:gap-10">
            <div className="min-w-0">
              <span className="section-kicker border-white/18 !bg-white/10 !text-white font-handwriting text-lg rotate-[-1deg] inline-block mb-2">
                <Building2 className="h-4 w-4 text-[var(--secondary)] mr-2" />
                Empresas
              </span>
              <h2 className="mt-3 max-w-3xl text-3xl font-serif font-bold text-[#f8fbff] md:text-5xl">
                Formación en inglés para equipos que necesitan resolver mejor
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-7 text-slate-100 md:text-lg">
                Diseñamos programas corporativos con diagnóstico inicial,
                contenidos a medida y seguimiento claro para RR. HH. y
                coordinación.
              </p>

              <div className="mt-7 grid gap-3 md:grid-cols-3">
                {[
                  "Clases in-company, virtuales o mixtas",
                  "Contenidos alineados al sector y al rol",
                  "Seguimiento simple para altas, cambios y avances",
                ].map(item => (
                  <div
                    key={item}
                    className="min-h-[104px] rounded-2xl border border-white/18 bg-white/10 px-4 py-3 text-sm font-semibold leading-6 text-slate-50 shadow-inner shadow-white/5 backdrop-blur-sm"
                  >
                    {item}
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button
                  asChild
                  size="lg"
                  className="btn-shine min-h-12 w-full rounded-full bg-[#f6c85f] px-6 font-bold text-[#102a5c] shadow-lg shadow-slate-950/20 hover:bg-[#ffd879] sm:w-auto"
                >
                  <Link href="/empresas" className="cta-animate">
                    Ver programa corporativo
                    <ArrowRight className="cta-arrow h-5 w-5" />
                  </Link>
                </Button>
                <span className="text-sm font-medium leading-6 text-slate-200">
                  Diagnóstico inicial y contenidos adaptados a cada equipo.
                </span>
              </div>
            </div>

            <div className="landing-image-frame min-h-[240px] rounded-[24px] border border-white/12 bg-white/10 lg:h-full lg:min-h-[360px]">
              <ResponsiveImage
                src={companyImage}
                alt="Capacitación de inglés para equipos profesionales"
                width={1200}
                height={800}
                sizes="(min-width: 1024px) 300px, 100vw"
                className="h-full w-full object-cover object-center"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ContactSection() {
  const { ref, isVisible } = useScrollAnimation<HTMLDivElement>();
  const { data: phone } = trpc.settings.get.useQuery({ key: "site_phone" });
  const { data: email } = trpc.settings.get.useQuery({ key: "site_email" });
  const { data: address } = trpc.settings.get.useQuery({ key: "site_address" });
  const { data: hours } = trpc.settings.get.useQuery({ key: "site_hours" });
  const { data: latitude } = trpc.settings.get.useQuery({
    key: "site_latitude",
  });
  const { data: longitude } = trpc.settings.get.useQuery({
    key: "site_longitude",
  });
  const displayPhone = phone || "15 3070-7350";
  const displayEmail = email || "swindoncollege2@gmail.com";
  const displayAddress = address || "Carapachay, Buenos Aires, Argentina";
  const displayHours = hours || "Lunes a viernes de 9:00 a 21:00";
  const mapLatitude = latitude ? Number(latitude) : undefined;
  const mapLongitude = longitude ? Number(longitude) : undefined;

  return (
    <section
      id="contacto"
      className="landing-soft-contact relative overflow-hidden py-16 md:py-24"
    >
      <WaveDivider position="top" color="#fff9f2" />

      <div className="container relative mt-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] lg:items-start lg:gap-12">
          <div
            ref={ref}
            className={cn("slide-in-left", isVisible && "visible")}
          >
            <div className="relative p-2 md:p-4">
              <span className="section-kicker mb-2 inline-flex rotate-[-2deg] font-handwriting text-xl !bg-[var(--accent)] !text-white shadow-md">
                <Phone className="mr-2 h-4 w-4" />
                Empezá hoy
              </span>
              <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-[#102a5c] md:text-5xl">
                Contanos qué necesitás y te orientamos
              </h2>
              <p className="mt-5 text-lg leading-8 text-slate-600">
                Completando el formulario podemos sugerirte el programa más
                adecuado según edad, nivel actual y objetivo.
              </p>

              <div className="mt-8 space-y-3">
                <a
                  href={`tel:${displayPhone.replace(/\s/g, "")}`}
                  className="flex min-h-14 items-center gap-3 rounded-2xl bg-white p-4 shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c76f4f]"
                >
                  <Phone
                    className="h-5 w-5 shrink-0 text-[#31556f]"
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-[#102a5c]">
                    {displayPhone}
                  </span>
                </a>
                <a
                  href={`mailto:${displayEmail}`}
                  className="flex min-h-14 items-center gap-3 rounded-2xl bg-white p-4 shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c76f4f]"
                >
                  <Mail
                    className="h-5 w-5 shrink-0 text-[#31556f]"
                    aria-hidden="true"
                  />
                  <span className="break-all font-semibold text-[#102a5c]">
                    {displayEmail}
                  </span>
                </a>
                <div className="flex min-h-14 items-start gap-3 rounded-2xl bg-white p-4 shadow-sm">
                  <MapPin
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#31556f]"
                    aria-hidden="true"
                  />
                  <span className="break-words font-semibold text-[#102a5c]">
                    {displayAddress}
                  </span>
                </div>
                <div className="flex min-h-14 items-start gap-3 rounded-2xl bg-white p-4 shadow-sm">
                  <Clock3
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#31556f]"
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-[#102a5c]">
                    {displayHours}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div
            className={cn(
              "slide-in-right relative space-y-5",
              isVisible && "visible"
            )}
          >
            <MapView
              address={displayAddress}
              lat={mapLatitude}
              lng={mapLongitude}
              className="border-white shadow-2xl shadow-[#102a5c]/15"
            />
            <div className="rounded-[30px] bg-white p-3 shadow-2xl shadow-[#102a5c]/10 md:p-4">
              <p className="mb-4 rotate-[-1deg] text-center font-handwriting text-xl text-[var(--primary)]">
                ¡Dejanos tus datos!
              </p>
              <ContactForm />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Helmet
        title="Academia de Inglés en Carapachay"
        description="Aprendé inglés en NewSwindon, academia de Carapachay con grupos reducidos, clases para todas las edades y preparación para exámenes Cambridge."
        structuredData={{
          "@context": "https://schema.org",
          "@type": "LanguageSchool",
          name: "NewSwindon English Academy",
          url: "https://newswindon.com",
          description:
            "Academia de inglés en Carapachay con programas para todas las edades, exámenes internacionales y empresas.",
          email: "swindoncollege2@gmail.com",
          telephone: "+54 9 11 3070-7350",
          address: {
            "@type": "PostalAddress",
            addressLocality: "Carapachay",
            addressRegion: "Buenos Aires",
            addressCountry: "AR",
          },
          areaServed: "Carapachay, Buenos Aires, Argentina",
        }}
      />
      <HeroSection />
      <StatsBand />
      <LearningPathways />
      <AcademicStorySection />
      <BenefitsSection />
      <GallerySection />
      <TestimonialsCarousel />
      <EmpresasCTA />
      <ContactSection />
    </>
  );
}
