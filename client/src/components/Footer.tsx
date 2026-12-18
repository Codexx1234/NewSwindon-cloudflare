import { Link } from "wouter";
import {
  BookMarked,
  Clock3,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { trpc } from "@/lib/trpc";

const navLinks = [
  { href: "/", label: "Inicio" },
  { href: "/cursos", label: "Cursos" },
  { href: "/cambridge", label: "Cambridge" },
  { href: "/#nosotros", label: "Método" },
  { href: "/empresas", label: "Empresas" },
  { href: "/#contacto", label: "Contacto" },
];

const offerings = [
  "Inglés para niños, jóvenes y adultos",
  "Preparación Cambridge",
  "Talleres de conversación",
  "Ingreso a profesorados",
  "Capacitación empresarial",
];

const legalLinks = [
  { href: "/privacidad", label: "Privacidad" },
  { href: "/cookies", label: "Cookies" },
  { href: "/terminos", label: "Términos" },
  { href: "/reembolsos", label: "Pagos y reembolsos" },
];

const socialLinks = [
  { href: "https://facebook.com/newswindon", icon: Facebook, label: "Facebook" },
  { href: "https://instagram.com/newswindon", icon: Instagram, label: "Instagram" },
  { href: "https://linkedin.com/company/newswindon", icon: Linkedin, label: "LinkedIn" },
];

const hasAnalyticsConsent = () =>
  typeof window !== "undefined" &&
  window.localStorage.getItem("newswindon_cookie_consent") === "accepted";

export function Footer() {
  const { data: phone } = trpc.settings.get.useQuery({ key: "site_phone" });
  const { data: email } = trpc.settings.get.useQuery({ key: "site_email" });
  const { data: address } = trpc.settings.get.useQuery({ key: "site_address" });
  const { data: hours } = trpc.settings.get.useQuery({ key: "site_hours" });
  const trackPhoneClick = trpc.metrics.trackPhoneClick.useMutation();
  const trackEmailClick = trpc.metrics.trackEmailClick.useMutation();

  const displayPhone = phone || "15 3070-7350";
  const displayEmail = email || "swindoncollege2@gmail.com";
  const displayAddress = address || "Carapachay, Buenos Aires, Argentina";
  const displayHours = hours || "Lunes a viernes de 9:00 a 21:00";
  const currentYear = new Date().getFullYear();

  const handleNavClick = (href: string) => {
    if (!href.startsWith("/#")) return;

    const elementId = href.substring(2);
    const element = document.getElementById(elementId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
      return;
    }

    window.setTimeout(() => {
      const delayedElement = document.getElementById(elementId);
      if (delayedElement) {
        delayedElement.scrollIntoView({ behavior: "smooth" });
      }
    }, 220);
  };

  return (
    <footer className="relative overflow-hidden bg-[#0c1f31] text-[var(--text-on-dark)]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(189,116,69,0.16),transparent_28%),radial-gradient(circle_at_bottom_left,rgba(141,183,219,0.12),transparent_32%),linear-gradient(180deg,rgba(9,20,31,0.22),rgba(9,20,31,0.08))]" />
        <div className="absolute -right-16 top-8 h-48 w-48 rounded-full bg-amber-300/10 blur-3xl" />
        <div className="absolute -left-12 bottom-0 h-56 w-56 rounded-full bg-sky-300/10 blur-3xl" />
      </div>

      <div className="absolute inset-x-0 top-0 h-px bg-white/10" />

      <div className="container relative py-10 md:py-14">
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.75fr_0.9fr_0.8fr_1.05fr] lg:items-start">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/12 bg-white/10 text-amber-200 shadow-[0_16px_28px_-20px_rgba(0,0,0,0.9)]">
                <BookMarked className="h-6 w-6" />
              </div>

            <div>
              <h3 className="text-2xl text-white">NewSwindon</h3>
              <p className="text-xs uppercase tracking-[0.18em] text-white/85">English Academy</p>
            </div>
            </div>

            <p className="mt-5 max-w-md text-sm leading-7 text-white/90">
              Formación de inglés con foco en comunicación real, acompañamiento cercano y
              avance medible en cada etapa.
            </p>

            <div className="dark-glass-chip mt-5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-amber-100">
              35 años acompañando trayectorias
            </div>

            <div className="mt-6 flex gap-3">
              {socialLinks.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.label}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/12 bg-white/10 text-white/82 transition-colors hover:border-amber-300/40 hover:bg-amber-300/16 hover:text-white"
                >
                  <item.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-lg text-white">Navegación</h4>
            <ul className="mt-4 space-y-3 text-sm text-white/85">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => handleNavClick(link.href)}
                    className="transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-lg text-white">Propuesta</h4>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-white/85">
              {offerings.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-lg text-white">Legal</h4>
            <ul className="mt-4 space-y-3 text-sm text-white/85">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-lg text-white">Contacto</h4>
            <ul className="mt-4 space-y-4 text-sm leading-6 text-white/85">
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-200" />
                <a
                  href={`tel:${displayPhone.replace(/\s/g, "")}`}
                  onClick={() => {
                    if (hasAnalyticsConsent()) trackPhoneClick.mutate();
                  }}
                  className="transition-colors hover:text-white"
                >
                  {displayPhone}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-200" />
                <a
                  href={`mailto:${displayEmail}`}
                  onClick={() => {
                    if (hasAnalyticsConsent()) trackEmailClick.mutate();
                  }}
                  className="break-words transition-colors hover:text-white"
                >
                  {displayEmail}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-200" />
                <span className="break-words">{displayAddress}</span>
              </li>
              <li className="flex items-start gap-3">
                <Clock3 className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-200" />
                <span>{displayHours}</span>
              </li>
            </ul>
          </div>

        </div>
      </div>

        <div className="relative border-t border-white/10">
        <div className="container flex flex-col gap-3 py-5 text-sm text-white/80 md:flex-row md:items-center md:justify-between">
          <p>© {currentYear} NewSwindon. Todos los derechos reservados.</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/privacidad" className="hover:text-white">
              Privacidad
            </Link>
            <Link href="/cookies" className="hover:text-white">
              Cookies
            </Link>
            <Link href="/terminos" className="hover:text-white">
              Términos
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
