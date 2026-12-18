import type { ElementType } from "react";
import {
  ArrowRight,
  Award,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  Check,
  Handshake,
  Mail,
  MessageCircle,
  MapPin,
  Phone,
  Presentation,
  Target,
  Users,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContactForm } from "@/components/ContactForm";
import { Helmet } from "@/components/Helmet";
import { WaveDivider } from "@/components/WaveDivider";
import {
  useCounterAnimation,
  useScrollAnimation,
} from "@/hooks/useScrollAnimation";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { MapView } from "@/components/Map";

const images = {
  hero: "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1200&q=82",
  workshop:
    "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1000&q=80",
  planning:
    "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1000&q=80",
  conversation:
    "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80",
};

const outcomes = [
  {
    icon: MessageCircle,
    title: "Más claridad",
    text: "Reuniones, mails y llamadas con menos vueltas y más seguridad.",
  },
  {
    icon: Presentation,
    title: "Mejores conversaciones",
    text: "Práctica sobre situaciones que el equipo realmente enfrenta.",
  },
  {
    icon: BarChart3,
    title: "Progreso visible",
    text: "Objetivos, seguimiento y reportes útiles para tomar decisiones.",
  },
];

const realUseCases = [
  { text: "Could you clarify that?", tone: "yellow", rotate: "-rotate-2" },
  { text: "Let me walk you through it.", tone: "coral", rotate: "rotate-2" },
  { text: "I’ll follow up by email.", tone: "blue", rotate: "-rotate-1" },
  { text: "We need a quick win.", tone: "cream", rotate: "rotate-1" },
];

const process = [
  {
    number: "01",
    title: "Diagnóstico",
    text: "Entendemos roles, nivel y momentos donde el idioma destraba el trabajo.",
    icon: Target,
  },
  {
    number: "02",
    title: "Diseño",
    text: "Armamos un recorrido viable para la agenda, el formato y el objetivo del equipo.",
    icon: BriefcaseBusiness,
  },
  {
    number: "03",
    title: "Práctica",
    text: "Trabajamos con materiales y escenas reales de reuniones, clientes y presentaciones.",
    icon: Video,
  },
  {
    number: "04",
    title: "Seguimiento",
    text: "Medimos avances, compartimos reportes y ajustamos el plan cuando hace falta.",
    icon: BarChart3,
  },
];

function ImageFrame({
  src,
  alt,
  className = "",
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <ResponsiveImage
      src={src}
      alt={alt}
      width={900}
      height={650}
      sizes="(min-width: 1024px) 50vw, 100vw"
      loading="lazy"
      decoding="async"
      className={cn("h-full w-full object-cover", className)}
    />
  );
}

function Hero() {
  return (
    <section className="organic-hero-surface relative overflow-hidden text-white">
      <div
        aria-hidden="true"
        className="absolute -right-28 -top-32 h-80 w-80 rounded-full border-[32px] border-[#f6c85f]/20"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-[-9rem] left-[-5rem] h-72 w-72 rounded-full bg-[#246bce]/30 blur-2xl"
      />
      <div className="container relative z-10 grid gap-10 py-14 md:py-20 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-16 lg:py-24">
        <div className="reveal-on-load max-w-2xl">
          <span className="section-kicker inline-flex rotate-[-2deg] border-white/20 !bg-white/10 font-handwriting text-lg !text-white backdrop-blur-md">
            <Building2 className="h-4 w-4 text-[#f6c85f]" /> Formación para
            empresas
          </span>
          <h1 className="gradient-heading mt-6 max-w-xl text-4xl font-bold leading-[1.02] tracking-[-0.04em] text-white md:text-6xl">
            Que el inglés deje de frenar a tu equipo.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-blue-50 md:text-xl">
            Entrenamos las conversaciones que hacen avanzar el trabajo:
            reuniones, clientes, mails, presentaciones y liderazgo.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="btn-shine min-h-12 rounded-full bg-[#f26b5b] px-7 text-base font-bold text-white shadow-xl shadow-[#071a38]/30 hover:bg-[#ff806d]"
            >
              <a href="#contacto-empresas">
                Contanos el desafío <ArrowRight className="ml-2 h-5 w-5" />
              </a>
            </Button>
            <a
              href="#como-trabajamos"
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/30 px-6 font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c85f]"
            >
              Ver cómo trabajamos
            </a>
          </div>
          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-blue-50">
            {[
              "Online, in-company o mixto",
              "Grupos por objetivo",
              "Seguimiento para RR. HH.",
            ].map(item => (
              <span key={item} className="inline-flex items-center gap-2">
                <Check className="h-4 w-4 text-[#f6c85f]" />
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
              src={images.hero}
              alt="Equipo profesional colaborando en una reunión"
              width={1200}
              height={900}
              sizes="(min-width: 1024px) 50vw, 100vw"
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#071a38]/75 via-transparent to-transparent"
            />
          </div>
          <div className="absolute -bottom-5 left-4 max-w-[270px] rotate-[-3deg] rounded-2xl bg-white p-4 text-[#102a5c] shadow-xl lg:-left-8 lg:bottom-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#f26b5b]">
              Dato verificable
            </p>
            <p className="mt-1 text-2xl font-extrabold">30+ años</p>
            <p className="text-sm leading-5 text-slate-600">
              acompañando procesos de aprendizaje en New Swindon.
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

function Outcomes() {
  return (
    <section className="relative overflow-hidden bg-[#fff9f2] py-16 md:py-24">
      <div
        aria-hidden="true"
        className="absolute right-[-4rem] top-12 h-48 w-48 rounded-full bg-[#f26b5b]/10 blur-3xl"
      />
      <div className="container relative">
        <div className="max-w-3xl">
          <span className="section-kicker !bg-[#f6c85f] !text-[#102a5c]">
            El problema real
          </span>
          <h2 className="mt-5 max-w-2xl text-3xl font-bold tracking-[-0.03em] text-[#102a5c] md:text-5xl">
            No es “hacer un curso”. Es poder trabajar mejor.
          </h2>
          <p className="mt-5 text-lg leading-8 text-slate-600">
            Cuando el equipo encuentra las palabras, baja la fricción: se decide
            más rápido, se explica mejor y se gana confianza frente a clientes y
            colegas.
          </p>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {outcomes.map(({ icon: Icon, title, text }, index) => (
            <article
              key={title}
              className={cn(
                "organic-card reveal-on-scroll section-shell group border border-[#102a5c]/10 bg-white p-6 text-[#102a5c] shadow-lg shadow-[#102a5c]/5 transition-transform motion-safe:hover:-translate-y-1",
                index === 0 && "md:-rotate-[0.8deg]",
                index === 1 && "md:translate-y-4 md:rotate-[0.8deg]",
                index === 2 && "md:-rotate-[0.5deg]"
              )}
            >
              <div
                className={cn(
                  "mb-5 h-1.5 w-16 rounded-full",
                  index === 0 && "bg-[#f6c85f]",
                  index === 1 && "bg-[#f26b5b]",
                  index === 2 && "bg-[#246bce]"
                )}
              />
              <div
                className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-2xl",
                  index === 0 && "bg-[#fff1cc] text-[#7a6210]",
                  index === 1 && "bg-[#ffe5df] text-[#9e3326]",
                  index === 2 && "bg-[#e7f0ff] text-[#246bce]"
                )}
              >
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mt-6 text-xl font-bold text-[#102a5c]">
                {title}
              </h3>
              <p className="mt-3 leading-7 text-slate-600">
                {text}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function UseCases() {
  return (
    <section className="relative overflow-hidden bg-white py-16 md:py-24">
      <WaveDivider position="top" color="#fff9f2" />
      <div className="container relative mt-6 grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div className="relative h-[360px] md:h-[460px]">
          <div
            aria-hidden="true"
            className="absolute -left-7 top-8 h-40 w-40 rounded-full bg-[#246bce]/10 blur-2xl"
          />
          <div className="absolute left-3 top-0 h-[280px] w-[76%] overflow-hidden rounded-[28px_56px_30px_58px] shadow-xl md:h-[350px]">
            <ImageFrame
              src={images.workshop}
              alt="Personas participando de una capacitación corporativa"
            />
          </div>
          <div className="absolute bottom-0 right-0 h-[190px] w-[58%] overflow-hidden rounded-[56px_24px_52px_26px] border-8 border-white shadow-xl md:h-[230px]">
            <ImageFrame
              src={images.conversation}
              alt="Equipo conversando durante una actividad"
            />
          </div>
          <div className="absolute bottom-16 left-0 rounded-2xl bg-[#f26b5b] px-5 py-4 text-white shadow-lg md:left-[-18px]">
            <p className="text-2xl font-extrabold">100%</p>
            <p className="text-sm font-semibold">a medida</p>
          </div>
        </div>
        <div className="min-w-0">
          <span className="section-kicker !bg-[#102a5c] !text-white">
            Uso real, práctica real
          </span>
          <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-[#102a5c] md:text-5xl">
            Del “entiendo” al “me animo a decirlo”.
          </h2>
          <p className="mt-5 text-lg leading-8 text-slate-600">
            La clase se construye alrededor de lo que el equipo necesita
            resolver. No usamos una grilla genérica: elegimos escenas,
            vocabulario y objetivos que tengan sentido para cada organización.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
            {realUseCases.map(item => (
              <div
                key={item.text}
                className={cn(
                  "organic-card rounded-xl p-4 font-handwriting text-xl font-bold shadow-md transition-transform motion-safe:hover:-translate-y-1",
                  item.rotate,
                  item.tone === "yellow" && "bg-[#f6c85f] text-[#102a5c]",
                  item.tone === "coral" && "bg-[#f26b5b] text-white",
                  item.tone === "blue" && "bg-[#e7f0ff] text-[#102a5c]",
                  item.tone === "cream" && "bg-[#fff1df] text-[#102a5c]"
                )}
              >
                {item.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function HowWeWork() {
  return (
    <section
      id="como-trabajamos"
      className="relative overflow-hidden bg-[#102a5c] py-16 text-white md:py-24"
    >
      <div
        aria-hidden="true"
        className="absolute -right-24 top-12 h-80 w-80 rounded-full border-[44px] border-[#246bce]/35"
      />
      <div className="container relative">
        <div className="max-w-2xl">
          <span className="section-kicker !bg-[#f6c85f] !text-[#102a5c]">
            Una implementación simple
          </span>
          <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-white md:text-5xl">
            Un plan claro, sin sumar trabajo a RR. HH.
          </h2>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {process.map(({ number, title, text, icon: Icon }, index) => (
            <article
              key={number}
              className={cn(
                "organic-card reveal-on-scroll relative overflow-hidden rounded-[26px] p-6",
                index % 2 === 0
                  ? "bg-white text-[#102a5c]"
                  : "bg-[#246bce] text-white"
              )}
            >
              <span className="absolute right-4 top-1 text-6xl font-black opacity-10">
                {number}
              </span>
              <div
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-xl",
                  index % 2 === 0 ? "bg-[#f6c85f]" : "bg-white/15"
                )}
              >
                <Icon
                  className={cn(
                    "h-5 w-5",
                    index % 2 === 0 ? "text-[#102a5c]" : "text-white"
                  )}
                />
              </div>
              <h3 className="mt-7 text-xl font-bold">{title}</h3>
              <p
                className={cn(
                  "mt-3 leading-7",
                  index % 2 === 0 ? "text-slate-600" : "text-blue-50"
                )}
              >
                {text}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Stats() {
  const { ref, isVisible } = useScrollAnimation<HTMLDivElement>();
  return (
    <section className="bg-[#fff9f2] py-12 md:py-16">
      <div className="container">
        <div
          ref={ref}
          className={cn(
            "organic-stats-band grid gap-5 rounded-[32px] p-6 shadow-xl shadow-[#102a5c]/10 md:grid-cols-4 md:p-8 fade-in-up",
            isVisible && "visible"
          )}
        >
          {[
            [Award, 30, "+", "años de experiencia"],
            [Building2, 50, "+", "organizaciones acompañadas"],
            [Users, 500, "+", "profesionales formados"],
            [Handshake, 100, "%", "programas a medida"],
          ].map(([icon, target, suffix, label]) => (
            <StatItem
              key={label as string}
              icon={icon as ElementType}
              target={target as number}
              suffix={suffix as string}
              label={label as string}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function StatItem({
  icon: Icon,
  target,
  suffix,
  label,
}: {
  icon: ElementType;
  target: number;
  suffix: string;
  label: string;
}) {
  const { count, ref } = useCounterAnimation<HTMLDivElement>(target, 1800);
  return (
    <div className="flex items-center gap-3 text-[#102a5c]">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/75">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <div ref={ref} className="text-2xl font-black">
          {count}
          {suffix}
        </div>
        <p className="mb-0 text-sm font-semibold">{label}</p>
      </div>
    </div>
  );
}

function ContactSection() {
  const { data: phone } = trpc.settings.get.useQuery({ key: "site_phone" });
  const { data: email } = trpc.settings.get.useQuery({ key: "site_email" });
  const { data: hours } = trpc.settings.get.useQuery({ key: "site_hours" });
  const { data: address } = trpc.settings.get.useQuery({ key: "site_address" });
  const { data: latitude } = trpc.settings.get.useQuery({
    key: "site_latitude",
  });
  const { data: longitude } = trpc.settings.get.useQuery({
    key: "site_longitude",
  });
  const displayPhone = phone || "15 3070-7350";
  const displayEmail = email || "swindoncollege2@gmail.com";
  const displayAddress = address || "Carapachay, Buenos Aires, Argentina";
  const displayHours = hours || "Lunes a Viernes: 9:00 - 20:00";
  const mapLatitude = latitude ? Number(latitude) : undefined;
  const mapLongitude = longitude ? Number(longitude) : undefined;

  return (
    <section
      id="contacto-empresas"
      className="relative overflow-hidden bg-[#fff9f2] py-16 md:py-24"
    >
      <div
        aria-hidden="true"
        className="absolute bottom-[-6rem] left-[-4rem] h-64 w-64 rounded-full bg-[#246bce]/10 blur-3xl"
      />
      <div className="container relative grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
        <div className="pt-3">
          <span className="section-kicker !bg-[#f26b5b] !text-white">
            Hablemos del desafío
          </span>
          <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-[#102a5c] md:text-5xl">
            Contanos qué necesita hoy tu equipo.
          </h2>
          <p className="mt-5 text-lg leading-8 text-slate-600">
            Con cinco datos alcanza para empezar. Te respondemos con una primera
            orientación, sin compromiso.
          </p>
          <div className="mt-9 space-y-3">
            <a
              href={`tel:${displayPhone.replace(/\s/g, "")}`}
              className="flex min-h-14 items-center gap-3 rounded-2xl bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
            >
              <Phone className="h-5 w-5 text-[#246bce]" />
              <span className="font-semibold text-[#102a5c]">
                {displayPhone}
              </span>
            </a>
            <a
              href={`mailto:${displayEmail}`}
              className="flex min-h-14 items-center gap-3 rounded-2xl bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
            >
              <Mail className="h-5 w-5 text-[#246bce]" />
              <span className="break-all font-semibold text-[#102a5c]">
                {displayEmail}
              </span>
            </a>
            <div className="flex min-h-14 items-start gap-3 rounded-2xl bg-white p-4 shadow-sm">
              <MapPin
                className="mt-0.5 h-5 w-5 shrink-0 text-[#246bce]"
                aria-hidden="true"
              />
              <span className="break-words font-semibold text-[#102a5c]">
                {displayAddress}
              </span>
            </div>
            <div className="flex min-h-14 items-start gap-3 rounded-2xl bg-white p-4 shadow-sm">
              <CalendarClock
                className="mt-0.5 h-5 w-5 shrink-0 text-[#246bce]"
                aria-hidden="true"
              />
              <span className="font-semibold text-[#102a5c]">
                {displayHours}
              </span>
            </div>
          </div>
        </div>
        <div className="relative min-w-0 space-y-5 lg:pt-3">
          <div
            aria-hidden="true"
            className="absolute -right-5 -top-5 h-24 w-24 rounded-full bg-[#f6c85f]"
          />
          <MapView
            address={displayAddress}
            lat={mapLatitude}
            lng={mapLongitude}
            className="border-white shadow-2xl shadow-[#102a5c]/15"
          />
          <div className="relative rounded-[30px] bg-white p-2 shadow-2xl shadow-[#102a5c]/10 md:p-3">
            <ContactForm contactType="empresa" />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Empresas() {
  return (
    <>
      <Helmet
        title="Inglés para Empresas"
        description="Programas de inglés para empresas: diagnóstico, reuniones, atención al cliente, presentaciones y propuestas a medida para equipos."
      />
      <Hero />
      <Outcomes />
      <UseCases />
      <HowWeWork />
      <Stats />
      <ContactSection />
    </>
  );
}
