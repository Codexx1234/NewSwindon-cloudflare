import type { ElementType } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContactForm } from "@/components/ContactForm";
import { Helmet } from "@/components/Helmet";

export type ProgramLandingData = {
  canonical: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  heroTitle: string;
  heroText: string;
  courseInterest: string;
  idealFor: string[];
  outcomes: Array<{
    icon: ElementType;
    title: string;
    text: string;
  }>;
  method: Array<{
    title: string;
    text: string;
  }>;
  contactTitle: string;
  contactText: string;
};

export function ProgramLanding({ data }: { data: ProgramLandingData }) {
  return (
    <>
      <Helmet
        title={data.metaTitle}
        description={data.metaDescription}
        canonical={data.canonical}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "Course",
          name: data.title,
          description: data.metaDescription,
          provider: {
            "@type": "EducationalOrganization",
            name: "NewSwindon",
          },
          areaServed: "Carapachay, Buenos Aires",
        }}
      />

      <section className="organic-hero-surface course-hero relative overflow-hidden text-white">
        <div className="container relative z-10 grid gap-10 py-14 md:py-20 lg:grid-cols-[0.94fr_1.06fr] lg:items-center">
          <div>
            <span className="section-kicker inline-flex rotate-[-2deg] border-white/20 !bg-white/10 !text-white backdrop-blur-md">
              <Sparkles className="h-4 w-4 text-[#f6c85f]" />
              {data.eyebrow}
            </span>
            <h1 className="gradient-heading mt-6 max-w-2xl text-4xl font-bold leading-[1.02] tracking-[-0.04em] md:text-6xl">
              {data.heroTitle}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-blue-50 md:text-xl">
              {data.heroText}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="btn-shine min-h-12 rounded-full bg-[#f6c85f] px-7 text-base font-bold text-[#102a5c] hover:bg-[#ffd879]"
              >
                <a href="#consulta-programa">
                  Consultar este curso <ArrowRight className="ml-2 h-5 w-5" />
                </a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="min-h-12 rounded-full border-white/30 bg-white/10 px-7 text-base font-bold text-white hover:bg-white/15"
              >
                <Link href="/cursos">Ver todos los cursos</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-[42px] border border-white/12 bg-white/10 p-5 shadow-2xl shadow-[#071a38]/30 backdrop-blur-md">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#f6c85f]">
              Ideal para
            </p>
            <div className="mt-5 space-y-3">
              {data.idealFor.map(item => (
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
              Objetivos
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-[#102a5c] md:text-5xl">
              Qué trabajamos en este recorrido
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {data.outcomes.map(({ icon: Icon, title, text }) => (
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
        <div className="container grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
          <div>
            <span className="section-kicker !bg-[#f6c85f] !text-[#102a5c]">
              Método
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] md:text-5xl">
              Un camino simple, con seguimiento.
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {data.method.map(item => (
              <div key={item.title} className="rounded-[26px] border border-white/12 bg-white/10 p-5">
                <ClipboardCheck className="h-6 w-6 text-[#f6c85f]" />
                <h3 className="mt-4 text-xl font-bold">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="consulta-programa" className="landing-soft-contact course-section course-section-contact py-16 md:py-24">
        <div className="container grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
          <div>
            <span className="section-kicker !bg-[#f6c85f] !text-[#102a5c]">
              Consulta
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-[#102a5c] md:text-5xl">
              {data.contactTitle}
            </h2>
            <p className="mt-5 text-lg leading-8 text-slate-600">
              {data.contactText}
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#102a5c] shadow-sm">
              <MessageCircle className="h-4 w-4 text-[#c76f4f]" />
              Respondemos por email o WhatsApp
            </div>
          </div>
          <div className="rounded-[30px] bg-white p-4 shadow-2xl shadow-[#102a5c]/10">
            <ContactForm defaultCourseInterest={data.courseInterest} />
          </div>
        </div>
      </section>
    </>
  );
}
