import { Loader2, Upload, X } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { toast } from "sonner";
import { fetchWithClientTimeout } from "@/lib/apiFetch";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  onUploadSuccess: (url: string) => void;
  currentUrl?: string;
}

type UploadResponse = {
  url?: string;
  error?: string;
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_UPLOAD_TIMEOUT_MS = 30_000;

export function ImageUpload({ onUploadSuccess, currentUrl }: ImageUploadProps) {
  const inputId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(currentUrl || null);

  useEffect(() => {
    setPreview(currentUrl || null);
  }, [currentUrl]);

  const handleUpload = useCallback(
    async (file: File) => {
      const allowedTypes = new Set([
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
      ]);
      if (!allowedTypes.has(file.type)) {
        toast.error("Por favor, seleccioná una imagen JPG, PNG, WEBP o GIF.");
        return;
      }

      if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
        toast.error("La imagen debe pesar menos de 5 MB.");
        return;
      }

      setIsUploading(true);

      try {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") {
              resolve(reader.result);
            } else {
              reject(new Error("El archivo no pudo convertirse a imagen"));
            }
          };
          reader.onerror = () => reject(new Error("Error al leer el archivo"));
          reader.readAsDataURL(file);
        });

        const response = await fetchWithClientTimeout(
          "/api/upload",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image: base64 }),
          },
          IMAGE_UPLOAD_TIMEOUT_MS
        );

        const responseBody = (await response
          .json()
          .catch(() => ({}))) as UploadResponse;
        if (!response.ok || !responseBody.url) {
          throw new Error(responseBody.error || "Error al subir la imagen");
        }

        setPreview(responseBody.url);
        onUploadSuccess(responseBody.url);
        toast.success("Imagen subida correctamente");
      } catch (error: unknown) {
        toast.error(
          error instanceof Error ? error.message : "No se pudo subir la imagen."
        );
      } finally {
        setIsUploading(false);
      }
    },
    [onUploadSuccess]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      setIsDragging(false);
      const file = event.dataTransfer.files[0];
      if (file) void handleUpload(file);
    },
    [handleUpload]
  );

  const onFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) void handleUpload(file);
    event.target.value = "";
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={cn(
          "relative flex cursor-pointer flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed p-8 transition-all duration-200",
          isDragging
            ? "scale-[1.02] border-primary bg-primary/5"
            : "border-muted-foreground/20 hover:border-primary/50 hover:bg-muted/50",
          preview && "p-2"
        )}
        onClick={() => {
          if (!isUploading) document.getElementById(inputId)?.click();
        }}
      >
        <input
          id={inputId}
          type="file"
          className="hidden"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={onFileSelect}
          disabled={isUploading}
        />

        {isUploading ? (
          <div className="flex flex-col items-center gap-2 py-8">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="text-sm font-medium text-muted-foreground">
              Subiendo imagen...
            </p>
          </div>
        ) : preview ? (
          <div className="group relative aspect-video w-full overflow-hidden rounded-lg">
            <img
              src={preview}
              alt="Vista previa de la imagen seleccionada"
              className="h-full w-full object-cover"
              onError={() => {
                setPreview(null);
                toast.error("Error al cargar la vista previa de la imagen");
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
              <p className="text-sm font-medium text-white">
                Hacé clic para cambiar la imagen
              </p>
            </div>
            <button
              type="button"
              aria-label="Quitar imagen"
              onClick={event => {
                event.stopPropagation();
                setPreview(null);
                onUploadSuccess("");
              }}
              className="absolute right-2 top-2 rounded-full bg-red-500 p-1 text-white transition-colors hover:bg-red-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-4">
            <div className="rounded-full bg-primary/10 p-3">
              <Upload className="h-6 w-6 text-primary" />
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold">
                Hacé clic o arrastrá una imagen
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                PNG, JPG, WEBP o GIF (máx. 5 MB)
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
