import { ArrowUp } from "lucide-react";
import { useScrollToTop } from "@/hooks/useScrollAnimation";
import { cn } from "@/lib/utils";

export function ScrollToTop() {
  const { isVisible, scrollToTop } = useScrollToTop();

  return (
    <button
      onClick={scrollToTop}
      className={cn(
        "fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 invisible shadow-lg transition-all duration-300 hover:scale-110 md:bottom-6 md:right-6",
        isVisible && "opacity-100 visible"
      )}
      aria-label="Volver arriba"
      data-testid="scroll-to-top"
    >
      <ArrowUp className="w-6 h-6" />
    </button>
  );
}
