import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Star, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";

interface Testimonial {
  id: number;
  authorName: string;
  authorRole: string | null;
  content: string;
  rating: number | null;
}

export function TestimonialsCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const { ref, isVisible } = useScrollAnimation<HTMLDivElement>();

  // Keep the public page useful while a sleeping Render/Neon instance wakes up.
  // Real database testimonials replace the local fallback as soon as they arrive.
  const testimonialsQuery = trpc.testimonials.list.useQuery(undefined, {
    retry: 1,
    refetchOnWindowFocus: false,
  });
  const testimonials = testimonialsQuery.data ?? [];

  // The editor refreshes the embedded live preview after testimonial changes.
  useEffect(() => {
    const handleEditorRefresh = (event: MessageEvent) => {
      if (
        event.origin !== window.location.origin ||
        event.source !== window.parent ||
        event.data?.type !== "newswindon-editor-refresh-testimonials"
      ) {
        return;
      }
      void testimonialsQuery.refetch();
    };

    window.addEventListener("message", handleEditorRefresh);
    return () => window.removeEventListener("message", handleEditorRefresh);
  }, [testimonialsQuery.refetch]);

  const nextSlide = useCallback(() => {
    setCurrentIndex(prev => (prev + 1) % testimonials.length);
  }, [testimonials.length]);

  const prevSlide = useCallback(() => {
    setCurrentIndex(
      prev => (prev - 1 + testimonials.length) % testimonials.length
    );
  }, [testimonials.length]);

  useEffect(() => {
    if (currentIndex < testimonials.length) return;
    setCurrentIndex(0);
  }, [currentIndex, testimonials.length]);

  useEffect(() => {
    if (!isAutoPlaying || !isVisible || testimonials.length === 0) return;

    const interval = setInterval(nextSlide, 5000);
    return () => clearInterval(interval);
  }, [isAutoPlaying, isVisible, nextSlide, testimonials.length]);

  const handleManualNavigation = (action: () => void) => {
    setIsAutoPlaying(false);
    action();
    setTimeout(() => setIsAutoPlaying(true), 10000);
  };

  // Never publish fictional placeholder reviews. Keep hooks unconditional
  // while loading; the section appears only when active database records exist.
  if (testimonialsQuery.isLoading || testimonials.length === 0) return null;

  return (
    <section id="testimonios" className="page-band bg-muted/25 py-12 md:py-14">
      <div className="container">
        <div
          ref={ref}
          className={cn("mb-8 text-center fade-in-up", isVisible && "visible")}
        >
          <span className="badge-primary mb-4">Testimonios</span>
          <h2 className="mt-4 mb-4 text-3xl font-bold text-slate-900 md:text-4xl">
            Lo que dicen nuestros alumnos
          </h2>
          <p className="mx-auto max-w-2xl text-slate-700">
            Más de 35 años formando estudiantes y equipos nos permiten mostrar una señal
            clara: cuando el proceso está bien guiado, el avance se nota.
          </p>
        </div>

        <div className="relative mx-auto max-w-4xl">
          <div className="overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${currentIndex * 100}%)` }}
            >
              {testimonials.map(testimonial => (
                <div
                  key={testimonial.id}
                  className="w-full flex-shrink-0 px-2 md:px-4"
                >
                  <div className="testimonial-card text-center">
                    <Quote className="mx-auto mb-4 h-12 w-12 text-primary/20" />

                    <p className="mb-6 text-lg leading-relaxed text-foreground">
                      "{testimonial.content}"
                    </p>

                    {typeof testimonial.rating === "number" && (
                      <div className="mb-4 flex justify-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              "h-5 w-5",
                              i < testimonial.rating!
                                ? "fill-yellow-400 text-yellow-400"
                                : "text-gray-300"
                            )}
                          />
                        ))}
                      </div>
                    )}

                    <div>
                      <p className="font-semibold text-foreground">
                        {testimonial.authorName}
                      </p>
                      {testimonial.authorRole && (
                        <p className="text-sm text-muted-foreground">
                          {testimonial.authorRole}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Button
            variant="outline"
            size="icon"
            className="absolute left-0 top-1/2 hidden -translate-x-4 -translate-y-1/2 bg-background shadow-lg md:flex"
            onClick={() => handleManualNavigation(prevSlide)}
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="absolute right-0 top-1/2 hidden translate-x-4 -translate-y-1/2 bg-background shadow-lg md:flex"
            onClick={() => handleManualNavigation(nextSlide)}
          >
            <ChevronRight className="h-5 w-5" />
          </Button>

          <div className="mt-6 flex justify-center gap-2">
            {testimonials.map((_, index) => (
              <button
                key={index}
                onClick={() =>
                  handleManualNavigation(() => setCurrentIndex(index))
                }
                className={cn(
                  "relative min-h-11 min-w-11 rounded-full transition-all duration-300 after:absolute after:left-1/2 after:top-1/2 after:h-2 after:w-2 after:-translate-x-1/2 after:-translate-y-1/2 after:rounded-full",
                  index === currentIndex
                    ? "w-11 bg-primary/10 after:w-8 after:bg-primary"
                    : "bg-transparent after:bg-primary/30 hover:bg-primary/10 after:hover:bg-primary/50"
                )}
                aria-label={`Ir al testimonio ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
