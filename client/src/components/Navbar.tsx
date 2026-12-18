import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Mail, MapPin, Menu, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import { BrandMark } from "@/components/BrandMark";
import { buildWhatsAppUrl } from "@/lib/contactLinks";

const navLinks = [
  { href: "/", label: "Inicio" },
  { href: "/cursos", label: "Cursos" },
  { href: "/cambridge", label: "Cambridge" },
  { href: "/#nosotros", label: "Método" },
  { href: "/empresas", label: "Empresas" },
  { href: "/#contacto", label: "Contacto" },
];

const hasAnalyticsConsent = () =>
  typeof window !== "undefined" &&
  window.localStorage.getItem("newswindon_cookie_consent") === "accepted";

export function Navbar() {
  const { data: phone } = trpc.settings.get.useQuery({ key: "site_phone" });
  const { data: email } = trpc.settings.get.useQuery({ key: "site_email" });
  const trackWhatsAppClick = trpc.metrics.trackWhatsAppClick.useMutation();
  const trackEmailClick = trpc.metrics.trackEmailClick.useMutation();
  const trackMapClick = trpc.metrics.trackMapClick.useMutation();
  const displayPhone = phone || "15 3070-7350";
  const displayEmail = email || "swindoncollege2@gmail.com";
  const [isScrolled, setIsScrolled] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [location] = useLocation();
  const whatsappUrl = buildWhatsAppUrl(displayPhone, location);
  const address = "Carlos Tejedor 3062, Munro, Buenos Aires, Argentina";
  const mapUrl = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(address);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleNavClick = (href: string) => {
    setIsOpen(false);

    if (href.startsWith("/#")) {
      const elementId = href.substring(2);

      if (location === "/") {
        const element = document.getElementById(elementId);
        if (element) {
          element.scrollIntoView({ behavior: "smooth" });
        }
      } else {
        window.setTimeout(() => {
          const element = document.getElementById(elementId);
          if (element) {
            element.scrollIntoView({ behavior: "smooth" });
          }
        }, 220);
      }

      return;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isLinkActive = (href: string) => {
    if (href === "/") {
      return location === "/";
    }

    return href === location;
  };

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-50 w-full border-b transition-all duration-300",
          isScrolled
            ? "border-[rgba(17,31,49,0.08)] bg-white shadow-sm"
            : "border-transparent bg-white"
        )}
      >
        <div className="container">
          <nav className="flex min-h-[4.5rem] items-center justify-between gap-3 py-2 md:min-h-[4.9rem] md:gap-5">
            <Link
              href="/"
              aria-label="NewSwindon, volver al inicio"
              className="group flex shrink-0 items-center gap-3"
            >
              <BrandMark className="transition-transform group-hover:scale-[1.02]" />
            </Link>

            <nav
              aria-label="Navegación principal"
          className="hidden items-center gap-1 lg:flex"
            >
              {navLinks.map(link => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => handleNavClick(link.href)}
                  data-active={isLinkActive(link.href)}
                  aria-current={isLinkActive(link.href) ? "page" : undefined}
                  className={cn(
                    "nav-link rounded-full px-3 py-2 text-sm font-semibold transition-colors xl:px-3.5",
                    isLinkActive(link.href)
                      ? "bg-[#102a5c] text-white shadow-sm"
                      : "text-slate-600 hover:bg-[rgba(23,50,77,0.04)] hover:text-slate-900"
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="hidden items-center gap-2 xl:flex">
              <Button
                asChild
                size="sm"
                className="rounded-full bg-[#c76f4f] px-5 font-bold text-white shadow-md shadow-[#c76f4f]/20 hover:bg-[#b85f42]"
              >
                <a
                  href="/#contacto"
                  onClick={() => handleNavClick("/#contacto")}
                >
                  Hablemos
                </a>
              </Button>
            </div>

            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild className="lg:hidden">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-xl border border-slate-900/8 bg-white/70 text-[var(--primary)] shadow-sm hover:bg-white"
                  aria-label="Abrir menú de navegación"
                >
                  <Menu className="h-6 w-6" />
                  <span className="sr-only">Abrir menú</span>
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-[min(88vw,360px)] border-l border-[rgba(23,50,77,0.1)] bg-[#fffdf9] p-6 shadow-2xl"
              >
                <div className="flex h-full flex-col">
                  <div className="flex items-center pb-8">
                    <BrandMark />
                  </div>

                  <nav
                    aria-label="Navegación principal"
                    className="flex flex-col gap-2 border-y border-slate-900/8 py-5"
                  >
                    {navLinks.map(link => (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => handleNavClick(link.href)}
                        aria-current={
                          isLinkActive(link.href) ? "page" : undefined
                        }
                        className={cn(
                          "rounded-xl border border-transparent px-4 py-3 text-base font-semibold transition-colors",
                          isLinkActive(link.href)
                            ? "bg-[rgba(23,50,77,0.06)] text-[var(--primary)]"
                            : "text-slate-600 hover:bg-[rgba(23,50,77,0.04)] hover:text-slate-900"
                        )}
                      >
                        {link.label}
                      </Link>
                    ))}
                  </nav>

                  <div className="mt-auto rounded-[24px] border border-[rgba(23,50,77,0.08)] bg-[rgba(231,239,244,0.45)] p-5">
                    <div className="space-y-4 text-sm">
                      <a
                        href={mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          if (hasAnalyticsConsent()) trackMapClick.mutate();
                        }}
                        className="flex items-start gap-3 font-semibold text-[#102a5c] transition-colors hover:text-[#246bce]"
                      >
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#c76f4f]" />
                        <span>{address}<span className="mt-0.5 block text-xs font-medium text-slate-500">Ver en Google Maps</span></span>
                      </a>
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          if (hasAnalyticsConsent()) trackWhatsAppClick.mutate();
                        }}
                        className="flex items-center gap-3 text-slate-700 transition-colors hover:text-[#128C4A]"
                      >
                        <MessageCircle className="h-4 w-4 text-[#25D366]" />
                        <span>WhatsApp · {displayPhone}</span>
                      </a>
                      <a
                        href={`mailto:${displayEmail}`}
                        onClick={() => {
                          if (hasAnalyticsConsent()) trackEmailClick.mutate();
                        }}
                        className="flex items-center gap-3 text-slate-700 transition-colors hover:text-[#246bce]"
                      >
                        <Mail className="h-4 w-4 text-[var(--accent-dark)]" />
                        <span>{displayEmail}</span>
                      </a>
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </nav>
        </div>
      </header>
    </>
  );
}
