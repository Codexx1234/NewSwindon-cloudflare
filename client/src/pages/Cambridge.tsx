import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Headphones,
  MessageSquareText,
  PenLine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContactForm } from "@/components/ContactForm";
import { Helmet } from "@/components/Helmet";

const skills = [
  {
    icon: MessageSquareText,
    title: "Speaking",
    text: "Práctica oral con estructura, vocabulario y corrección para responder con más naturalidad.",
  },
  {
    icon: Headphones,
    title: "Listening",
    text: "Entrenamiento con audios, consignas y estrategias para entender mejor bajo presión.",
  },
  {
    icon: PenLine,
    title: "Writing",
    text: "Modelos, planificación y devoluciones para escribir con claridad y criterio de examen.",
  },
  {
    icon: FileText,
    title: "Reading & Use of English",
    text: "Técnica, gramática y vocabulario para resolver cada parte con mejor manejo del tiempo.",
  },
] as const;

const process = [
  "Ubicamos nivel y objetivo de examen.",
  "Armamos una preparación con práctica específica.",
  "Hacemos simulacros y devoluciones para ajustar estrategia.",
] as const;

const examSupport = [
  {
    icon: ClipboardCheck,
    title: "Diagnóstico inicial",
    text: "Para definir punto de partida y recorrido.",
  },
  {
    icon: BookOpenCheck,
    title: "Práctica por parte",
    text: "Para mejorar técnica, tiempo y seguridad.",
  },
  {
    icon: Award,
    title: "Devolución clara",
    text: "Para saber qué reforzar antes de rendir.",
  },
  {
    icon: GraduationCap,
    title: "Objetivo concreto",
    text: "Para llegar con plan, no con ansiedad.",
  },
] as const;

export default function Cambridge() {
  return (
    <>
      <Helmet
        title="Preparación Cambridge en Carapachay"
        description="Preparación para exámenes Cambridge en NewSwindon: práctica de speaking, listening, writing, reading y simulacros para rendir con más seguridad."
        canonical="/cambridge"
        structuredData={{
          "@context": "https://schema.org",
          "@type": "Course",
          name: "Preparación Cambridge",
          provider: {
            "@type": "EducationalOrganization",
            name: "NewSwindon",
          },
          areaServed: "Carapachay, Buenos Aires",
        }}
      />

      <section className="organic-hero-surface course-hero relative overflow-hidden text-white">
        <div className="container relative z-10 grid gap-10 py-14 md:py-20 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div>
            <span className="section-kicker inline-flex rotate-[-2deg] border-white/20 !bg-white/10 !text-white backdrop-blur-md">
              <Award className="h-4 w-4 text-[#f6c85f]" />
              Exámenes internacionales
            </span>
            <h1 className="gradient-heading mt-6 max-w-2xl text-4xl font-bold leading-[1.02] tracking-[-0.04em] md:text-6xl">
              Preparación Cambridge con estrategia y seguimiento.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-blue-50 md:text-xl">
              Trabajamos cada parte del examen con práctica guiada, simulacros
              y devoluciones para llegar con más claridad.
            </p>
            <div className="mt-8">
              <Button
                asChild
                size="lg"
                className="btn-shine min-h-12 rounded-full bg-[#f6c85f] px-7 text-base font-bold text-[#102a5c] hover:bg-[#ffd879]"
              >
                <a href="#consulta-cambridge">
                  Consultar preparación <ArrowRight className="ml-2 h-5 w-5" />
                </a>
              </Button>
            </div>
          </div>

          <div className="rounded-[44px] border border-white/12 bg-white/10 p-6 shadow-2xl shadow-[#071a38]/30 backdrop-blur-md">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-[24px] bg-[#f6c85f] text-[#102a5c]">
                <GraduationCap className="h-8 w-8" />
              </div>
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#f6c85f]">
                  Ideal para
                </p>
                <p className="mt-1 text-2xl font-black text-white">
                  FCE, CPE y objetivos académicos
                </p>
              </div>
            </div>
            <div className="mt-6 space-y-3">
              {process.map(item => (
                <div key={item} className="flex items-center gap-3 rounded-2xl bg-white/10 p-3">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#f6c85f]" />
                  <p className="m-0 text-sm font-semibold leading-6 text-white">
                    {item}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="landing-soft-light course-section course-section-light relative overflow-hidden py-16 md:py-24">
        <div className="container mt-8">
          <div className="max-w-3xl">
            <span className="section-kicker !bg-[#102a5c] !text-white">
              Método
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-[#102a5c] md:text-5xl">
              Preparar no es repetir ejercicios: es entender cómo rendir.
            </h2>
            <p className="mt-5 text-lg leading-8 text-slate-600">
              El foco está en detectar qué falta, practicar con intención y
              llegar al examen con una estrategia concreta.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {skills.map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                className="organic-card rounded-[28px] border border-[#102a5c]/10 bg-white p-6 shadow-lg shadow-[#102a5c]/5"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff1cc] text-[#102a5c]">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 text-2xl font-bold text-[#102a5c]">
                  {title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-soft-light course-section course-section-light py-16 text-[#102a5c] md:py-24">
        <div className="container grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div>
            <span className="section-kicker !bg-[#f6c85f] !text-[#102a5c]">
              Simulacros
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] md:text-5xl">
              Medimos avance antes de llegar al examen.
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {examSupport.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-[26px] border border-white/12 bg-white/10 p-5">
                <Icon className="h-6 w-6 text-[#f6c85f]" />
                <h3 className="mt-4 text-xl font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="consulta-cambridge" className="landing-soft-contact course-section course-section-contact py-16 md:py-24">
        <div className="container grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
          <div>
            <span className="section-kicker !bg-[#f6c85f] !text-[#102a5c]">
              Consulta
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-[#102a5c] md:text-5xl">
              Contanos qué examen querés preparar.
            </h2>
            <p className="mt-5 text-lg leading-8 text-slate-600">
              Si ya tenés fecha, nivel aproximado o experiencia previa, sumalo
              en el mensaje para orientarte mejor.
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
