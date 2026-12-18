import { MessageCircle, Phone } from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { buildWhatsAppUrl, getContextualContactHref } from "@/lib/contactLinks";

export function MobileContactBar() {
  const [location] = useLocation();
  const { data: phone } = trpc.settings.get.useQuery({ key: "site_phone" });
  const trackWhatsAppClick = trpc.metrics.trackWhatsAppClick.useMutation();
  const displayPhone = phone || "15 3070-7350";
  const contactHref = getContextualContactHref(location);
  const whatsappUrl = buildWhatsAppUrl(displayPhone, location);

  return (
    <div
      className="public-mobile-contact-bar fixed inset-x-0 bottom-0 z-[45] border-t border-slate-200/80 bg-white/95 px-3 pt-2 shadow-[0_-8px_30px_rgba(15,36,56,0.12)] backdrop-blur-xl md:hidden"
      data-testid="mobile-contact-bar"
    >
      <div className="mx-auto flex max-w-lg items-center gap-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)]">
        <a
          href={contactHref}
          className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[var(--primary-light)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--primary)]/25"
        >
          <Phone className="h-4 w-4" aria-hidden="true" />
          Hablemos
        </a>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackWhatsAppClick.mutate()}
          aria-label="Contactar por WhatsApp"
          data-testid="mobile-whatsapp"
          className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#25D366]/30 bg-[#25D366]/10 px-3 text-sm font-extrabold text-[#128C4A] transition-colors hover:bg-[#25D366]/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/25"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          WhatsApp
        </a>
      </div>
    </div>
  );
}
