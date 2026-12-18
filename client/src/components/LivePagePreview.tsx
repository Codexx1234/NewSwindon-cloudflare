import { useCallback, useEffect, useRef, useState } from "react";
import {
  LocateFixed,
  Monitor,
  RefreshCw,
  Smartphone,
  Tablet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  PageComponentProperties,
  PageSlug,
} from "../../../shared/pageContent";

interface PreviewRow {
  componentId: string;
  properties: PageComponentProperties;
  isVisible: boolean;
  isDeleted?: boolean;
}

interface LivePagePreviewProps {
  pageSlug: PageSlug;
  rows: PreviewRow[];
  selectedId: string | null;
  selectedProperties: PageComponentProperties;
  selectedVisible: boolean;
  dirty: boolean;
  onSelect?: (componentId: string) => void;
  onInlineTextChange?: (componentId: string, text: string) => void;
}

type PreviewDevice = "desktop" | "tablet" | "mobile";

export default function LivePagePreview({
  pageSlug,
  rows,
  selectedId,
  selectedProperties,
  selectedVisible,
  dirty,
  onSelect,
  onInlineTextChange,
}: LivePagePreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [ready, setReady] = useState(false);
  const path = pageSlug === "home" ? "/" : "/empresas";

  const sendSnapshot = useCallback(() => {
    const frame = iframeRef.current?.contentWindow;
    if (!frame) return;

    frame.postMessage(
      {
        type: "newswindon-editor-preview",
        pageSlug,
        selectedId,
        rows: rows
          .filter(row => !row.isDeleted)
          .map(row => ({
            componentId: row.componentId,
            properties:
              row.componentId === selectedId
                ? selectedProperties
                : row.properties,
            isVisible:
              row.componentId === selectedId ? selectedVisible : row.isVisible,
          })),
      },
      window.location.origin
    );
  }, [pageSlug, rows, selectedId, selectedProperties, selectedVisible]);

  const focusSelectedComponent = useCallback(() => {
    const frame = iframeRef.current?.contentWindow;
    if (!frame || !ready || !selectedId) return;
    frame.postMessage(
      {
        type: "newswindon-editor-focus",
        componentId: selectedId,
      },
      window.location.origin
    );
  }, [ready, selectedId]);

  useEffect(() => {
    setReady(false);
  }, [pageSlug]);

  useEffect(() => {
    focusSelectedComponent();
  }, [focusSelectedComponent]);

  useEffect(() => {
    sendSnapshot();
  }, [sendSnapshot, ready]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (
        event.origin !== window.location.origin ||
        event.source !== iframeRef.current?.contentWindow
      ) {
        return;
      }
      if (event.data?.type === "newswindon-editor-ready") {
        setReady(true);
        window.setTimeout(sendSnapshot, 0);
        return;
      }
      if (event.data?.type === "newswindon-editor-inline-text") {
        const componentId = event.data.componentId;
        const text = event.data.text;
        if (typeof componentId === "string" && typeof text === "string" && rows.some(row => row.componentId === componentId)) {
          onInlineTextChange?.(componentId, text.slice(0, 4000));
        }
        return;
      }
      if (event.data?.type !== "newswindon-editor-select") return;
      const componentId = event.data.componentId;
      if (
        typeof componentId === "string" &&
        rows.some(row => row.componentId === componentId)
      ) {
        onSelect?.(componentId);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onInlineTextChange, onSelect, rows, sendSnapshot]);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#cbd9e8] bg-[#e9f1f7] shadow-inner">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-white px-4 py-3">
        <div className="min-w-0">
          <p className="font-bold text-[#102a5c]">Vista en vivo</p>
          <p className="text-xs text-slate-500">
            Hacé clic sobre un elemento de la landing para editarlo. Los cambios
            locales se reflejan sin publicar.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.7rem] font-semibold ${ready ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-700"}`}
            role="status"
            aria-live="polite"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${ready ? "bg-emerald-500" : "animate-pulse bg-amber-500"}`}
              aria-hidden="true"
            />
            {ready ? "Preview conectada" : "Conectando preview…"}
          </span>
          <div
            className="flex rounded-lg border bg-slate-50 p-1"
            role="group"
            aria-label="Tamaño de vista previa"
          >
            <Button
              type="button"
              size="sm"
              variant={device === "desktop" ? "default" : "ghost"}
              className="h-8 gap-1.5 px-2.5"
              aria-label="Vista de escritorio"
              aria-pressed={device === "desktop"}
              onClick={() => setDevice("desktop")}
            >
              <Monitor className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Desktop</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant={device === "tablet" ? "default" : "ghost"}
              className="h-8 gap-1.5 px-2.5"
              aria-label="Vista de tablet"
              aria-pressed={device === "tablet"}
              onClick={() => setDevice("tablet")}
            >
              <Tablet className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Tablet</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant={device === "mobile" ? "default" : "ghost"}
              className="h-8 gap-1.5 px-2.5"
              aria-label="Vista de celular"
              aria-pressed={device === "mobile"}
              onClick={() => setDevice("mobile")}
            >
              <Smartphone className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Celular</span>
            </Button>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label="Ir al componente seleccionado"
            title={
              selectedId
                ? "Ir al componente seleccionado"
                : "Seleccioná un componente primero"
            }
            disabled={!ready || !selectedId}
            onClick={focusSelectedComponent}
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label="Recargar preview"
            onClick={() => {
              setReady(false);
              iframeRef.current?.contentWindow?.location.reload();
            }}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div
        className="relative min-h-[32rem] overflow-auto p-3 sm:p-5"
        aria-busy={!ready}
      >
        {dirty && (
          <div className="pointer-events-none absolute inset-x-5 top-5 z-10 flex justify-center">
            <span className="rounded-full border border-amber-200 bg-amber-50/95 px-3 py-1 text-xs font-bold text-amber-800 shadow-sm">
              Borrador local · todavía no publicado
            </span>
          </div>
        )}
        <div
          className={`mx-auto overflow-hidden rounded-xl bg-white shadow-[0_18px_60px_rgba(15,52,96,0.18)] transition-[width] duration-200 ${device === "mobile" ? "w-[390px] max-w-full" : device === "tablet" ? "w-[768px] max-w-full" : "w-full"}`}
        >
          <iframe
            ref={iframeRef}
            key={pageSlug}
            title={`Preview en vivo de ${pageSlug === "home" ? "Inicio" : "Empresas"}`}
            src={`${path}?editor_preview=1`}
            onLoad={() => {
              setReady(true);
              window.setTimeout(() => {
                sendSnapshot();
                focusSelectedComponent();
              }, 0);
            }}
            className="block h-[760px] w-full border-0 bg-white"
          />
        </div>
      </div>
      <div className="border-t bg-white px-4 py-3 text-xs text-slate-500">
        La vista es la landing SSR real dentro de un marco seguro. Para
        publicar, guardá el componente y luego usá “Publicar página”.
      </div>
    </div>
  );
}
