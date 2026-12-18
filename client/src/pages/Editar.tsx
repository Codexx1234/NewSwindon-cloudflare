import { useEffect, useState } from "react";
import { ExternalLink, Loader2, Lock, LogOut, Save, Trash2, WandSparkles } from "lucide-react";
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
import { trpc } from "@/lib/trpc";
import { ImageUpload } from "@/components/ImageUpload";

const EDITOR_SETTINGS = [
  { key: "site_phone", label: "Teléfono", placeholder: "15 3070-7350" },
  { key: "site_email", label: "Email visible", placeholder: "contacto@ejemplo.com", type: "email" },
  { key: "site_address", label: "Dirección", placeholder: "Dirección de la academia" },
  { key: "site_hours", label: "Horarios de atención", placeholder: "Lunes a viernes: 9:00 a 21:00" },
  { key: "site_latitude", label: "Latitud del mapa", placeholder: "-34.5247" },
  { key: "site_longitude", label: "Longitud del mapa", placeholder: "-58.5256" },
  { key: "feature_chatbot", label: "Chatbot activo", placeholder: "true o false" },
] as const;

function SiteSettingsEditor() {
  const settingsQuery = trpc.settings.getAllAdmin.useQuery(undefined, {
    staleTime: 30_000,
  });
  const saveMutation = trpc.settings.setBulk.useMutation({
    onSuccess: async () => {
      setSaved(true);
      await settingsQuery.refetch();
      window.setTimeout(() => setSaved(false), 2500);
    },
  });
  const [values, setValues] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settingsQuery.data) {
      setValues(current => ({ ...settingsQuery.data, ...current }));
    }
  }, [settingsQuery.data]);

  if (settingsQuery.isLoading) {
    return <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Cargando configuración…</div>;
  }

  const save = () => {
    saveMutation.mutate(
      EDITOR_SETTINGS.map(({ key }) => ({ key, value: values[key] ?? "" }))
    );
  };

  return (
    <Card className="border-[#cbd9e8] shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl text-[#102a5c]">Datos públicos del sitio</CardTitle>
        <CardDescription>
          Estos valores se usan en el pie de página, contacto, mapa y chatbot. Los cambios se guardan en PostgreSQL.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          {EDITOR_SETTINGS.map(field => (
            <div className="space-y-2" key={field.key}>
              <Label htmlFor={`setting-${field.key}`}>{field.label}</Label>
              <Input
                id={`setting-${field.key}`}
                type={"type" in field ? field.type : "text"}
                value={values[field.key] ?? ""}
                placeholder={field.placeholder}
                onChange={event => setValues(current => ({ ...current, [field.key]: event.target.value }))}
              />
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={save} disabled={saveMutation.isPending || !settingsQuery.data}>
            {saveMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar datos del sitio
          </Button>
          {saved && <span className="text-sm font-medium text-emerald-700">Configuración guardada.</span>}
          {saveMutation.error && <span className="text-sm text-rose-700">No se pudo guardar.</span>}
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
  const [faq, setFaq] = useState({ question: "", answer: "", keywords: "", category: "" });
  const [testimonial, setTestimonial] = useState({ authorName: "", authorRole: "", content: "", rating: "5" });
  const [image, setImage] = useState({ url: "", caption: "" });

  const createFaq = trpc.chatbot.createFaq.useMutation({ onSuccess: async () => { setFaq({ question: "", answer: "", keywords: "", category: "" }); await utils.chatbot.listAll.invalidate(); } });
  const updateFaq = trpc.chatbot.updateFaq.useMutation({ onSuccess: () => void utils.chatbot.listAll.invalidate() });
  const deleteFaq = trpc.chatbot.deleteFaq.useMutation({ onSuccess: () => void utils.chatbot.listAll.invalidate() });
  const createTestimonial = trpc.testimonials.create.useMutation({ onSuccess: async () => { setTestimonial({ authorName: "", authorRole: "", content: "", rating: "5" }); await utils.testimonials.listAll.invalidate(); } });
  const updateTestimonial = trpc.testimonials.update.useMutation({ onSuccess: () => void utils.testimonials.listAll.invalidate() });
  const deleteTestimonial = trpc.testimonials.delete.useMutation({ onSuccess: () => void utils.testimonials.listAll.invalidate() });
  const createImage = trpc.gallery.create.useMutation({ onSuccess: async () => { setImage({ url: "", caption: "" }); await utils.gallery.listAll.invalidate(); } });
  const updateImage = trpc.gallery.update.useMutation({ onSuccess: () => void utils.gallery.listAll.invalidate() });
  const deleteImage = trpc.gallery.delete.useMutation({ onSuccess: () => void utils.gallery.listAll.invalidate() });

  return (
    <Card className="border-[#cbd9e8] shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl text-[#102a5c]">Contenido conectado al sitio</CardTitle>
        <CardDescription>
          Todo lo que cargues acá se guarda en PostgreSQL. Las FAQs activas son la fuente que consulta el chatbot antes de usar su respuesta general.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <section className="space-y-4 rounded-xl border border-slate-200 p-4">
          <div><h3 className="font-bold text-[#102a5c]">Preguntas del chatbot</h3><p className="text-sm text-slate-500">Escribí la pregunta y una respuesta real. Las palabras clave ayudan a encontrarla.</p></div>
          <div className="grid gap-3 md:grid-cols-2">
            <Input placeholder="Pregunta, por ejemplo: ¿Qué horarios tienen?" value={faq.question} onChange={e => setFaq({ ...faq, question: e.target.value })} />
            <Input placeholder="Palabras clave: horarios, clases, turno" value={faq.keywords} onChange={e => setFaq({ ...faq, keywords: e.target.value })} />
          </div>
          <Textarea placeholder="Respuesta que debe dar el chatbot…" value={faq.answer} onChange={e => setFaq({ ...faq, answer: e.target.value })} rows={3} />
          <Button type="button" disabled={!faq.question.trim() || !faq.answer.trim() || createFaq.isPending} onClick={() => createFaq.mutate({ ...faq, isActive: true, displayOrder: 0 })}><Save className="mr-2 h-4 w-4" />Agregar pregunta</Button>
          <div className="space-y-3">
            {faqQuery.data?.map(item => <div key={item.id} className="grid gap-2 rounded-lg border bg-slate-50 p-3 md:grid-cols-[1fr_1fr_auto]">
              <div><Label>Pregunta</Label><Input defaultValue={item.question} onBlur={e => updateFaq.mutate({ id: item.id, question: e.target.value })} /></div>
              <div><Label>Respuesta</Label><Textarea defaultValue={item.answer} rows={2} onBlur={e => updateFaq.mutate({ id: item.id, answer: e.target.value })} /></div>
              <div className="flex items-end gap-2"><Button type="button" variant={item.isActive ? "default" : "outline"} size="sm" onClick={() => updateFaq.mutate({ id: item.id, isActive: !item.isActive })}>{item.isActive ? "Activa" : "Inactiva"}</Button><Button type="button" variant="ghost" size="icon" aria-label="Eliminar pregunta" onClick={() => deleteFaq.mutate({ id: item.id })}><Trash2 className="h-4 w-4 text-rose-600" /></Button></div>
            </div>)}
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-slate-200 p-4">
          <div><h3 className="font-bold text-[#102a5c]">Testimonios</h3><p className="text-sm text-slate-500">Editá los testimonios que aparecen en la landing.</p></div>
          <div className="grid gap-3 md:grid-cols-2"><Input placeholder="Nombre" value={testimonial.authorName} onChange={e => setTestimonial({ ...testimonial, authorName: e.target.value })} /><Input placeholder="Rol o empresa" value={testimonial.authorRole} onChange={e => setTestimonial({ ...testimonial, authorRole: e.target.value })} /></div>
          <Textarea placeholder="Testimonio real…" value={testimonial.content} onChange={e => setTestimonial({ ...testimonial, content: e.target.value })} rows={3} />
          <Button type="button" disabled={!testimonial.authorName.trim() || !testimonial.content.trim() || createTestimonial.isPending} onClick={() => createTestimonial.mutate({ ...testimonial, rating: Number(testimonial.rating), isActive: true, displayOrder: 0 })}><Save className="mr-2 h-4 w-4" />Agregar testimonio</Button>
          <div className="space-y-3">{testimonialQuery.data?.map(item => <div key={item.id} className="grid gap-2 rounded-lg border bg-slate-50 p-3 md:grid-cols-[180px_1fr_auto]"><div><Input defaultValue={item.authorName} onBlur={e => updateTestimonial.mutate({ id: item.id, authorName: e.target.value })} /><Input className="mt-2" defaultValue={item.authorRole ?? ""} onBlur={e => updateTestimonial.mutate({ id: item.id, authorRole: e.target.value })} /></div><Textarea defaultValue={item.content} rows={3} onBlur={e => updateTestimonial.mutate({ id: item.id, content: e.target.value })} /><div className="flex items-end gap-2"><Button type="button" variant={item.isActive ? "default" : "outline"} size="sm" onClick={() => updateTestimonial.mutate({ id: item.id, isActive: !item.isActive })}>{item.isActive ? "Visible" : "Oculto"}</Button><Button type="button" variant="ghost" size="icon" aria-label="Eliminar testimonio" onClick={() => deleteTestimonial.mutate({ id: item.id })}><Trash2 className="h-4 w-4 text-rose-600" /></Button></div></div>)}</div>
        </section>

        <section className="space-y-4 rounded-xl border border-slate-200 p-4">
          <div><h3 className="font-bold text-[#102a5c]">Galería e imágenes</h3><p className="text-sm text-slate-500">Subí imágenes nuevas al bucket y elegí cuáles quedan visibles en la galería.</p></div>
          <div className="grid gap-4 md:grid-cols-[260px_1fr]"><ImageUpload currentUrl={image.url || undefined} onUploadSuccess={url => setImage({ ...image, url })} /><div className="space-y-3"><Input placeholder="Descripción de la imagen" value={image.caption} onChange={e => setImage({ ...image, caption: e.target.value })} /><Button type="button" disabled={!image.url || createImage.isPending} onClick={() => createImage.mutate({ url: image.url, caption: image.caption, displayOrder: 0, isActive: true })}><Save className="mr-2 h-4 w-4" />Agregar imagen</Button></div></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{galleryQuery.data?.map(item => <div key={item.id} className="overflow-hidden rounded-lg border bg-slate-50"><img src={item.url} alt={item.caption || "Imagen de la galería"} className="h-32 w-full object-cover" /><div className="space-y-2 p-3"><Input defaultValue={item.caption ?? ""} onBlur={e => updateImage.mutate({ id: item.id, caption: e.target.value })} /><div className="flex justify-between gap-2"><Button type="button" variant={item.isActive ? "default" : "outline"} size="sm" onClick={() => updateImage.mutate({ id: item.id, isActive: !item.isActive })}>{item.isActive ? "Visible" : "Oculta"}</Button><Button type="button" variant="ghost" size="icon" aria-label="Eliminar imagen" onClick={() => deleteImage.mutate({ id: item.id })}><Trash2 className="h-4 w-4 text-rose-600" /></Button></div></div></div>)}</div>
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
        <ContentLibraryEditor />
        <VisualPageEditor />
      </main>
    </div>
  );
}
