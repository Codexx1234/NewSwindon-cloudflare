import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  BookOpen,
  GraduationCap,
  Mail,
  Menu,
  Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";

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
  const trackPhoneClick = trpc.metrics.trackPhoneClick.useMutation();
  const trackEmailClick = trpc.metrics.trackEmailClick.useMutation();
  const displayPhone = phone || "15 3070-7350";
  const displayEmail = email || "swindoncollege2@gmail.com";

  const [isScrolled, setIsScrolled] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [location] = useLocation();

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
      <div className="hidden border-b border-white/10 bg-[#0f2438] text-white md:block">
        <div className="container flex items-center justify-between gap-6 py-2 text-sm">
          <div className="flex items-center gap-6">
            <a
              href={`tel:${displayPhone.replace(/\s/g, "")}`}
              onClick={() => {
                    if (hasAnalyticsConsent()) trackPhoneClick.mutate();
                  }}
              className="flex items-center gap-2 text-white/90 transition-opacity hover:opacity-80"
            >
              <Phone className="h-4 w-4 text-amber-300" />
              <span>{displayPhone}</span>
            </a>
            <a
              href={`mailto:${displayEmail}`}
              onClick={() => {
                    if (hasAnalyticsConsent()) trackEmailClick.mutate();
                  }}
              className="flex items-center gap-2 text-white/90 transition-opacity hover:opacity-80"
            >
              <Mail className="h-4 w-4 text-amber-300" />
              <span>{displayEmail}</span>
            </a>
          </div>
          <div className="flex items-center gap-2 text-white/90">
            <span>
              Formación de inglés con foco en comunicación y resultados
            </span>
          </div>
        </div>
      </div>

      <header
        className={cn(
          "sticky top-0 z-50 w-full border-b transition-all duration-300",
          isScrolled
            ? "border-[rgba(17,31,49,0.08)] bg-[rgba(255,252,247,0.94)] shadow-sm backdrop-blur-xl"
            : "border-transparent bg-[rgba(255,252,247,0.82)] backdrop-blur-md"
        )}
      >
        <div className="container">
          <nav className="flex min-h-[4.5rem] items-center justify-between gap-3 py-2 md:min-h-[4.9rem] md:gap-5">
            <Link
              href="/"
              aria-label="NewSwindon, volver al inicio"
              className="group flex shrink-0 items-center gap-3"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--primary)] text-white shadow-lg shadow-slate-900/15 ring-4 ring-white/70 transition-transform group-hover:scale-[1.04] md:h-12 md:w-12">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-extrabold text-slate-900 md:text-xl">
                  NewSwindon
                </span>
                <span className="text-xs uppercase tracking-[0.18em] text-slate-500">
                  English Academy
                </span>
              </div>
            </Link>

            <nav
              aria-label="Navegación principal"
              className="hidden items-center gap-1 rounded-2xl border border-slate-900/5 bg-white/55 p-1 shadow-sm lg:flex"
            >
              {navLinks.map(link => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => handleNavClick(link.href)}
                  data-active={isLinkActive(link.href)}
                  aria-current={isLinkActive(link.href) ? "page" : undefined}
                  className={cn(
                    "nav-link rounded-xl px-3 py-2 text-sm font-semibold transition-colors xl:px-3.5",
                    isLinkActive(link.href)
                      ? "bg-[rgba(23,50,77,0.06)] text-[var(--primary)]"
                      : "text-slate-600 hover:bg-[rgba(23,50,77,0.04)] hover:text-slate-900"
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="hidden items-center gap-2 xl:flex">
              <div className="hidden rounded-full border border-[rgba(23,50,77,0.1)] bg-white/75 px-3 py-2 text-[0.68rem] font-extrabold uppercase tracking-[0.14em] text-slate-500 2xl:block">
                35 años de trayectoria
              </div>
              <Button
                asChild
                size="sm"
                className="rounded-xl bg-[var(--primary)] px-4 font-bold text-white shadow-md shadow-slate-900/10 hover:bg-[var(--primary-light)]"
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
                  <div className="flex items-center gap-3 pb-8">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--primary)] text-white">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-lg font-extrabold text-slate-900">
                        NewSwindon
                      </p>
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                        English Academy
                      </p>
                    </div>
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
                    <div className="space-y-3 text-sm">
                      <a
                        href={`tel:${displayPhone.replace(/\s/g, "")}`}
                        onClick={() => {
                    if (hasAnalyticsConsent()) trackPhoneClick.mutate();
                  }}
                        className="flex items-center gap-3 text-slate-700"
                      >
                        <Phone className="h-4 w-4 text-[var(--accent-dark)]" />
                        <span>{displayPhone}</span>
                      </a>
                      <a
                        href={`mailto:${displayEmail}`}
                        onClick={() => {
                    if (hasAnalyticsConsent()) trackEmailClick.mutate();
                  }}
                        className="flex items-center gap-3 text-slate-700"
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
