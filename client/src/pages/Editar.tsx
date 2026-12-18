import { useEffect, useState } from "react";
import { ExternalLink, Loader2, Lock, LogOut, Save, Trash2, WandSparkles } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import VisualPageEditor from "@/components/VisualPageEditor";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { trpc } from "@/lib/trpc";
import { ImageUpload } from "@/components/ImageUpload";
import ContactInbox from "@/components/ContactInbox";

const EDITOR_SETTINGS = [
  { key: "site_phone", label: "Teléfono", placeholder: "15 3070-7350" },
  { key: "site_email", label: "Email visible", placeholder: "contacto@ejemplo.com", type: "email" },
  { key: "site_hours", label: "Horarios de atención", placeholder: "Lunes a viernes: 9:00 a 21:00" },
  { key: "site_latitude", label: "Latitud del mapa", placeholder: "-34.5247", type: "number" },
  { key: "site_longitude", label: "Longitud del mapa", placeholder: "-58.5256", type: "number" },
] as const;

type FaqDraft = {
  question: string;
  answer: string;
  keywords: string;
  category: string;
  displayOrder: string;
};
type TestimonialDraft = {
  authorName: string;
  authorRole: string;
  content: string;
  rating: string;
  displayOrder: string;
};
type GalleryDraft = {
  url: string;
  caption: string;
  displayOrder: string;
};

const emptyFaq: FaqDraft = {
  question: "",
  answer: "",
  keywords: "",
  category: "",
  displayOrder: "0",
};
const emptyTestimonial: TestimonialDraft = {
  authorName: "",
  authorRole: "",
  content: "",
  rating: "5",
  displayOrder: "0",
};
const emptyGallery: GalleryDraft = {
  url: "",
  caption: "",
  displayOrder: "0",
};

function nextDisplayOrder(items: Array<{ displayOrder: number | null }>) {
  return items.reduce(
    (max, item) => Math.max(max, item.displayOrder ?? 0),
    -10
  ) + 10;
}

function refreshTestimonialsPreview() {
  if (typeof window === "undefined") return;
  document
    .querySelectorAll<HTMLIFrameElement>('iframe[src*="editor_preview=1"]')
    .forEach(frame => {
      frame.contentWindow?.postMessage(
        { type: "newswindon-editor-refresh-testimonials" },
        window.location.origin
      );
    });
}

function SiteSettingsEditor() {
  const settingsQuery = trpc.settings.getAllAdmin.useQuery(undefined, {
    staleTime: 30_000,
  });
  const [values, setValues] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const saveMutation = trpc.settings.setBulk.useMutation({
    onSuccess: async () => {
      setSaved(true);
      await settingsQuery.refetch();
      window.setTimeout(() => setSaved(false), 2500);
    },
    onError: error => toast.error(error.message || "No se pudo guardar la configuración."),
  });

  useEffect(() => {
    if (settingsQuery.data) setValues(settingsQuery.data);
  }, [settingsQuery.data]);

  const save = () => {
    saveMutation.mutate(
      EDITOR_SETTINGS.map(({ key }) => ({ key, value: values[key] ?? "" }))
    );
  };

  if (settingsQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Cargando configuración…
      </div>
    );
  }

  if (settingsQuery.isError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No se pudo cargar la configuración</CardTitle>
          <CardDescription>{settingsQuery.error.message}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={() => void settingsQuery.refetch()}>
            Reintentar
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-[#cbd9e8] shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl text-[#102a5c]">Datos públicos del sitio</CardTitle>
        <CardDescription>
          Estos datos se guardan en PostgreSQL y se usan en las secciones públicas de contacto y atención.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-sm text-slate-700">
          <p className="font-semibold text-[#102a5c]">Dirección del instituto</p>
          <p className="mt-1">Carlos Tejedor 3062, Munro, Buenos Aires, Argentina</p>
          <p className="mt-1 text-xs text-slate-500">
            Esta ubicación está fijada como dirección oficial del sitio para evitar que el mapa y la información pública queden desactualizados.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {EDITOR_SETTINGS.map(field => (
            <div className="space-y-2" key={field.key}>
              <Label htmlFor={\`setting-\${field.key}\`}>{field.label}</Label>
              <Input
                id={\`setting-\${field.key}\`}
                type={"type" in field ? field.type : "text"}
                step={field.key === "site_latitude" || field.key === "site_longitude" ? "any" : undefined}
                value={values[field.key] ?? ""}
                placeholder={field.placeholder}
                onChange={event =>
                  setValues(current => ({ ...current, [field.key]: event.target.value }))
                }
              />
            </div>
          ))}
          <div className="flex items-center justify-between rounded-xl border p-3">
            <div className="space-y-1">
              <Label htmlFor="setting-feature_chatbot">Chatbot activo</Label>
              <p className="text-xs text-slate-500">Habilita o deshabilita el asistente del sitio.</p>
            </div>
            <Switch
              id="setting-feature_chatbot"
              checked={(values.feature_chatbot ?? "true") === "true"}
              onCheckedChange={checked =>
                setValues(current => ({ ...current, feature_chatbot: checked ? "true" : "false" }))
              }
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={save} disabled={saveMutation.isPending || !settingsQuery.data}>
            {saveMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Guardar datos del sitio
          </Button>
          {saved && <span role="status" className="text-sm font-medium text-emerald-700">Configuración guardada.</span>}
        </div>
      </CardContent>
    </Card>
  );
}

function ContentLibraryEditor() {
  const utils = trpc.useUtils();
  const faqQuery = trpc.chatbot.listAll.useQuery();
  const testimonialQuery = trpc.testimonials.listAll.useQuery();
  const galleryQuery = trpc.gallery.listAll.useQuery();

  const [faq, setFaq] = useState<FaqDraft>(emptyFaq);
  const [testimonial, setTestimonial] = useState<TestimonialDraft>(emptyTestimonial);
  const [image, setImage] = useState<GalleryDraft>(emptyGallery);
  const [faqDrafts, setFaqDrafts] = useState<Record<number, FaqDraft>>({});
  const [testimonialDrafts, setTestimonialDrafts] = useState<Record<number, TestimonialDraft>>({});
  const [galleryDrafts, setGalleryDrafts] = useState<Record<number, GalleryDraft>>({});

  useEffect(() => {
    if (!faqQuery.data) return;
    setFaqDrafts(Object.fromEntries(faqQuery.data.map(item => [
      item.id,
      {
        question: item.question,
        answer: item.answer,
        keywords: item.keywords ?? "",
        category: item.category ?? "",
        displayOrder: String(item.displayOrder ?? 0),
      },
    ])) as Record<number, FaqDraft>);
  }, [faqQuery.data]);

  useEffect(() => {
    if (!testimonialQuery.data) return;
    setTestimonialDrafts(Object.fromEntries(testimonialQuery.data.map(item => [
      item.id,
      {
        authorName: item.authorName,
        authorRole: item.authorRole ?? "",
        content: item.content,
        rating: String(item.rating ?? 5),
        displayOrder: String(item.displayOrder ?? 0),
      },
    ])) as Record<number, TestimonialDraft>);
  }, [testimonialQuery.data]);

  useEffect(() => {
    if (!galleryQuery.data) return;
    setGalleryDrafts(Object.fromEntries(galleryQuery.data.map(item => [
      item.id,
      {
        url: item.url,
        caption: item.caption ?? "",
        displayOrder: String(item.displayOrder ?? 0),
      },
    ])) as Record<number, GalleryDraft>);
  }, [galleryQuery.data]);

  const refreshFaqs = async () => {
    await utils.chatbot.listAll.invalidate();
  };
  const refreshTestimonials = async () => {
    await Promise.all([
      utils.testimonials.listAll.invalidate(),
      utils.testimonials.list.invalidate(),
    ]);
    refreshTestimonialsPreview();
  };
  const refreshGallery = async () => {
    await utils.gallery.listAll.invalidate();
    await utils.gallery.list.invalidate();
  };

  const createFaq = trpc.chatbot.createFaq.useMutation({
    onSuccess: async () => {
      setFaq({ ...emptyFaq, displayOrder: String(nextDisplayOrder(faqQuery.data ?? [])) });
      await refreshFaqs();
      toast.success("Pregunta agregada.");
    },
    onError: error => toast.error(error.message || "No se pudo agregar la pregunta."),
  });
  const updateFaq = trpc.chatbot.updateFaq.useMutation({
    onSuccess: async () => {
      await refreshFaqs();
      toast.success("Pregunta guardada.");
    },
    onError: error => toast.error(error.message || "No se pudo guardar la pregunta."),
  });
  const deleteFaq = trpc.chatbot.deleteFaq.useMutation({
    onSuccess: async () => {
      await refreshFaqs();
      toast.success("Pregunta eliminada.");
    },
    onError: error => toast.error(error.message || "No se pudo eliminar la pregunta."),
  });

  const createTestimonial = trpc.testimonials.create.useMutation({
    onSuccess: async () => {
      setTestimonial({ ...emptyTestimonial, displayOrder: String(nextDisplayOrder(testimonialQuery.data ?? [])) });
      await refreshTestimonials();
      toast.success("Testimonio agregado. Ya está disponible para la landing.");
    },
    onError: error => toast.error(error.message || "No se pudo agregar el testimonio."),
  });
  const updateTestimonial = trpc.testimonials.update.useMutation({
    onSuccess: async () => {
      await refreshTestimonials();
      toast.success("Testimonio guardado.");
    },
    onError: error => toast.error(error.message || "No se pudo guardar el testimonio."),
  });
  const deleteTestimonial = trpc.testimonials.delete.useMutation({
    onSuccess: async () => {
      await refreshTestimonials();
      toast.success("Testimonio eliminado.");
    },
    onError: error => toast.error(error.message || "No se pudo eliminar el testimonio."),
  });

  const createImage = trpc.gallery.create.useMutation({
    onSuccess: async () => {
      setImage({ ...emptyGallery, displayOrder: String(nextDisplayOrder(galleryQuery.data ?? [])) });
      await refreshGallery();
      toast.success("Imagen agregada a la galería.");
    },
    onError: error => toast.error(error.message || "No se pudo agregar la imagen."),
  });
  const updateImage = trpc.gallery.update.useMutation({
    onSuccess: async () => {
      await refreshGallery();
      toast.success("Imagen guardada.");
    },
    onError: error => toast.error(error.message || "No se pudo guardar la imagen."),
  });
  const deleteImage = trpc.gallery.delete.useMutation({
    onSuccess: async () => {
      await refreshGallery();
      toast.success("Imagen eliminada.");
    },
    onError: error => toast.error(error.message || "No se pudo eliminar la imagen."),
  });

  const updateFaqDraft = (id: number, patch: Partial<FaqDraft>) =>
    setFaqDrafts(current => ({ ...current, [id]: { ...(current[id] ?? emptyFaq), ...patch } }));
  const updateTestimonialDraft = (id: number, patch: Partial<TestimonialDraft>) =>
    setTestimonialDrafts(current => ({ ...current, [id]: { ...(current[id] ?? emptyTestimonial), ...patch } }));
  const updateGalleryDraft = (id: number, patch: Partial<GalleryDraft>) =>
    setGalleryDrafts(current => ({ ...current, [id]: { ...(current[id] ?? emptyGallery), ...patch } }));

  return (
    <Card className="border-[#cbd9e8] shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl text-[#102a5c]">Contenido conectado al sitio</CardTitle>
        <CardDescription>
          Administrá preguntas frecuentes, testimonios reales y fotos de la galería. Cada elemento tiene su propio guardado y se conserva en PostgreSQL.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <section className="space-y-4 rounded-xl border border-slate-200 p-4">
          <div>
            <h3 className="font-bold text-[#102a5c]">Preguntas del chatbot</h3>
            <p className="text-sm text-slate-500">Las preguntas activas son la fuente prioritaria del chatbot.</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Input placeholder="Pregunta, por ejemplo: ¿Qué horarios tienen?" value={faq.question} onChange={event => setFaq(current => ({ ...current, question: event.target.value }))} />
            <Input placeholder="Categoría (opcional)" value={faq.category} onChange={event => setFaq(current => ({ ...current, category: event.target.value }))} />
            <Input placeholder="Palabras clave separadas por coma" value={faq.keywords} onChange={event => setFaq(current => ({ ...current, keywords: event.target.value }))} />
            <Input type="number" min={0} max={10000} placeholder="Orden" value={faq.displayOrder} onChange={event => setFaq(current => ({ ...current, displayOrder: event.target.value }))} />
          </div>
          <Textarea placeholder="Respuesta que debe dar el chatbot…" value={faq.answer} onChange={event => setFaq(current => ({ ...current, answer: event.target.value }))} rows={3} />
          <Button
            type="button"
            disabled={!faq.question.trim() || faq.question.trim().length < 5 || !faq.answer.trim() || faq.answer.trim().length < 10 || createFaq.isPending}
            onClick={() => createFaq.mutate({
              question: faq.question,
              answer: faq.answer,
              keywords: faq.keywords || undefined,
              category: faq.category || undefined,
              isActive: true,
              displayOrder: Math.max(0, Number(faq.displayOrder) || 0),
            })}
          >
            {createFaq.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Agregar pregunta
          </Button>

          {faqQuery.isLoading ? (
            <p className="text-sm text-slate-500">Cargando preguntas…</p>
          ) : faqQuery.isError ? (
            <div className="flex flex-wrap items-center gap-3 text-sm text-rose-700">
              <span>{faqQuery.error.message}</span>
              <Button type="button" size="sm" variant="outline" onClick={() => void faqQuery.refetch()}>Reintentar</Button>
            </div>
          ) : (
            <div className="space-y-3">
              {[...(faqQuery.data ?? [])].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)).map(item => {
                const draft = faqDrafts[item.id] ?? {
                  question: item.question,
                  answer: item.answer,
                  keywords: item.keywords ?? "",
                  category: item.category ?? "",
                  displayOrder: String(item.displayOrder ?? 0),
                };
                return (
                  <div key={item.id} className="space-y-3 rounded-lg border bg-slate-50 p-3">
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="space-y-1"><Label>Pregunta</Label><Input value={draft.question} onChange={event => updateFaqDraft(item.id, { question: event.target.value })} /></div>
                      <div className="space-y-1"><Label>Categoría</Label><Input value={draft.category} onChange={event => updateFaqDraft(item.id, { category: event.target.value })} /></div>
                      <div className="space-y-1"><Label>Palabras clave</Label><Input value={draft.keywords} onChange={event => updateFaqDraft(item.id, { keywords: event.target.value })} /></div>
                      <div className="space-y-1"><Label>Orden</Label><Input type="number" min={0} max={10000} value={draft.displayOrder} onChange={event => updateFaqDraft(item.id, { displayOrder: event.target.value })} /></div>
                    </div>
                    <div className="space-y-1"><Label>Respuesta</Label><Textarea value={draft.answer} onChange={event => updateFaqDraft(item.id, { answer: event.target.value })} rows={3} /></div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex gap-2">
                        <Button type="button" variant={item.isActive ? "default" : "outline"} size="sm" disabled={updateFaq.isPending} onClick={() => updateFaq.mutate({ id: item.id, isActive: !item.isActive })}>{item.isActive ? "Activa" : "Inactiva"}</Button>
                        <Button type="button" variant="ghost" size="icon" aria-label="Eliminar pregunta" disabled={deleteFaq.isPending} onClick={() => { if (window.confirm("¿Eliminar esta pregunta del chatbot?")) deleteFaq.mutate({ id: item.id }); }}><Trash2 className="h-4 w-4 text-rose-600" /></Button>
                      </div>
                      <Button type="button" size="sm" disabled={updateFaq.isPending || !draft.question.trim() || draft.question.trim().length < 5 || !draft.answer.trim() || draft.answer.trim().length < 10} onClick={() => updateFaq.mutate({
                        id: item.id,
                        question: draft.question,
                        answer: draft.answer,
                        keywords: draft.keywords,
                        category: draft.category,
                        displayOrder: Math.max(0, Number(draft.displayOrder) || 0),
                      })}>
                        <Save className="mr-2 h-4 w-4" />Guardar cambios
                      </Button>
                    </div>
                  </div>
                );
              })}
              {faqQuery.data?.length === 0 && <p className="text-sm text-slate-500">Todavía no hay preguntas cargadas.</p>}
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-xl border border-[#d9e2ef] bg-[#fbfdff] p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-bold text-[#102a5c]">Testimonios de alumnos</h3>
              <p className="mt-1 text-sm text-slate-500">
                Agregá testimonios reales. Los que estén activos se muestran en la landing y reemplazan por completo los ejemplos de plantilla.
              </p>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#246bce]">
              {(testimonialQuery.data ?? []).filter(item => item.isActive).length} visibles
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1"><Label htmlFor="new-testimonial-name">Nombre</Label><Input id="new-testimonial-name" placeholder="Nombre de la persona" value={testimonial.authorName} onChange={event => setTestimonial(current => ({ ...current, authorName: event.target.value }))} /></div>
            <div className="space-y-1"><Label htmlFor="new-testimonial-role">Relación o curso (opcional)</Label><Input id="new-testimonial-role" placeholder="Ej.: Alumna de adultos / Madre de alumno" value={testimonial.authorRole} onChange={event => setTestimonial(current => ({ ...current, authorRole: event.target.value }))} /></div>
            <div className="space-y-1"><Label htmlFor="new-testimonial-rating">Calificación (1 a 5)</Label><Input id="new-testimonial-rating" type="number" min={1} max={5} value={testimonial.rating} onChange={event => setTestimonial(current => ({ ...current, rating: event.target.value }))} /></div>
            <div className="space-y-1"><Label htmlFor="new-testimonial-order">Orden</Label><Input id="new-testimonial-order" type="number" min={0} max={10000} value={testimonial.displayOrder} onChange={event => setTestimonial(current => ({ ...current, displayOrder: event.target.value }))} /></div>
          </div>
          <div className="space-y-1"><Label htmlFor="new-testimonial-content">Testimonio</Label><Textarea id="new-testimonial-content" placeholder="Escribí el testimonio con autorización de la persona…" value={testimonial.content} onChange={event => setTestimonial(current => ({ ...current, content: event.target.value }))} rows={4} maxLength={2000} /></div>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              disabled={
                !testimonial.authorName.trim() ||
                testimonial.authorName.trim().length < 2 ||
                !testimonial.content.trim() ||
                testimonial.content.trim().length < 5 ||
                Number(testimonial.rating) < 1 ||
                Number(testimonial.rating) > 5 ||
                !Number.isInteger(Number(testimonial.rating)) ||
                createTestimonial.isPending
              }
              onClick={() => createTestimonial.mutate({
                authorName: testimonial.authorName,
                authorRole: testimonial.authorRole || undefined,
                content: testimonial.content,
                rating: Number(testimonial.rating),
                isActive: true,
                displayOrder: Math.max(0, Number(testimonial.displayOrder) || 0),
              })}
            >
              {createTestimonial.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Agregar testimonio
            </Button>
            <span className="text-xs text-slate-500">Los nuevos testimonios quedan visibles al agregarlos.</span>
          </div>

          {testimonialQuery.isLoading ? (
            <p className="text-sm text-slate-500">Cargando testimonios…</p>
          ) : testimonialQuery.isError ? (
            <div className="flex flex-wrap items-center gap-3 text-sm text-rose-700">
              <span>{testimonialQuery.error.message}</span>
              <Button type="button" size="sm" variant="outline" onClick={() => void testimonialQuery.refetch()}>Reintentar</Button>
            </div>
          ) : (
            <div className="space-y-3">
              {[...(testimonialQuery.data ?? [])].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)).map(item => {
                const draft = testimonialDrafts[item.id] ?? {
                  authorName: item.authorName,
                  authorRole: item.authorRole ?? "",
                  content: item.content,
                  rating: String(item.rating ?? 5),
                  displayOrder: String(item.displayOrder ?? 0),
                };
                return (
                  <div key={item.id} className="space-y-3 rounded-xl border bg-white p-4 shadow-sm">
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="space-y-1"><Label>Nombre</Label><Input value={draft.authorName} onChange={event => updateTestimonialDraft(item.id, { authorName: event.target.value })} /></div>
                      <div className="space-y-1"><Label>Relación o curso</Label><Input value={draft.authorRole} onChange={event => updateTestimonialDraft(item.id, { authorRole: event.target.value })} /></div>
                      <div className="space-y-1"><Label>Calificación (1 a 5)</Label><Input type="number" min={1} max={5} value={draft.rating} onChange={event => updateTestimonialDraft(item.id, { rating: event.target.value })} /></div>
                      <div className="space-y-1"><Label>Orden de aparición</Label><Input type="number" min={0} max={10000} value={draft.displayOrder} onChange={event => updateTestimonialDraft(item.id, { displayOrder: event.target.value })} /></div>
                    </div>
                    <div className="space-y-1"><Label>Texto del testimonio</Label><Textarea value={draft.content} onChange={event => updateTestimonialDraft(item.id, { content: event.target.value })} rows={3} maxLength={2000} /></div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant={item.isActive ? "default" : "outline"} size="sm" disabled={updateTestimonial.isPending} onClick={() => updateTestimonial.mutate({ id: item.id, isActive: !item.isActive })}>{item.isActive ? "Visible en la landing" : "Oculto"}</Button>
                        <Button type="button" variant="ghost" size="icon" aria-label="Eliminar testimonio" disabled={deleteTestimonial.isPending} onClick={() => { if (window.confirm("¿Eliminar este testimonio definitivamente?")) deleteTestimonial.mutate({ id: item.id }); }}><Trash2 className="h-4 w-4 text-rose-600" /></Button>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        disabled={
                          updateTestimonial.isPending ||
                          !draft.authorName.trim() ||
                          draft.authorName.trim().length < 2 ||
                          !draft.content.trim() ||
                          draft.content.trim().length < 5 ||
                          !Number.isInteger(Number(draft.rating)) ||
                          Number(draft.rating) < 1 ||
                          Number(draft.rating) > 5
                        }
                        onClick={() => updateTestimonial.mutate({
                          id: item.id,
                          authorName: draft.authorName,
                          authorRole: draft.authorRole,
                          content: draft.content,
                          rating: Number(draft.rating),
                          displayOrder: Math.max(0, Number(draft.displayOrder) || 0),
                        })}
                      >
                        <Save className="mr-2 h-4 w-4" />Guardar cambios
                      </Button>
                    </div>
                  </div>
                );
              })}
              {testimonialQuery.data?.length === 0 && (
                <div className="rounded-xl border border-dashed p-6 text-center">
                  <p className="font-semibold text-[#102a5c]">Todavía no cargaste testimonios.</p>
                  <p className="mt-1 text-sm text-slate-500">Cuando agregues uno y esté visible, va a aparecer acá en la landing. No se mostrarán opiniones ficticias de ejemplo.</p>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-xl border border-slate-200 p-4">
          <div>
            <h3 className="font-bold text-[#102a5c]">Galería e imágenes</h3>
            <p className="text-sm text-slate-500">Subí imágenes, editá sus descripciones y orden, y elegí cuáles se muestran públicamente.</p>
          </div>
          <div className="grid gap-4 rounded-xl bg-slate-50 p-3 md:grid-cols-[260px_1fr]">
            <ImageUpload currentUrl={image.url || undefined} onUploadSuccess={url => setImage(current => ({ ...current, url }))} />
            <div className="space-y-3">
              <Input placeholder="Descripción de la imagen" value={image.caption} onChange={event => setImage(current => ({ ...current, caption: event.target.value }))} />
              <Input type="number" min={0} max={10000} placeholder="Orden" value={image.displayOrder} onChange={event => setImage(current => ({ ...current, displayOrder: event.target.value }))} />
              <Button type="button" disabled={!image.url.trim() || createImage.isPending} onClick={() => createImage.mutate({ url: image.url, caption: image.caption || undefined, displayOrder: Math.max(0, Number(image.displayOrder) || 0), isActive: true })}>
                {createImage.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Agregar imagen
              </Button>
            </div>
          </div>

          {galleryQuery.isLoading ? (
            <p className="text-sm text-slate-500">Cargando galería…</p>
          ) : galleryQuery.isError ? (
            <div className="flex flex-wrap items-center gap-3 text-sm text-rose-700">
              <span>{galleryQuery.error.message}</span>
              <Button type="button" size="sm" variant="outline" onClick={() => void galleryQuery.refetch()}>Reintentar</Button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[...(galleryQuery.data ?? [])].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)).map(item => {
                const draft = galleryDrafts[item.id] ?? {
                  url: item.url,
                  caption: item.caption ?? "",
                  displayOrder: String(item.displayOrder ?? 0),
                };
                return (
                  <div key={item.id} className="overflow-hidden rounded-xl border bg-white">
                    <div className="p-3">
                      <ImageUpload currentUrl={draft.url || undefined} onUploadSuccess={url => updateGalleryDraft(item.id, { url })} />
                    </div>
                    <div className="space-y-2 p-3 pt-0">
                      <Label>Descripción</Label>
                      <Input value={draft.caption} onChange={event => updateGalleryDraft(item.id, { caption: event.target.value })} />
                      <Label>Orden</Label>
                      <Input type="number" min={0} max={10000} value={draft.displayOrder} onChange={event => updateGalleryDraft(item.id, { displayOrder: event.target.value })} />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex gap-2">
                          <Button type="button" variant={item.isActive ? "default" : "outline"} size="sm" disabled={updateImage.isPending} onClick={() => updateImage.mutate({ id: item.id, isActive: !item.isActive })}>{item.isActive ? "Visible" : "Oculta"}</Button>
                          <Button type="button" variant="ghost" size="icon" aria-label="Eliminar imagen" disabled={deleteImage.isPending} onClick={() => { if (window.confirm("¿Eliminar esta imagen de la galería?")) deleteImage.mutate({ id: item.id }); }}><Trash2 className="h-4 w-4 text-rose-600" /></Button>
                        </div>
                        <Button type="button" size="sm" disabled={updateImage.isPending || !draft.url.trim()} onClick={() => updateImage.mutate({
                          id: item.id,
                          url: draft.url,
                          caption: draft.caption,
                          displayOrder: Math.max(0, Number(draft.displayOrder) || 0),
                        })}>
                          <Save className="mr-2 h-4 w-4" />Guardar
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
              {galleryQuery.data?.length === 0 && <p className="text-sm text-slate-500">Todavía no hay imágenes cargadas.</p>}
            </div>
          )}
        </section>
      </CardContent>
    </Card>
  );
}

export default function Editar() {
  const { user, loading, logout } = useAuth();
  const utils = trpc.useUtils();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const verifyMutation = trpc.auth.verifyEditorCode.useMutation({
    onSuccess: async () => {
      setCode("");
      setError("");
      await utils.auth.me.invalidate();
      await utils.pages.getContent.invalidate();
    },
    onError: mutationError => {
      if (mutationError.data?.code === "TOO_MANY_REQUESTS") {
        setError(
          "Demasiados intentos fallidos. Esperá unos minutos y volvé a intentar."
        );
        return;
      }
      if (mutationError.data?.code === "UNAUTHORIZED") {
        setError("Código inválido.");
        return;
      }
      if (mutationError.message.includes("EDITOR_ACCESS_CODE")) {
        setError("El acceso del editor todavía no está configurado en Cloudflare.");
        return;
      }
      setError("No se pudo validar el acceso. Intentá nuevamente.");
    },
  });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2
          className="h-8 w-8 animate-spin text-[#246bce]"
          aria-label="Verificando sesión"
        />
      </div>
    );
  }

  const isAuthorized =
    user && (user.role === "admin" || user.role === "super_admin");

  if (!isAuthorized) {
    const handleSubmit = (event: React.FormEvent) => {
      event.preventDefault();
      if (!code.trim() || verifyMutation.isPending) return;
      setError("");
      verifyMutation.mutate({ code });
    };

    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#0f3460]/10 via-slate-50 to-[#246bce]/10 p-4">
        <Card className="w-full max-w-md border-[#cbd9e8] bg-white/95 shadow-xl backdrop-blur">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0f3460] text-[#f6c85f] shadow-md">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <CardTitle className="text-2xl font-bold text-[#102a5c]">
              Editor de NewSwindon
            </CardTitle>
            <CardDescription>
              Ingresá el código de acceso para editar el contenido publicado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="editor-access-code" className="font-semibold">
                  Código de acceso
                </Label>
                <Input
                  id="editor-access-code"
                  type="password"
                  value={code}
                  onChange={event => setCode(event.target.value)}
                  placeholder="Ingresá el código"
                  autoComplete="off"
                  autoFocus
                  required
                  maxLength={128}
                  className="h-11 text-base"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
                >
                  {error}
                </div>
              )}

              <Button
                type="submit"
                className="h-11 w-full text-base font-semibold"
                disabled={verifyMutation.isPending || !code.trim()}
              >
                {verifyMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verificando...
                  </>
                ) : (
                  "Entrar al editor"
                )}
              </Button>
            </form>

            <div className="mt-4 text-center">
              <a
                href="/"
                className="text-sm text-slate-500 transition-colors hover:text-[#102a5c]"
              >
                ← Volver al sitio
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2 md:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f3460] text-[#f6c85f]">
              <WandSparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#102a5c]">
                NewSwindon · Live Editor
              </p>
              <p className="text-xs text-slate-500">Sesión protegida</p>
            </div>
          </div>

          <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
            <Button variant="outline" size="sm" asChild>
              <a href="/" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" />
                Ver sitio
              </a>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void logout()}
              className="text-rose-600 hover:text-rose-700"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Cerrar sesión
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-8 overflow-x-hidden p-4 md:p-6">
        <SiteSettingsEditor />
        <ContactInbox />
        <ContentLibraryEditor />
        <VisualPageEditor />
      </main>
    </div>
  );
}
