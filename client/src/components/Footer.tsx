import { Link } from "wouter";
import { BrandMark } from "@/components/BrandMark";
import {
  Clock3,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
  MapPin,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { buildWhatsAppUrl } from "@/lib/contactLinks";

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
  const whatsappUrl = buildWhatsAppUrl(displayPhone, "/");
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
    <footer className="relative overflow-hidden bg-[#fbf7f0] text-[#102a5c]">
      <div className="container relative py-10 md:py-14">
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.75fr_0.9fr_1.05fr] lg:items-start">
          <div>
            <div className="flex items-center">
              <BrandMark />
            </div>

            <p className="mt-5 max-w-md text-sm leading-7 text-[#38506f]">
              Formación de inglés con foco en comunicación real, acompañamiento cercano y
              avance medible en cada etapa.
            </p>

            <div className="inline-flex rounded-full border border-[#d7b36a]/50 bg-[#fffaf0] px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#8b5a20]">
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
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[#d8cdbd] bg-white text-[#102a5c] transition-colors hover:border-[#c76f4f] hover:bg-[#fff4df]"
                >
                  <item.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-lg text-[#102a5c]">Navegación</h4>
            <ul className="mt-4 space-y-3 text-sm text-[#38506f]">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => handleNavClick(link.href)}
                    className="transition-colors hover:text-[#c76f4f]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-lg text-[#102a5c]">Propuesta</h4>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-[#38506f]">
              {offerings.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-lg text-[#102a5c]">Contacto</h4>
            <ul className="mt-4 space-y-4 text-sm leading-6 text-[#38506f]">
              <li className="flex items-start gap-3">
                <MessageCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#25D366]" />
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (hasAnalyticsConsent()) trackPhoneClick.mutate();
                  }}
                  className="transition-colors hover:text-[#c76f4f]"
                >
                  {displayPhone}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#c76f4f]" />
                <a
                  href={`mailto:${displayEmail}`}
                  onClick={() => {
                    if (hasAnalyticsConsent()) trackEmailClick.mutate();
                  }}
                  className="break-words transition-colors hover:text-[#c76f4f]"
                >
                  {displayEmail}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#c76f4f]" />
                <span className="break-words">{displayAddress}</span>
              </li>
              <li className="flex items-start gap-3">
                <Clock3 className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#c76f4f]" />
                <span>{displayHours}</span>
              </li>
            </ul>
          </div>

        </div>
      </div>

      <div className="relative border-t border-[#d9cfbf] bg-[#fbf7f0]">
        <div className="container flex flex-col gap-3 py-5 text-sm text-[#38506f] md:flex-row md:items-center md:justify-between">
          <p>© {currentYear} NewSwindon. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  );
}
