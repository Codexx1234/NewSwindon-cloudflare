import { useState } from "react";
import { Mail, MessageCircle, Search, Loader2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { normalizeWhatsAppPhone } from "@/lib/contactLinks";

const STATUS_LABELS: Record<string, string> = {
  nuevo: "Nuevo",
  contactado: "Contactado",
  en_proceso: "En proceso",
  cerrado: "Cerrado",
  no_interesado: "No interesado",
};

export default function ContactInbox() {
  const utils = trpc.useUtils();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const query = trpc.contacts.list.useQuery({
    search: search.trim() || undefined,
    status: status === "all" ? undefined : status as "nuevo" | "contactado" | "en_proceso" | "cerrado" | "no_interesado",
    contactType: type === "all" ? undefined : type as "individual" | "empresa",
  });
  const update = trpc.contacts.update.useMutation({
    onSuccess: async () => {
      await Promise.all([utils.contacts.list.invalidate(), utils.contacts.stats.invalidate()]);
      toast.success("Estado de la consulta actualizado.");
    },
    onError: error => toast.error(error.message || "No se pudo actualizar la consulta."),
  });

  return (
    <Card className="border-[#cbd9e8] shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl text-[#102a5c]">Consultas y formularios recibidos</CardTitle>
        <CardDescription>
          Todas las consultas enviadas desde los formularios del sitio y el chatbot. Podés responder por WhatsApp o email y seguir el estado de cada contacto.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_190px_190px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" placeholder="Buscar nombre, email, teléfono o empresa…" value={search} onChange={event => setSearch(event.target.value)} />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger><SelectValue placeholder="Todos los estados" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los estados</SelectItem>
              {Object.entries(STATUS_LABELS).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger><SelectValue placeholder="Todos los tipos" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las consultas</SelectItem>
              <SelectItem value="individual">Alumnos</SelectItem>
              <SelectItem value="empresa">Empresas</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {query.isLoading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Cargando consultas…</div>
        ) : query.isError ? (
          <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <p>No se pudieron cargar las consultas: {query.error.message}</p>
            <Button type="button" size="sm" variant="outline" onClick={() => void query.refetch()}>Reintentar</Button>
          </div>
        ) : (query.data ?? []).length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <UserRound className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 font-semibold text-[#102a5c]">Todavía no hay consultas para mostrar.</p>
            <p className="mt-1 text-sm text-slate-500">Cuando alguien envíe un formulario, va a aparecer acá automáticamente.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {(query.data ?? []).map(contact => {
              const phone = contact.phone?.trim() ?? "";
              const whatsapp = phone ? \`https://wa.me/\${normalizeWhatsAppPhone(phone)}?text=\${encodeURIComponent("¡Hola " + contact.fullName + "! Te contactamos desde NewSwindon por tu consulta.")}\` : null;
              return (
                <article key={contact.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-[#102a5c]">{contact.fullName}</h3>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{contact.contactType === "empresa" ? "Empresa" : "Individual"}</span>
                        {contact.source === "chatbot" && <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">Chatbot</span>}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{new Date(contact.createdAt).toLocaleString("es-AR")}</p>
                    </div>
                    <div className="w-full sm:w-48">
                      <Label className="sr-only" htmlFor={\`contact-status-\${contact.id}\`}>Estado de la consulta</Label>
                      <Select
                        value={contact.status}
                        onValueChange={value => update.mutate({ id: contact.id, status: value as "nuevo" | "contactado" | "en_proceso" | "cerrado" | "no_interesado" })}
                        disabled={update.isPending}
                      >
                        <SelectTrigger id={\`contact-status-\${contact.id}\`}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {Object.entries(STATUS_LABELS).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                    <a className="flex min-w-0 items-center gap-2 break-all hover:text-[#246bce]" href={\`mailto:\${contact.email}\`}><Mail className="h-4 w-4 shrink-0" />{contact.email}</a>
                    {phone && <a className="flex items-center gap-2 hover:text-[#128C4A]" href={whatsapp ?? undefined} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4 shrink-0 text-[#25D366]" />{phone} · WhatsApp</a>}
                  </div>
                  {(contact.companyName || contact.courseInterest || contact.age || contact.currentLevel || contact.employeeCount) && (
                    <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                      {contact.companyName && <span className="rounded-lg bg-slate-50 px-2 py-1">Empresa: {contact.companyName}</span>}
                      {contact.courseInterest && <span className="rounded-lg bg-slate-50 px-2 py-1">Interés: {contact.courseInterest}</span>}
                      {contact.age && <span className="rounded-lg bg-slate-50 px-2 py-1">Edad: {contact.age}</span>}
                      {contact.currentLevel && <span className="rounded-lg bg-slate-50 px-2 py-1">Nivel: {contact.currentLevel}</span>}
                      {contact.employeeCount && <span className="rounded-lg bg-slate-50 px-2 py-1">Participantes: {contact.employeeCount}</span>}
                    </div>
                  )}
                  {contact.message && <p className="whitespace-pre-wrap rounded-lg bg-[#f6f8fb] p-3 text-sm leading-6 text-slate-700">{contact.message}</p>}
                  {contact.notes && <p className="text-xs text-slate-500">Nota interna: {contact.notes}</p>}
                  <div className="flex flex-wrap gap-2">
                    {whatsapp && <Button type="button" size="sm" asChild className="bg-[#25D366] text-white hover:bg-[#128C4A]"><a href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle className="mr-2 h-4 w-4" />Responder por WhatsApp</a></Button>}
                    <Button type="button" size="sm" variant="outline" asChild><a href={\`mailto:\${contact.email}?subject=\${encodeURIComponent("Consulta NewSwindon")}\`}><Mail className="mr-2 h-4 w-4" />Responder por email</a></Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
