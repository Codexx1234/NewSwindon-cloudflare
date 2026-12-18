import { useEffect, useState } from "react";
import { ExternalLink, Loader2, Lock, LogOut, Save, WandSparkles } from "lucide-react";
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
import { trpc } from "@/lib/trpc";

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
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 md:px-6">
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

          <div className="flex items-center gap-2">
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

      <main className="mx-auto max-w-[1600px] space-y-8 p-4 md:p-6">
        <SiteSettingsEditor />
        <VisualPageEditor />
      </main>
    </div>
  );
}
