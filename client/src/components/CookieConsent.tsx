import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "newswindon_cookie_consent";

type ConsentValue = "accepted" | "rejected";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setVisible(!window.localStorage.getItem(STORAGE_KEY));
  }, []);

  const saveConsent = (value: ConsentValue) => {
    window.localStorage.setItem(STORAGE_KEY, value);
    window.dispatchEvent(
      new CustomEvent("newswindon-cookie-consent", { detail: value })
    );
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[70] mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-4 text-slate-800 shadow-2xl md:bottom-6 md:flex md:items-center md:gap-4 md:p-5"
      role="dialog"
      aria-live="polite"
      aria-label="Preferencias de cookies"
    >
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-bold text-slate-950">
          Preferencias de privacidad
        </h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Usamos cookies necesarias para que el sitio funcione y, si aceptás,
          mediciones simples para mejorar contenidos y canales de contacto.
          Podés leer los{" "}
          <Link className="font-semibold text-[var(--primary)] underline" href="/legal#terminos">
            términos y condiciones
          </Link>
          {" "}y la{" "}
          <Link className="font-semibold text-[var(--primary)] underline" href="/legal#privacidad">
            política de privacidad
          </Link>
          .
        </p>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row md:mt-0">
        <Button
          type="button"
          variant="outline"
          onClick={() => saveConsent("rejected")}
        >
          Rechazar
        </Button>
        <Button type="button" onClick={() => saveConsent("accepted")}>
          Aceptar
        </Button>
      </div>
    </aside>
  );
}
