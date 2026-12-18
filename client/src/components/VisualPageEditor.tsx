import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ExternalLink,
  History,
  Info,
  Layers3,
  Loader2,
  Eye,
  EyeOff,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Undo2,
  WandSparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ConfirmActionDialog from "@/components/ConfirmActionDialog";
import { ImageUpload } from "@/components/ImageUpload";
import LivePagePreview from "@/components/LivePagePreview";
import type {
  PageComponentProperties,
  PageComponentType,
  PageSlug,
} from "../../../shared/pageContent";

const PAGE_LABELS: Record<PageSlug, string> = {
  home: "Inicio",
  empresas: "Empresas",
};

const TYPE_LABELS: Record<PageComponentType, string> = {
  text: "Texto",
  image: "Imagen",
  section: "Sección",
  button: "Botón",
};

const TYPE_OPTIONS: PageComponentType[] = [
  "text",
  "image",
  "section",
  "button",
];

type EditorRow = {
  id: number;
  pageSlug: string;
  componentId: string;
  componentType: string;
  section: string;
  label: string;
  properties: PageComponentProperties;
  publishedProperties: PageComponentProperties;
  sortOrder: number;
  publishedSortOrder: number;
  isVisible: boolean;
  publishedIsVisible: boolean;
  isDeleted: boolean;
  publishedAt: Date | null;
};

type HistoryRow = {
  id: number;
  componentId: string;
  changedAt: Date;
  changedBy: number | null;
  changeReason: string | null;
  action: string;
  newProperties: PageComponentProperties;
};

function asComponentType(value: string): PageComponentType {
  return value === "image" || value === "section" || value === "button"
    ? value
    : "text";
}

function asProperties(value: unknown): PageComponentProperties {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as PageComponentProperties)
    : {};
}

function asText(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asHexColor(value: unknown, fallback: string) {
  const color = asText(value).trim();
  return /^#[0-9a-f]{6}$/i.test(color) ? color : fallback;
}

function textTag(value: unknown): "p" | "h1" | "h2" | "h3" | "span" {
  return value === "h1" || value === "h2" || value === "h3" || value === "span"
    ? value
    : "p";
}

function textWeight(
  value: unknown
): "normal" | "medium" | "semibold" | "bold" | "black" {
  return value === "medium" ||
    value === "semibold" ||
    value === "bold" ||
    value === "black"
    ? value
    : "normal";
}

type PublishCheck = {
  severity: "error" | "info";
  message: string;
};

type DraftCheckpoint = {
  properties: PageComponentProperties;
  isVisible: boolean;
};

function getPublishChecks(rows: EditorRow[]): PublishCheck[] {
  const activeRows = rows.filter(row => !row.isDeleted);
  const checks: PublishCheck[] = [];

  if (activeRows.length === 0) {
    return [
      {
        severity: "error",
        message: "La landing no tiene componentes activos.",
      },
    ];
  }

  for (const row of activeRows) {
    const properties = asProperties(row.properties);
    const type = asComponentType(row.componentType);

    if (type === "text" && !asText(properties.text).trim()) {
      checks.push({
        severity: "error",
        message: `${row.label}: el contenido de texto está vacío.`,
      });
    }

    if (type === "image" && row.isVisible) {
      if (!asText(properties.imageUrl).trim()) {
        checks.push({
          severity: "error",
          message: `${row.label}: falta la URL de la imagen.`,
        });
      }
      if (!asText(properties.imageAlt).trim()) {
        checks.push({
          severity: "error",
          message: `${row.label}: falta el texto alternativo.`,
        });
      }
    }
  }

  const hiddenCount = activeRows.filter(row => !row.isVisible).length;
  if (hiddenCount > 0) {
    checks.push({
      severity: "info",
      message: `${hiddenCount} componente${hiddenCount === 1 ? " está" : "s están"} oculto${hiddenCount === 1 ? "" : "s"} en la landing publicada.`,
    });
  }

  return checks;
}

function PropertyEditor({
  row,
  properties,
  onChange,
}: {
  row: EditorRow;
  properties: PageComponentProperties;
  onChange: (next: PageComponentProperties) => void;
}) {
  const type = asComponentType(row.componentType);
  const set = (key: string, value: unknown) =>
    onChange({ ...properties, [key]: value });

  if (type === "text") {
    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="editor-text">Contenido de texto</Label>
          <Textarea
            id="editor-text"
            value={asText(properties.text)}
            onChange={event => set("text", event.target.value)}
            rows={6}
            maxLength={4000}
          />
          <div className="flex items-start justify-between gap-3 text-xs text-slate-500">
            <p>Texto plano seguro. No se interpreta HTML ni código.</p>
            <span className="shrink-0 tabular-nums">
              {asText(properties.text).length}/4000
            </span>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="editor-tag">Etiqueta semántica</Label>
            <Select
              value={textTag(properties.tag)}
              onValueChange={value => set("tag", value)}
            >
              <SelectTrigger id="editor-tag">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="h1">Título H1</SelectItem>
                <SelectItem value="h2">Título H2</SelectItem>
                <SelectItem value="h3">Título H3</SelectItem>
                <SelectItem value="p">Párrafo</SelectItem>
                <SelectItem value="span">Texto breve</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="editor-align">Alineación</Label>
            <Select
              value={
                properties.align === "center" || properties.align === "right"
                  ? properties.align
                  : "left"
              }
              onValueChange={value => set("align", value)}
            >
              <SelectTrigger id="editor-align">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="left">Izquierda</SelectItem>
                <SelectItem value="center">Centro</SelectItem>
                <SelectItem value="right">Derecha</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="editor-font-weight">Peso</Label>
            <Select
              value={textWeight(properties.fontWeight)}
              onValueChange={value => set("fontWeight", value)}
            >
              <SelectTrigger id="editor-font-weight">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="medium">Medio</SelectItem>
                <SelectItem value="semibold">Seminegrita</SelectItem>
                <SelectItem value="bold">Negrita</SelectItem>
                <SelectItem value="black">Extra negrita</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="editor-line-height">Interlineado</Label>
            <Input
              id="editor-line-height"
              type="number"
              min={1}
              max={2.4}
              step={0.1}
              value={asNumber(properties.lineHeight) || ""}
              onChange={event =>
                set(
                  "lineHeight",
                  event.target.value === ""
                    ? undefined
                    : Number(event.target.value)
                )
              }
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="editor-font-size">Tamaño (px)</Label>
            <Input
              id="editor-font-size"
              type="number"
              min={8}
              max={96}
              value={asNumber(properties.fontSize) || ""}
              onChange={event =>
                set(
                  "fontSize",
                  event.target.value === ""
                    ? undefined
                    : Number(event.target.value)
                )
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="editor-color">Color del texto</Label>
            <div className="flex gap-2">
              <Input
                id="editor-color"
                inputMode="text"
                placeholder="#102a5c"
                value={asText(properties.color)}
                onChange={event => set("color", event.target.value)}
              />
              <Input
                type="color"
                aria-label="Selector de color del texto"
                value={asHexColor(properties.color, "#102a5c")}
                onChange={event => set("color", event.target.value)}
                className="h-10 w-12 shrink-0 cursor-pointer p-1"
              />
            </div>
            <p className="text-xs text-slate-500">
              Hexadecimal, RGB o HSL seguros.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (type === "image") {
    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="editor-image-url">URL de imagen</Label>
          <Input
            id="editor-image-url"
            type="url"
            value={asText(properties.imageUrl)}
            onChange={event => set("imageUrl", event.target.value)}
            placeholder="https://… o /manus-storage/…"
            maxLength={2000}
          />
          <p className="text-xs text-slate-500">
            Solo HTTPS, HTTP o rutas locales. Los scripts y protocolos inseguros
            se rechazan.
          </p>
        </div>
        <div className="space-y-2">
          <Label>Subir imagen a Cloudflare R2</Label>
          <ImageUpload
            currentUrl={asText(properties.imageUrl)}
            onUploadSuccess={url => set("imageUrl", url)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="editor-image-alt">Texto alternativo</Label>
          <Input
            id="editor-image-alt"
            value={asText(properties.imageAlt)}
            onChange={event => set("imageAlt", event.target.value)}
            maxLength={240}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="editor-image-fit">Ajuste</Label>
            <Select
              value={properties.objectFit === "contain" ? "contain" : "cover"}
              onValueChange={value => set("objectFit", value)}
            >
              <SelectTrigger id="editor-image-fit">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cover">Cubrir</SelectItem>
                <SelectItem value="contain">Contener</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="editor-image-width">Ancho (%)</Label>
            <Input
              id="editor-image-width"
              type="number"
              min={10}
              max={100}
              value={asNumber(properties.width, 100)}
              onChange={event => set("width", Number(event.target.value))}
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="editor-image-height">Alto (px)</Label>
            <Input
              id="editor-image-height"
              type="number"
              min={0}
              max={2000}
              value={asNumber(properties.height) || ""}
              onChange={event =>
                set(
                  "height",
                  event.target.value === ""
                    ? undefined
                    : Number(event.target.value)
                )
              }
            />
            <p className="text-xs text-slate-500">
              Dejá vacío para conservar la proporción.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="editor-image-loading">Carga</Label>
            <Select
              value={properties.loading === "eager" ? "eager" : "lazy"}
              onValueChange={value => set("loading", value)}
            >
              <SelectTrigger id="editor-image-loading">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="lazy">Diferida</SelectItem>
                <SelectItem value="eager">Prioritaria</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    );
  }

  if (type === "button") {
    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="editor-button-label">Texto del botón</Label>
            <span className="text-xs tabular-nums text-slate-500">
              {asText(properties.label).length}/120
            </span>
          </div>
          <Input
            id="editor-button-label"
            value={asText(properties.label)}
            onChange={event => set("label", event.target.value)}
            maxLength={120}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="editor-button-href">Destino</Label>
          <Input
            id="editor-button-href"
            value={asText(properties.href)}
            onChange={event => set("href", event.target.value)}
            maxLength={2000}
            placeholder="#contacto o /empresas"
          />
          <p className="text-xs text-slate-500">
            Se permiten anclas, rutas del sitio, HTTPS, teléfono y correo.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="editor-button-variant">Estilo</Label>
          <Select
            value={
              properties.variant === "pink" ||
              properties.variant === "light" ||
              properties.variant === "outline"
                ? properties.variant
                : "coral"
            }
            onValueChange={value => set("variant", value)}
          >
            <SelectTrigger id="editor-button-variant">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="coral">Coral</SelectItem>
              <SelectItem value="pink">Rosa</SelectItem>
              <SelectItem value="light">Claro</SelectItem>
              <SelectItem value="outline">Contorno</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="editor-section-color">Color de fondo</Label>
        <div className="flex gap-2">
          <Input
            id="editor-section-color"
            placeholder="#fffaf4"
            value={asText(properties.backgroundColor)}
            onChange={event => set("backgroundColor", event.target.value)}
          />
          <Input
            type="color"
            aria-label="Selector de color de fondo"
            value={asHexColor(properties.backgroundColor, "#fffaf4")}
            onChange={event => set("backgroundColor", event.target.value)}
            className="h-10 w-12 shrink-0 cursor-pointer p-1"
          />
        </div>
        <p className="text-xs text-slate-500">
          Usá un color con contraste suficiente para el contenido.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="editor-section-top">Padding superior (px)</Label>
          <Input
            id="editor-section-top"
            type="number"
            min={0}
            max={240}
            value={asNumber(properties.paddingTop) || ""}
            onChange={event =>
              set(
                "paddingTop",
                event.target.value === ""
                  ? undefined
                  : Number(event.target.value)
              )
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="editor-section-bottom">Padding inferior (px)</Label>
          <Input
            id="editor-section-bottom"
            type="number"
            min={0}
            max={240}
            value={asNumber(properties.paddingBottom) || ""}
            onChange={event =>
              set(
                "paddingBottom",
                event.target.value === ""
                  ? undefined
                  : Number(event.target.value)
              )
            }
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="editor-section-radius">Radio (px)</Label>
        <Input
          id="editor-section-radius"
          type="number"
          min={0}
          max={96}
          value={asNumber(properties.radius) || ""}
          onChange={event =>
            set(
              "radius",
              event.target.value === "" ? undefined : Number(event.target.value)
            )
          }
        />
      </div>
    </div>
  );
}

export default function VisualPageEditor({
  onDirtyChange,
}: {
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const [pageSlug, setPageSlug] = useState<PageSlug>("home");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftProperties, setDraftProperties] =
    useState<PageComponentProperties>({});
  const [draftVisible, setDraftVisible] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [pendingSelection, setPendingSelection] = useState<string | null>(null);
  const [pendingPage, setPendingPage] = useState<PageSlug | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EditorRow | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<HistoryRow | null>(null);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [componentQuery, setComponentQuery] = useState("");
  const [sectionFilter, setSectionFilter] = useState("all");
  const [componentTypeFilter, setComponentTypeFilter] = useState<
    PageComponentType | "all"
  >("all");
  const [showHidden, setShowHidden] = useState(true);
  const [undoStack, setUndoStack] = useState<DraftCheckpoint[]>([]);
  const [redoStack, setRedoStack] = useState<DraftCheckpoint[]>([]);
  const componentButtonRefs = useRef<Record<string, HTMLButtonElement | null>>(
    {}
  );
  const propertiesPanelRef = useRef<HTMLDivElement>(null);
  const utils = trpc.useUtils();
  const contentQuery = trpc.pages.getContent.useQuery({ pageSlug });
  const rows = useMemo(
    () => (contentQuery.data ?? []) as unknown as EditorRow[],
    [contentQuery.data]
  );
  const selected = rows.find(row => row.componentId === selectedId) ?? null;
  const historyQuery = trpc.pages.getVersionHistory.useQuery(
    { pageSlug, componentId: selectedId ?? undefined },
    { enabled: historyOpen && Boolean(selectedId) }
  );
  const selectedProperties =
    selectedId === selected?.componentId
      ? draftProperties
      : asProperties(selected?.properties);

  useEffect(() => {
    if (!selectedId && rows[0]) setSelectedId(rows[0].componentId);
    if (selectedId && !rows.some(row => row.componentId === selectedId))
      setSelectedId(rows[0]?.componentId ?? null);
  }, [rows, selectedId]);

  useEffect(() => {
    if (!selected || dirty) return;
    setDraftProperties(asProperties(selected.properties));
    setDraftVisible(selected.isVisible);
    setUndoStack([]);
    setRedoStack([]);
  }, [selected, dirty]);

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    if (!dirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  const visibleRows = useMemo(
    () =>
      [...rows]
        .filter(row => !row.isDeleted)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id),
    [rows]
  );
  const sectionOptions = useMemo(
    () => Array.from(new Set(visibleRows.map(row => row.section))).sort(),
    [visibleRows]
  );
  const filteredRows = useMemo(() => {
    const normalizedQuery = componentQuery.trim().toLocaleLowerCase("es-AR");
    return visibleRows.filter(row => {
      const matchesSection =
        sectionFilter === "all" || row.section === sectionFilter;
      const matchesType =
        componentTypeFilter === "all" ||
        asComponentType(row.componentType) === componentTypeFilter;
      const matchesVisibility = showHidden || row.isVisible;
      const matchesQuery =
        !normalizedQuery ||
        `${row.label} ${row.componentId} ${row.section}`
          .toLocaleLowerCase("es-AR")
          .includes(normalizedQuery);
      return matchesSection && matchesType && matchesVisibility && matchesQuery;
    });
  }, [
    componentQuery,
    componentTypeFilter,
    sectionFilter,
    showHidden,
    visibleRows,
  ]);
  const publishChecks = useMemo(
    () => getPublishChecks(visibleRows),
    [visibleRows]
  );
  const publishBlocked = publishChecks.some(
    check => check.severity === "error"
  );
  const activeComponentCount = visibleRows.filter(row => !row.isDeleted).length;
  const hiddenComponentCount = visibleRows.filter(
    row => !row.isDeleted && !row.isVisible
  ).length;
  const updateMutation = trpc.pages.updateComponentProperties.useMutation({
    onSuccess: () => {
      setDirty(false);
      setUndoStack([]);
      setRedoStack([]);
      void utils.pages.getContent.invalidate({ pageSlug });
      toast.success("Borrador guardado");
    },
    onError: error =>
      toast.error(error.message || "No se pudo guardar el borrador"),
  });
  const reorderMutation = trpc.pages.reorderComponents.useMutation({
    onSuccess: () => {
      void utils.pages.getContent.invalidate({ pageSlug });
      toast.success("Orden actualizado en el borrador");
    },
    onError: error => toast.error(error.message || "No se pudo reordenar"),
  });
  const duplicateMutation = trpc.pages.duplicateComponent.useMutation({
    onSuccess: created => {
      void utils.pages.getContent.invalidate({ pageSlug });
      setSelectedId(created.componentId);
      toast.success("Componente duplicado como borrador");
    },
    onError: error => toast.error(error.message || "No se pudo duplicar"),
  });
  const deleteMutation = trpc.pages.deleteComponent.useMutation({
    onSuccess: () => {
      setDeleteTarget(null);
      setSelectedId(null);
      void utils.pages.getContent.invalidate({ pageSlug });
      toast.success("Componente ocultado del borrador");
    },
    onError: error => toast.error(error.message || "No se pudo ocultar"),
  });
  const publishMutation = trpc.pages.publishPage.useMutation({
    onSuccess: result => {
      void utils.pages.getContent.invalidate({ pageSlug });
      toast.success(`Página publicada · ${result.componentCount} componentes`);
    },
    onError: error => toast.error(error.message || "No se pudo publicar"),
  });
  const restoreMutation = trpc.pages.restoreVersion.useMutation({
    onSuccess: () => {
      setRestoreTarget(null);
      setDirty(false);
      void utils.pages.getContent.invalidate({ pageSlug });
      void utils.pages.getVersionHistory.invalidate({
        pageSlug,
        componentId: selectedId ?? undefined,
      });
      toast.success("Versión restaurada en el borrador");
    },
    onError: error => toast.error(error.message || "No se pudo restaurar"),
  });

  const selectComponent = (componentId: string) => {
    if (dirty) {
      setPendingSelection(componentId);
      return;
    }
    setSelectedId(componentId);
    setHistoryOpen(false);
  };

  const selectPage = (nextPage: PageSlug) => {
    if (nextPage === pageSlug) return;
    if (dirty) {
      setPendingPage(nextPage);
      return;
    }
    setPageSlug(nextPage);
    setSelectedId(null);
    setHistoryOpen(false);
  };

  const handleComponentKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    row: EditorRow
  ) => {
    const currentIndex = filteredRows.findIndex(
      item => item.componentId === row.componentId
    );
    if (currentIndex < 0) return;

    let nextIndex = currentIndex;
    if (event.key === "ArrowDown") nextIndex += 1;
    if (event.key === "ArrowUp") nextIndex -= 1;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = filteredRows.length - 1;
    if (nextIndex === currentIndex) return;

    event.preventDefault();
    const next = filteredRows[nextIndex];
    if (!next) return;
    selectComponent(next.componentId);
    if (!dirty) {
      window.requestAnimationFrame(() =>
        componentButtonRefs.current[next.componentId]?.focus()
      );
    }
  };

  useEffect(() => {
    if (!selectedId || typeof window === "undefined") return;
    if (!window.matchMedia("(max-width: 1279px)").matches) return;
    const frame = window.requestAnimationFrame(() => {
      propertiesPanelRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selectedId]);

  const discardAnd = (action: () => void) => {
    setDirty(false);
    setUndoStack([]);
    setRedoStack([]);
    setPendingSelection(null);
    setPendingPage(null);
    action();
  };

  const updateDraft = (
    nextProperties: PageComponentProperties,
    nextVisible = draftVisible
  ) => {
    setUndoStack(stack => [
      ...stack.slice(-19),
      { properties: draftProperties, isVisible: draftVisible },
    ]);
    setRedoStack([]);
    setDraftProperties(nextProperties);
    setDraftVisible(nextVisible);
    setDirty(true);
  };

  const updateInlineText = (componentId: string, text: string) => {
    const row = rows.find(item => item.componentId === componentId);
    if (!row) return;
    const type = asComponentType(row.componentType);
    if (type !== "text" && type !== "button") return;
    const current = componentId === selectedId ? draftProperties : asProperties(row.properties);
    updateDraft({ ...current, [type === "button" ? "label" : "text"]: text });
    setSelectedId(componentId);
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const undoDraft = () => {
    const previous = undoStack[undoStack.length - 1];
    if (!previous) return;
    setRedoStack(stack => [
      ...stack.slice(-19),
      { properties: draftProperties, isVisible: draftVisible },
    ]);
    setUndoStack(stack => stack.slice(0, -1));
    setDraftProperties(previous.properties);
    setDraftVisible(previous.isVisible);
    setDirty(true);
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const redoDraft = () => {
    const next = redoStack[redoStack.length - 1];
    if (!next) return;
    setUndoStack(stack => [
      ...stack.slice(-19),
      { properties: draftProperties, isVisible: draftVisible },
    ]);
    setRedoStack(stack => stack.slice(0, -1));
    setDraftProperties(next.properties);
    setDraftVisible(next.isVisible);
    setDirty(true);
  };

  const saveDraft = useCallback(() => {
    if (!selected) return;
    updateMutation.mutate({
      pageSlug,
      componentId: selected.componentId,
      properties: draftProperties,
      isVisible: draftVisible,
    });
  }, [draftProperties, draftVisible, pageSlug, selected, updateMutation]);

  useEffect(() => {
    const handleEditorShortcut = (event: globalThis.KeyboardEvent) => {
      const target = event.target;
      const isTextField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable);
      const modifier = event.ctrlKey || event.metaKey;
      if (modifier && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (dirty && !updateMutation.isPending) saveDraft();
        return;
      }
      if (isTextField || !modifier) return;
      if (event.key.toLowerCase() === "z" && !event.shiftKey) {
        event.preventDefault();
        undoDraft();
      } else if (
        (event.key.toLowerCase() === "z" && event.shiftKey) ||
        event.key.toLowerCase() === "y"
      ) {
        event.preventDefault();
        redoDraft();
      }
    };
    window.addEventListener("keydown", handleEditorShortcut);
    return () => window.removeEventListener("keydown", handleEditorShortcut);
  }, [dirty, redoDraft, saveDraft, undoDraft, updateMutation.isPending]);

  const resetToPublished = () => {
    if (!selected) return;
    updateDraft(
      asProperties(selected.publishedProperties),
      selected.publishedIsVisible
    );
    toast.info(
      "Se cargó la versión publicada; guardala para convertirla en borrador."
    );
  };

  const moveSelected = (direction: -1 | 1) => {
    if (!selected || dirty) return;
    const index = visibleRows.findIndex(
      row => row.componentId === selected.componentId
    );
    const targetIndex = index + direction;
    if (index < 0 || targetIndex < 0 || targetIndex >= visibleRows.length)
      return;
    const next = [...visibleRows];
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    reorderMutation.mutate({
      pageSlug,
      orders: next.map((row, order) => ({
        componentId: row.componentId,
        newOrder: order * 10,
      })),
    });
  };

  if (contentQuery.isLoading)
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Loader2
          className="h-7 w-7 animate-spin text-[#246bce]"
          aria-label="Cargando editor"
        />
      </div>
    );
  if (contentQuery.isError)
    return (
      <Card>
        <CardHeader>
          <CardTitle>No se pudo cargar el editor</CardTitle>
          <CardDescription>{contentQuery.error.message}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => contentQuery.refetch()}>Reintentar</Button>
        </CardContent>
      </Card>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#e7f0ff] px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[#246bce]">
            <WandSparkles className="h-3.5 w-3.5" aria-hidden="true" /> Live
            Editor seguro
          </div>
          <h1 className="text-3xl font-black tracking-tight text-[#102a5c]">
            Editar páginas públicas
          </h1>
          <p className="mt-1 max-w-2xl text-muted-foreground">
            Seleccioná un elemento de la landing real, editá su contenido y mirá
            los cambios mientras escribís. El resultado se guarda como borrador
            hasta que lo confirmes con “Publicar página”.
          </p>
          <div
            className={`mt-4 rounded-xl border px-3 py-2 text-sm ${publishBlocked ? "border-amber-200 bg-amber-50 text-amber-900" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}
            role="status"
            aria-live="polite"
          >
            <p className="flex items-center gap-2 font-semibold">
              {publishBlocked && (
                <AlertTriangle
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              )}
              {publishBlocked
                ? "Hay elementos que revisar antes de publicar"
                : "La landing está lista para revisar"}
            </p>
            {publishChecks.length > 0 && (
              <ul className="mt-1 list-inside list-disc text-xs">
                {publishChecks.slice(0, 3).map(check => (
                  <li key={check.message}>{check.message}</li>
                ))}
                {publishChecks.length > 3 && (
                  <li>
                    Hay {publishChecks.length - 3} aviso
                    {publishChecks.length - 3 === 1 ? "" : "s"} adicional
                    {publishChecks.length - 3 === 1 ? "" : "es"}.
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${dirty ? "border-amber-200 bg-amber-50 text-amber-900" : "border-slate-200 bg-slate-50 text-slate-600"}`}
            role="status"
            aria-live="polite"
          >
            {dirty ? "Borrador sin guardar" : "Borrador guardado"}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={undoDraft}
            disabled={undoStack.length === 0}
            aria-label="Deshacer último cambio"
            title="Deshacer (Ctrl/Cmd+Z)"
          >
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={redoDraft}
            disabled={redoStack.length === 0}
            aria-label="Rehacer último cambio"
            title="Rehacer (Ctrl/Cmd+Shift+Z)"
          >
            <Redo2 className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              window.open(
                pageSlug === "home" ? "/" : "/empresas",
                "_blank",
                "noopener,noreferrer"
              )
            }
          >
            <ExternalLink className="mr-2 h-4 w-4" /> Ver publicada
          </Button>
          <Button
            disabled={
              dirty ||
              publishBlocked ||
              publishMutation.isPending ||
              rows.length === 0
            }
            onClick={() => setPublishDialogOpen(true)}
          >
            <Save className="mr-2 h-4 w-4" />
            {publishMutation.isPending ? "Publicando…" : "Publicar página"}
          </Button>
        </div>
      </div>

      <Card className="border-[#cbd9e8] shadow-sm">
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[#0f3460] p-2 text-[#f6c85f]">
              <Layers3 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-bold text-[#102a5c]">Elegí una landing</p>
              <p className="text-sm text-muted-foreground">
                El editor trabaja solo sobre Home y Empresas.
              </p>
            </div>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <Button
              variant={pageSlug === "home" ? "default" : "outline"}
              className="flex-1 sm:flex-none"
              onClick={() => selectPage("home")}
            >
              Inicio
            </Button>
            <Button
              variant={pageSlug === "empresas" ? "default" : "outline"}
              className="flex-1 sm:flex-none"
              onClick={() => selectPage("empresas")}
            >
              Empresas
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(15rem,18rem)_minmax(38rem,1fr)_minmax(19rem,23rem)] xl:items-start">
        <Card className="order-2 min-w-0 overflow-hidden xl:order-1 xl:sticky xl:top-4 xl:self-start">
          <CardHeader className="border-b bg-slate-50 pb-4">
            <CardTitle className="flex items-center justify-between text-base">
              Componentes{" "}
              <span className="rounded-full bg-white px-2 py-1 text-xs font-semibold text-slate-500">
                {filteredRows.length}/{visibleRows.length}
              </span>
            </CardTitle>
            <CardDescription>
              Buscá por nombre o ruta, filtrá por sección y seleccioná desde la
              landing o esta lista.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 p-2">
            <div className="space-y-2 px-1">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  value={componentQuery}
                  onChange={event => setComponentQuery(event.target.value)}
                  placeholder="Buscar componente…"
                  aria-label="Buscar componente"
                  className="pl-9"
                />
              </div>
              <Select value={sectionFilter} onValueChange={setSectionFilter}>
                <SelectTrigger aria-label="Filtrar por sección">
                  <SelectValue placeholder="Todas las secciones" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las secciones</SelectItem>
                  {sectionOptions.map(section => (
                    <SelectItem key={section} value={section}>
                      {section}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={componentTypeFilter}
                onValueChange={value =>
                  setComponentTypeFilter(value as PageComponentType | "all")
                }
              >
                <SelectTrigger aria-label="Filtrar por tipo">
                  <SelectValue placeholder="Todos los tipos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los tipos</SelectItem>
                  {TYPE_OPTIONS.map(type => (
                    <SelectItem key={type} value={type}>
                      {TYPE_LABELS[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.7rem] text-slate-500">
                  {filteredRows.length} resultado
                  {filteredRows.length === 1 ? "" : "s"}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-xs"
                  onClick={() => {
                    setComponentQuery("");
                    setSectionFilter("all");
                    setComponentTypeFilter("all");
                    setShowHidden(true);
                  }}
                  disabled={
                    !componentQuery &&
                    sectionFilter === "all" &&
                    componentTypeFilter === "all" &&
                    showHidden
                  }
                >
                  <X className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                  Limpiar filtros
                </Button>
              </div>
              <label className="flex items-center justify-between gap-3 rounded-lg border bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
                <span className="flex items-center gap-2">
                  {showHidden ? (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Mostrar ocultos
                </span>
                <Switch
                  checked={showHidden}
                  onCheckedChange={setShowHidden}
                  aria-label="Mostrar componentes ocultos"
                />
              </label>
            </div>
            <p className="px-1 text-[0.7rem] text-slate-500">
              Usá ↑ ↓ o Inicio/Fin para moverte y Enter para seleccionar.
            </p>
            <div className="max-h-[38rem] space-y-1 overflow-y-auto pr-1">
              {filteredRows.map(row => {
                const index = visibleRows.findIndex(
                  item => item.componentId === row.componentId
                );
                return (
                  <div
                    key={row.componentId}
                    className={`flex items-center gap-1 rounded-xl p-1 ${selectedId === row.componentId ? "bg-[#eef5ff]" : "hover:bg-slate-50"}`}
                  >
                    <button
                      ref={node => {
                        componentButtonRefs.current[row.componentId] = node;
                      }}
                      type="button"
                      onClick={() => selectComponent(row.componentId)}
                      onKeyDown={event => handleComponentKeyDown(event, row)}
                      aria-pressed={selectedId === row.componentId}
                      aria-label={`${row.label}, ${TYPE_LABELS[asComponentType(row.componentType)]}, sección ${row.section}`}
                      className="min-w-0 flex-1 rounded-lg px-2 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#246bce]"
                    >
                      <span className="block truncate text-sm font-semibold text-[#102a5c]">
                        {row.label}
                      </span>
                      <span className="block truncate text-xs text-slate-500">
                        {row.section} ·{" "}
                        {TYPE_LABELS[asComponentType(row.componentType)]}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="rounded-md p-1.5 text-slate-400 hover:bg-white hover:text-[#246bce] disabled:opacity-30"
                      onClick={() => moveSelected(-1)}
                      disabled={
                        row.componentId !== selectedId ||
                        index === 0 ||
                        dirty ||
                        reorderMutation.isPending
                      }
                      aria-label={`Subir ${row.label}`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      className="rounded-md p-1.5 text-slate-400 hover:bg-white hover:text-[#246bce] disabled:opacity-30"
                      onClick={() => moveSelected(1)}
                      disabled={
                        row.componentId !== selectedId ||
                        index === visibleRows.length - 1 ||
                        dirty ||
                        reorderMutation.isPending
                      }
                      aria-label={`Bajar ${row.label}`}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
              {filteredRows.length === 0 && (
                <div className="p-5 text-center text-sm text-slate-500">
                  No hay componentes que coincidan con estos filtros.
                  {(componentQuery ||
                    sectionFilter !== "all" ||
                    componentTypeFilter !== "all" ||
                    !showHidden) && (
                    <button
                      type="button"
                      className="mt-2 block w-full font-semibold text-[#246bce] hover:underline"
                      onClick={() => {
                        setComponentQuery("");
                        setSectionFilter("all");
                        setComponentTypeFilter("all");
                        setShowHidden(true);
                      }}
                    >
                      Limpiar filtros
                    </button>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="order-1 min-w-0 xl:order-2">
          <LivePagePreview
            pageSlug={pageSlug}
            rows={visibleRows}
            selectedId={selectedId}
            selectedProperties={selectedProperties}
            selectedVisible={draftVisible}
            dirty={dirty}
            onSelect={selectComponent}
            onInlineTextChange={updateInlineText}
          />
        </div>

        <Card
          ref={propertiesPanelRef}
          className="order-3 min-w-0 scroll-mt-4 overflow-hidden xl:sticky xl:top-4 xl:self-start"
        >
          <CardHeader className="border-b bg-slate-50 pb-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle className="text-base">Propiedades</CardTitle>
                <CardDescription>
                  {selected?.label ?? "Seleccioná un componente"}
                </CardDescription>
                {selected && (
                  <code className="mt-2 block max-w-[15rem] truncate rounded bg-slate-100 px-2 py-1 text-[0.65rem] text-slate-500">
                    {selected.componentId}
                  </code>
                )}
              </div>
              {selected && (
                <span className="rounded-full bg-[#e7f0ff] px-2 py-1 text-[0.68rem] font-bold text-[#246bce]">
                  {TYPE_LABELS[asComponentType(selected.componentType)]}
                </span>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-5 p-4">
            {selected ? (
              <>
                <PropertyEditor
                  row={selected}
                  properties={draftProperties}
                  onChange={updateDraft}
                />
                <div className="flex items-center justify-between rounded-xl border bg-slate-50 p-3">
                  <div>
                    <Label htmlFor="editor-visible" className="font-semibold">
                      Visible en el borrador
                    </Label>
                    <p className="text-xs text-slate-500">
                      Se actualiza en la preview al instante; requiere publicar
                      para verse en producción.
                    </p>
                  </div>
                  <Switch
                    id="editor-visible"
                    checked={draftVisible}
                    onCheckedChange={value =>
                      updateDraft(draftProperties, value)
                    }
                  />
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    className="flex-1"
                    onClick={saveDraft}
                    disabled={!dirty || updateMutation.isPending}
                  >
                    {updateMutation.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    Guardar borrador
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      if (!selected) return;
                      setDraftProperties(asProperties(selected.properties));
                      setDraftVisible(selected.isVisible);
                      setUndoStack([]);
                      setRedoStack([]);
                      setDirty(false);
                    }}
                    disabled={!dirty}
                  >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Descartar
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={resetToPublished}
                    disabled={!selected || updateMutation.isPending}
                    title="Cargar la versión publicada en el borrador"
                  >
                    Usar publicado
                  </Button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Button
                    variant="outline"
                    onClick={() =>
                      duplicateMutation.mutate({
                        pageSlug,
                        componentId: selected.componentId,
                      })
                    }
                    disabled={duplicateMutation.isPending}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Duplicar
                  </Button>
                  <Button
                    variant="outline"
                    className="text-rose-600 hover:text-rose-700"
                    onClick={() => setDeleteTarget(selected)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Ocultar
                  </Button>
                </div>
                <Button
                  variant="ghost"
                  className="w-full justify-start"
                  onClick={() => setHistoryOpen(open => !open)}
                >
                  <History className="mr-2 h-4 w-4" />
                  {historyOpen
                    ? "Ocultar historial"
                    : "Ver historial y restaurar"}
                </Button>
                {historyOpen && (
                  <div className="space-y-2 rounded-xl border bg-slate-50 p-3">
                    {historyQuery.isLoading ? (
                      <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#246bce]" />
                    ) : historyQuery.data?.length ? (
                      historyQuery.data.map(version => (
                        <div
                          key={version.id}
                          className="flex items-start justify-between gap-2 rounded-lg bg-white p-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-700">
                              {version.action === "restore"
                                ? "Restauración"
                                : version.action === "delete"
                                  ? "Ocultación"
                                  : version.action === "reorder"
                                    ? "Reordenamiento"
                                    : "Edición"}
                            </p>
                            <p className="truncate text-slate-500">
                              {new Date(version.changedAt).toLocaleString(
                                "es-AR"
                              )}{" "}
                              · {version.changeReason || "Sin motivo"}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setRestoreTarget(version as HistoryRow)
                            }
                            disabled={restoreMutation.isPending}
                          >
                            Restaurar
                          </Button>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500">
                        Todavía no hay versiones guardadas.
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-xl border border-dashed p-5 text-center text-sm text-slate-500">
                Seleccioná un componente del canvas o de la lista.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#cbd9e8] bg-[#fbfdff]">
        <CardContent className="flex items-start gap-3 p-4 text-sm text-slate-600">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-[#246bce]"
            aria-hidden="true"
          />
          <p>
            <strong className="text-[#102a5c]">Flujo recomendado:</strong> editá
            sobre la landing real, guardá el borrador cuando te convenza el
            resultado y publicá solo cuando todo esté listo. También podés usar{" "}
            <kbd className="rounded border bg-white px-1.5 py-0.5 text-xs font-semibold">
              Ctrl/Cmd + S
            </kbd>{" "}
            para guardar. El servidor valida campos, URLs y estilos; no se
            admite HTML, JavaScript ni CSS arbitrario.
          </p>
        </CardContent>
      </Card>

      <ConfirmActionDialog
        open={publishDialogOpen}
        onOpenChange={setPublishDialogOpen}
        title={`Publicar página de ${PAGE_LABELS[pageSlug]}`}
        description={`Se publicarán ${activeComponentCount} componente${activeComponentCount === 1 ? "" : "s"} del borrador${hiddenComponentCount > 0 ? `, con ${hiddenComponentCount} oculto${hiddenComponentCount === 1 ? "" : "s"}` : ""}. Esta acción reemplazará la versión pública actual.`}
        confirmLabel="Publicar página"
        isPending={publishMutation.isPending}
        onConfirm={() => {
          publishMutation.mutate({ pageSlug });
          setPublishDialogOpen(false);
        }}
      />
      <ConfirmActionDialog
        open={pendingSelection !== null}
        onOpenChange={open => {
          if (!open) setPendingSelection(null);
        }}
        title="Cambios sin guardar"
        description="Si cambiás de componente ahora, perderás el borrador local de este componente."
        confirmLabel="Descartar y cambiar"
        onConfirm={() => {
          const target = pendingSelection;
          discardAnd(() => {
            if (target) setSelectedId(target);
          });
        }}
      />
      <ConfirmActionDialog
        open={pendingPage !== null}
        onOpenChange={open => {
          if (!open) setPendingPage(null);
        }}
        title="Cambios sin guardar"
        description="Si cambiás de página ahora, perderás el borrador local de este componente."
        confirmLabel="Descartar y cambiar"
        onConfirm={() => {
          const target = pendingPage;
          discardAnd(() => {
            if (target) {
              setPageSlug(target);
              setSelectedId(null);
              setHistoryOpen(false);
            }
          });
        }}
      />
      <ConfirmActionDialog
        open={deleteTarget !== null}
        onOpenChange={open => {
          if (!open) setDeleteTarget(null);
        }}
        title="Ocultar componente"
        description="El componente se quitará del borrador y dejará de publicarse cuando confirmes la próxima publicación. El historial conservará la operación."
        confirmLabel="Ocultar componente"
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget)
            deleteMutation.mutate({
              pageSlug,
              componentId: deleteTarget.componentId,
            });
        }}
      />
      <ConfirmActionDialog
        open={restoreTarget !== null}
        onOpenChange={open => {
          if (!open) setRestoreTarget(null);
        }}
        title="Restaurar versión"
        description="La versión seleccionada reemplazará el contenido actual del borrador. Luego deberás guardar/publicar según corresponda."
        confirmLabel="Restaurar versión"
        isPending={restoreMutation.isPending}
        onConfirm={() => {
          if (restoreTarget && selected)
            restoreMutation.mutate({
              pageSlug,
              componentId: selected.componentId,
              versionId: restoreTarget.id,
            });
        }}
      />
    </div>
  );
}
