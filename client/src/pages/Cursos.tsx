import { Link } from "wouter";
import {
  ArrowRight,
  Baby,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  GraduationCap,
  MessageCircle,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContactForm } from "@/components/ContactForm";
import { Helmet } from "@/components/Helmet";
import { WaveDivider } from "@/components/WaveDivider";
import { cn } from "@/lib/utils";

const programs = [
  {
    icon: Baby,
    eyebrow: "Desde los 3 años",
    title: "Inglés para niños",
    text: "Primer contacto con el idioma con juegos, canciones, hábitos de aula y grupos reducidos.",
    points: ["Propuesta por edad", "Acompañamiento cercano", "Participación activa"],
    href: "/ingles-para-ninos",
  },
  {
    icon: Users,
    eyebrow: "Todos los niveles",
    title: "Adolescentes y adultos",
    text: "Cursos de inglés general para construir base, avanzar de nivel y ganar seguridad al comunicarse.",
    points: ["Speaking y listening", "Lectura y escritura", "Seguimiento por etapa"],
    href: "/ingles-adolescentes-adultos",
  },
  {
    icon: MessageCircle,
    eyebrow: "Fluidez real",
    title: "Conversación",
    text: "Práctica guiada para ampliar vocabulario, ordenar ideas y perder miedo a hablar.",
    points: ["Situaciones cotidianas", "Corrección útil", "Grupos pequeños"],
    href: "/conversacion",
  },
  {
    icon: GraduationCap,
    eyebrow: "Cambridge",
    title: "Exámenes internacionales",
    text: "Preparación con simulacros, estrategia y devoluciones para rendir con más claridad.",
    points: ["FCE y CPE", "Práctica específica", "Objetivos medibles"],
    href: "/cambridge",
  },
  {
    icon: BookOpen,
    eyebrow: "Carreras",
    title: "Profesorado y traductorado",
    text: "Refuerzo de base para ingresos, comprensión, escritura y oralidad académica.",
    points: ["Base gramatical", "Lectura intensiva", "Expresión oral"],
    href: "/profesorados-traductorado",
  },
  {
    icon: BriefcaseBusiness,
    eyebrow: "Trabajo",
    title: "Inglés laboral",
    text: "Programas para reuniones, mails, clientes, presentaciones y necesidades profesionales.",
    points: ["Objetivos por rol", "Formato flexible", "Casos reales"],
    href: "/empresas",
  },
] as const;

const steps = [
  "Contanos edad, nivel y objetivo.",
  "Hacemos una orientación inicial.",
  "Te sugerimos curso, frecuencia y próximos pasos.",
] as const;

export default function Cursos() {
  return (
    <>
      <Helmet
        title="Cursos de inglés en Carapachay"
        description="Cursos de inglés para niños, adolescentes, adultos, conversación, Cambridge e inglés laboral en NewSwindon Carapachay."
        canonical="/cursos"
        structuredData={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Cursos de inglés NewSwindon",
          url: "https://newswindon.com/cursos",
          about: "Cursos de inglés en Carapachay para todas las edades",
        }}
      />

      <section className="organic-hero-surface relative overflow-hidden text-white">
        <div className="container relative z-10 grid gap-10 py-14 md:py-20 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
          <div>
            <span className="section-kicker inline-flex rotate-[-2deg] border-white/20 !bg-white/10 !text-white backdrop-blur-md">
              <Sparkles className="h-4 w-4 text-[#f6c85f]" />
              Programas
            </span>
            <h1 className="gradient-heading mt-6 max-w-2xl text-4xl font-bold leading-[1.02] tracking-[-0.04em] md:text-6xl">
              Cursos de inglés según edad, nivel y objetivo.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-blue-50 md:text-xl">
              En vez de elegir a ciegas, te orientamos para encontrar el
              recorrido que más sentido tiene para tu etapa.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="btn-shine min-h-12 rounded-full bg-[#f6c85f] px-7 text-base font-bold text-[#102a5c] hover:bg-[#ffd879]"
              >
                <a href="#consulta-cursos">
                  Pedir orientación <ArrowRight className="ml-2 h-5 w-5" />
                </a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="min-h-12 rounded-full border-white/30 bg-white/10 px-7 text-base font-bold text-white hover:bg-white/15"
              >
                <Link href="/cambridge">Ver Cambridge</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-[42px] border border-white/12 bg-white/10 p-5 shadow-2xl shadow-[#071a38]/30 backdrop-blur-md">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#f6c85f]">
              Cómo elegir mejor
            </p>
            <div className="mt-5 space-y-4">
              {steps.map((step, index) => (
                <div key={step} className="flex gap-4 rounded-3xl bg-white/10 p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f6c85f] text-sm font-black text-[#102a5c]">
                    {index + 1}
                  </span>
                  <p className="m-0 text-base font-semibold leading-7 text-white">
                    {step}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="landing-soft-light relative overflow-hidden py-16 md:py-24">
        <WaveDivider position="top" color="#fff9f2" />
        <div className="container mt-8">
          <div className="max-w-3xl">
            <span className="section-kicker !bg-[#102a5c] !text-white">
              Opciones
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-[#102a5c] md:text-5xl">
              Un programa para cada necesidad
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {programs.map(({ icon: Icon, eyebrow, title, text, points, href }, index) => (
              <article
                key={title}
                className={cn(
                  "organic-card reveal-on-scroll rounded-[28px] border border-[#102a5c]/10 bg-white p-6 text-[#102a5c] shadow-lg shadow-[#102a5c]/5",
                  index % 2 === 1 && "md:translate-y-4"
                )}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff1cc] text-[#102a5c]">
                  <Icon className="h-6 w-6" />
                </div>
                <p className="mt-5 text-xs font-black uppercase tracking-[0.16em] text-[#c76f4f]">
                  {eyebrow}
                </p>
                <h3 className="mt-3 text-2xl font-bold">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{text}</p>
                <ul className="mt-5 space-y-2">
                  {points.map(point => (
                    <li key={point} className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <CheckCircle2 className="h-4 w-4 text-[#c76f4f]" />
                      {point}
                    </li>
                  ))}
                </ul>
                <Link
                  href={href}
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#e7f0ff] px-4 py-2 text-sm font-bold text-[#102a5c] transition-colors hover:bg-[#d9e8ff]"
                >
                  Ver detalle <ArrowRight className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="consulta-cursos" className="landing-soft-contact py-16 md:py-24">
        <div className="container grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
          <div>
            <span className="section-kicker !bg-[#f6c85f] !text-[#102a5c]">
              Orientación
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-[#102a5c] md:text-5xl">
              Te ayudamos a elegir sin vueltas.
            </h2>
            <p className="mt-5 text-lg leading-8 text-slate-600">
              Dejanos edad, nivel aproximado y objetivo. Con eso podemos
              recomendarte una opción más precisa.
            </p>
          </div>
          <div className="rounded-[30px] bg-white p-4 shadow-2xl shadow-[#102a5c]/10">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
