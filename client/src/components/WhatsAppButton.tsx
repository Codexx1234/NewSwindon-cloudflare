import { useState } from "react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import { buildWhatsAppUrl } from "@/lib/contactLinks";

export function WhatsAppButton() {
  const [location] = useLocation();
  const { data: phone } = trpc.settings.get.useQuery({ key: "site_phone" });
  const displayPhone = phone || "15 3070-7350";
  const [isHovered, setIsHovered] = useState(false);
  const trackClick = trpc.metrics.trackWhatsAppClick.useMutation();

  const whatsappUrl = buildWhatsAppUrl(displayPhone, location);

  const handleClick = () => {
    trackClick.mutate();
  };

  return (
    <div className="fixed bottom-[5.75rem] left-4 z-50 hidden items-center gap-3 flex-row-reverse md:flex md:bottom-6 md:left-6">
      {/* Tooltip */}
      <div
        id="whatsapp-tooltip"
        role="status"
        className={cn(
          "whatsapp-tooltip bg-white text-foreground px-4 py-2 rounded-lg shadow-xl border border-border transition-all duration-300 text-sm font-medium whitespace-nowrap",
          isHovered
            ? "opacity-100 translate-x-0 scale-100"
            : "opacity-0 -translate-x-4 scale-95 pointer-events-none"
        )}
      >
        ¡Chateá con nosotros!
      </div>

      {/* WhatsApp Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
        className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] shadow-lg transition-all duration-300 hover:bg-[#20BA5A] hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/40 group"
        aria-label="Contactar por WhatsApp"
        data-testid="floating-whatsapp"
        aria-describedby="whatsapp-tooltip"
      >
        {/* Icon */}
        <svg
          viewBox="0 0 24 24"
          className="w-7 h-7 text-white relative z-10 transition-transform group-hover:scale-110"
          fill="currentColor"
        >
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      </a>
    </div>
  );
}
