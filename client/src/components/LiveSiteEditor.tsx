import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Loader2, Save, Smartphone, Monitor, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type EditKind = "text" | "image" | "alt" | "href";
type InlineEdit = { selector: string; kind: EditKind; value: string };
type SelectedElement = {
  selector: string;
  kind: "text" | "image" | "href";
  value: string;
  href: string;
  alt: string;
  label: string;
};

const PAGES = [
  { path: "/", label: "Inicio" },
  { path: "/empresas", label: "Empresas" },
  { path: "/cursos", label: "Cursos" },
  { path: "/cambridge", label: "Cambridge" },
  { path: "/ingles-para-ninos", label: "Inglés para niños" },
  { path: "/ingles-adolescentes-adultos", label: "Adolescentes y adultos" },
  { path: "/conversacion", label: "Conversación" },
  { path: "/profesorados-traductorado", label: "Profesorados y traductorado" },
  { path: "/legal", label: "Información legal" },
] as const;

function upsertEdit(edits: InlineEdit[], next: InlineEdit) {
  const index = edits.findIndex(edit => edit.selector === next.selector && edit.kind === next.kind);
  if (index < 0) return [...edits, next];
  return edits.map((edit, i) => i === index ? next : edit);
}

export default function LiveSiteEditor() {
  const [pagePath, setPagePath] = useState<string>("/");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [draftEdits, setDraftEdits] = useState<InlineEdit[]>([]);
  const [selected, setSelected] = useState<SelectedElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const query = trpc.pages.getInlineEdits.useQuery({ pagePath }, {
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
  const savedEdits = useMemo(() => (query.data ?? []) as InlineEdit[], [query.data]);
  const dirty = JSON.stringify(draftEdits) !== JSON.stringify(savedEdits);

  useEffect(() => {
    setDraftEdits(savedEdits);
    setSelected(null);
  }, [pagePath, savedEdits]);

  const save = trpc.pages.saveInlineEdits.useMutation({
    onSuccess: async result => {
      await query.refetch();
      setSelected(null);
      toast.success(`Cambios guardados en ${result.editCount} elementos.`);
      if (iframeRef.current) iframeRef.current.src = `${pagePath}?editor_preview=1&inline_editor=1&refresh=${Date.now()}`;
    },
    onError: error => toast.error(error.message || "No se pudieron guardar los cambios."),
  });

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data;
      if (!data || typeof data !== "object") return;
      if (data.type === "newswindon-inline-selected") {
        if (typeof data.selector !== "string" || !["text", "image", "href"].includes(data.kind)) return;
        setSelected({
          selector: data.selector,
          kind: data.kind,
          value: typeof data.value === "string" ? data.value : "",
          href: typeof data.href === "string" ? data.href : "",
          alt: typeof data.alt === "string" ? data.alt : "",
          label: typeof data.label === "string" ? data.label : "Elemento seleccionado",
        });
      }
      if (data.type === "newswindon-inline-change" && typeof data.selector === "string" && typeof data.value === "string") {
        const edit: InlineEdit = { selector: data.selector, kind: "text", value: data.value.slice(0, 5_000) };
        setDraftEdits(current => upsertEdit(current, edit));
        setSelected(current => {
          if (!current || current.selector !== data.selector) return current;
          return { ...current, value: edit.value };
        });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const updateSelected = (kind: EditKind, value: string) => {
    if (!selected) return;
    const edit = { selector: selected.selector, kind, value: value.slice(0, 5_000) };
    setDraftEdits(current => upsertEdit(current, edit));
    setSelected(current => current ? {
      ...current,
      ...(kind === "image" ? { value } : {}),
      ...(kind === "alt" ? { alt: value } : {}),
      ...(kind === "href" ? { href: value } : {}),
    } : current);
    iframeRef.current?.contentWindow?.postMessage(
      { type: "newswindon-inline-apply", ...edit },
      window.location.origin
    );
  };

  const discard = () => {
    setDraftEdits(savedEdits);
    setSelected(null);
    if (iframeRef.current) iframeRef.current.src = `${pagePath}?editor_preview=1&inline_editor=1&refresh=${Date.now()}`;
  };

  return (
    <Card className="overflow-hidden border-[#cbd9e8] shadow-sm">
      <CardHeader className="border-b bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="text-xl text-[#102a5c]">Editor directo de todas las páginas</CardTitle>
            <CardDescription className="mt-1 max-w-3xl">
              Elegí una página y hacé clic directamente en su contenido. Editá los textos escribiendo sobre ellos; seleccioná imágenes o enlaces para cambiar su destino. Después tocá Guardar.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant={device === "desktop" ? "default" : "outline"} onClick={() => setDevice("desktop")}><Monitor className="mr-1.5 h-4 w-4" />PC</Button>
            <Button type="button" size="sm" variant={device === "mobile" ? "default" : "outline"} onClick={() => setDevice("mobile")}><Smartphone className="mr-1.5 h-4 w-4" />Celular</Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-4 md:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1 space-y-1.5">
            <Label htmlFor="live-site-page">Página que querés editar</Label>
            <select id="live-site-page" value={pagePath} onChange={event => setPagePath(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
              {PAGES.map(page => <option key={page.path} value={page.path}>{page.label}</option>)}
            </select>
          </div>
          <Button type="button" variant="outline" size="sm" asChild><a href={pagePath} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Abrir página</a></Button>
          <Button type="button" variant="outline" size="sm" disabled={!dirty || save.isPending || query.isError} onClick={discard}><RotateCcw className="mr-2 h-4 w-4" />Descartar</Button>
          <Button type="button" size="sm" disabled={!dirty || save.isPending || query.isLoading || query.isError} onClick={() => save.mutate({ pagePath, edits: draftEdits })}>
            {save.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar cambios
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span>{dirty ? "Hay cambios sin guardar." : "Todos los cambios están guardados."}</span>
          <span>{draftEdits.length} ajustes guardados en esta página</span>
        </div>
        {query.isError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <span>No se pudieron cargar los cambios guardados: {query.error.message}</span>
            <Button type="button" size="sm" variant="outline" onClick={() => void query.refetch()}>
              Reintentar
            </Button>
          </div>
        )}

        {selected && (
          <div className="grid gap-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-blue-700">Elemento seleccionado</p>
              <p className="mt-1 truncate font-semibold text-[#102a5c]">{selected.label}</p>
              <p className="mt-1 text-xs text-slate-500">{selected.kind === "image" ? "Imagen seleccionada" : selected.kind === "href" ? "Enlace seleccionado · podés editar el texto directamente en la vista" : "Texto seleccionado · escribí directamente sobre la página"}</p>
            </div>
            {selected.kind === "image" ? (
              <div className="space-y-2">
                <div className="space-y-1"><Label>URL de la imagen</Label><Input value={draftEdits.find(edit => edit.selector === selected.selector && edit.kind === "image")?.value ?? selected.value} onChange={event => updateSelected("image", event.target.value)} placeholder="https://…" /></div>
                <div className="space-y-1"><Label>Texto alternativo</Label><Input value={draftEdits.find(edit => edit.selector === selected.selector && edit.kind === "alt")?.value ?? selected.alt} onChange={event => updateSelected("alt", event.target.value)} /></div>
              </div>
            ) : selected.kind === "href" ? (
              <div className="space-y-1"><Label>Destino del enlace</Label><Input value={draftEdits.find(edit => edit.selector === selected.selector && edit.kind === "href")?.value ?? selected.href} onChange={event => updateSelected("href", event.target.value)} placeholder="#contacto o https://…" /></div>
            ) : (
              <p className="self-center text-sm text-blue-900">Hacé clic y escribí sobre el texto en la vista. El cambio queda como borrador hasta que guardes.</p>
            )}
          </div>
        )}

        <div className="overflow-hidden rounded-xl border bg-[#e9f1f7] p-2 sm:p-3">
          <div className={`mx-auto overflow-hidden rounded-lg bg-white shadow-xl transition-[width] duration-200 ${device === "mobile" ? "w-[390px] max-w-full" : "w-full"}`}>
            <iframe
              ref={iframeRef}
              key={pagePath}
              title={`Editor visual de ${PAGES.find(page => page.path === pagePath)?.label ?? pagePath}`}
              src={`${pagePath}?editor_preview=1&inline_editor=1`}
              className="block h-[75vh] min-h-[620px] w-full border-0 bg-white"
              onLoad={() => setSelected(null)}
            />
          </div>
        </div>
        <p className="text-xs leading-5 text-slate-500">
          El editor guarda los cambios en la base de datos por página. Los textos se editan sobre la vista; para imágenes y enlaces aparece el campo correspondiente al seleccionarlos.
        </p>
      </CardContent>
    </Card>
  );
}
