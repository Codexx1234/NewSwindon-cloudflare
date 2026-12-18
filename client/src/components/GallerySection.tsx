import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { trpc } from "@/lib/trpc";

export function GallerySection() {
  const { data: images, isLoading } = trpc.gallery.list.useQuery();
  const { ref, isVisible } = useScrollAnimation<HTMLDivElement>();

  if (isLoading || !images || images.length === 0) return null;

  return (
    <section id="galeria" className="page-band py-12 md:py-14">
      <div className="container">
        <div
          ref={ref}
          className={cn("mb-8 text-center fade-in-up", isVisible && "visible")}
        >
          <span className="badge-primary mb-4">Nuestra academia</span>
          <h2 className="mt-4 mb-4 text-3xl font-bold text-slate-900 md:text-4xl">
            Momentos en NewSwindon
          </h2>
          <p className="mx-auto max-w-2xl text-slate-700">
            Conocé nuestras instalaciones, clases y actividades en una galería más
            compacta y fácil de recorrer.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image: any, index: number) => (
            <motion.div
              key={image.id}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08 }}
              className="group relative aspect-video overflow-hidden rounded-2xl border border-slate-200/80 shadow-md"
            >
              <img
                src={image.url}
                alt={image.caption || "Foto de NewSwindon"}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                loading="lazy"
                decoding="async"
              />
              {image.caption && (
                <div className="absolute inset-0 flex items-end bg-[linear-gradient(180deg,transparent,rgba(7,19,31,0.78))] p-4 opacity-0 transition-opacity group-hover:opacity-100">
                  <p className="text-sm font-medium text-white">{image.caption}</p>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
