import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle, Loader2, Send } from "lucide-react";
import { useState } from "react";
import { useForm, type SubmitErrorHandler } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { useTracking } from "@/hooks/useTracking";
import { buildWhatsAppUrl } from "@/lib/contactLinks";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

const contactSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(100, "El nombre no puede exceder 100 caracteres"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Ingresá un email válido")
    .max(254, "El email es demasiado largo"),
  phone: z
    .string()
    .trim()
    .max(20, "El teléfono no puede exceder 20 caracteres")
    .optional(),
  age: z.string().trim().max(50).optional(),
  currentLevel: z.string().trim().max(100).optional(),
  courseInterest: z.string().trim().max(255).optional(),
  message: z
    .string()
    .trim()
    .max(1000, "El mensaje no puede exceder 1000 caracteres")
    .optional(),
  companyName: z.string().trim().max(255).optional(),
  employeeCount: z.string().trim().max(50).optional(),
  privacyConsent: z
    .boolean()
    .refine(Boolean, "Aceptá la política de privacidad para continuar"),
  honeypot: z.string().max(0).optional(),
});

type ContactFormData = z.infer<typeof contactSchema>;

interface ContactFormProps {
  contactType?: "individual" | "empresa";
  defaultCourseInterest?: string;
}

export function ContactForm({
  contactType = "individual",
  defaultCourseInterest,
}: ContactFormProps) {
  const { data: phone } = trpc.settings.get.useQuery({ key: "site_phone" });
  const displayPhone = phone || "15 3070-7350";
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submissionMessage, setSubmissionMessage] = useState("");
  const [submissionError, setSubmissionError] = useState("");
  const { ref, isVisible } = useScrollAnimation<HTMLFormElement>();
  const tracking = useTracking();

  const submitMutation = trpc.contacts.submit.useMutation({
    onSuccess: result => {
      setSubmissionError("");
      setIsSubmitted(true);
      setSubmissionMessage(result.message);
      toast.success("¡Consulta recibida!", {
        description:
          "Tu consulta quedó guardada. Te responderemos a la brevedad.",
      });
    },
    onError: () => {
      const message =
        "No pudimos enviar tu consulta. Revisá los datos e intentá de nuevo.";
      setSubmissionError(message);
      toast.error("Error al enviar", { description: message });
    },
  });

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    mode: "onBlur",
    defaultValues: {
      courseInterest: defaultCourseInterest,
      privacyConsent: false,
    },
  });

  const onSubmit = (data: ContactFormData) => {
    setSubmissionError("");

    if (contactType === "empresa" && !data.companyName?.trim()) {
      setError(
        "companyName",
        { type: "manual", message: "Ingresá el nombre de tu empresa" },
        { shouldFocus: true }
      );
      return;
    }
    clearErrors("companyName");

    const { privacyConsent: _privacyConsent, ...contactData } = data;

    submitMutation.mutate({
      ...contactData,
      contactType,
      ...tracking,
    });
  };

  const onInvalid: SubmitErrorHandler<ContactFormData> = formErrors => {
    const firstField = Object.keys(formErrors)[0];
    if (firstField) document.getElementById(firstField)?.focus();
  };

  const whatsappUrl = buildWhatsAppUrl(
    displayPhone,
    contactType === "empresa" ? "/empresas" : "/"
  );

  if (isSubmitted) {
    return (
      <div className="min-w-0 w-full text-center py-12 px-6 bg-card rounded-2xl border shadow-lg">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>
        <h3 className="text-2xl font-bold mb-2">¡Gracias por contactarnos!</h3>
        <p
          className="text-muted-foreground mb-6"
          role="status"
          aria-live="polite"
        >
          {submissionMessage ||
            "Recibimos tu mensaje correctamente. Nos pondremos en contacto a la brevedad."}
        </p>
        <p className="text-sm text-muted-foreground mb-6">
          Si necesitás una respuesta más rápida, también podés escribirnos por
          WhatsApp.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            asChild
            className="bg-[#25D366] hover:bg-[#128C7E] text-white"
          >
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              Contactar por WhatsApp
            </a>
          </Button>
          <Button
            onClick={() => {
              setIsSubmitted(false);
              setSubmissionMessage("");
              submitMutation.reset();
            }}
            variant="outline"
          >
            Enviar otro mensaje
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      ref={ref}
      onSubmit={handleSubmit(onSubmit, onInvalid)}
      noValidate
      aria-labelledby="contact-form-title"
      aria-describedby={submissionError ? "contact-form-error" : undefined}
      aria-busy={submitMutation.isPending}
      className={cn(
        "min-w-0 w-full bg-card rounded-2xl border shadow-lg p-6 md:p-8 space-y-6 fade-in-up",
        isVisible && "visible"
      )}
    >
      <div className="text-center mb-6">
        <h3 id="contact-form-title" className="text-2xl font-bold mb-2">
          {contactType === "empresa"
            ? "Solicitar información para empresas"
            : "Quiero estudiar inglés"}
        </h3>
        <p className="text-muted-foreground">
          Completá el formulario y te contactaremos a la brevedad
        </p>
      </div>

      <div className="hidden" aria-hidden="true">
        <Input
          id="honeypot"
          tabIndex={-1}
          autoComplete="off"
          {...register("honeypot")}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="fullName">Nombre y apellido *</Label>
          <Input
            id="fullName"
            placeholder="Tu nombre"
            aria-invalid={errors.fullName ? "true" : "false"}
            aria-required="true"
            aria-describedby={errors.fullName ? "fullName-error" : undefined}
            autoComplete="name"
            maxLength={100}
            {...register("fullName")}
            className={cn(
              "input-focus",
              errors.fullName && "border-destructive"
            )}
          />
          {errors.fullName && (
            <p
              id="fullName-error"
              className="text-sm text-destructive"
              role="alert"
            >
              {errors.fullName.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email *</Label>
          <Input
            id="email"
            type="email"
            placeholder="tu@email.com"
            aria-invalid={errors.email ? "true" : "false"}
            aria-required="true"
            aria-describedby={errors.email ? "email-error" : undefined}
            autoComplete="email"
            maxLength={254}
            {...register("email")}
            className={cn("input-focus", errors.email && "border-destructive")}
          />
          {errors.email && (
            <p
              id="email-error"
              className="text-sm text-destructive"
              role="alert"
            >
              {errors.email.message}
            </p>
          )}
        </div>

        {contactType === "individual" && (
          <div className="space-y-2">
            <Label htmlFor="phone">Teléfono</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="Tu teléfono"
              autoComplete="tel"
              maxLength={20}
              {...register("phone")}
              className="input-focus"
            />
          </div>
        )}

        {contactType === "empresa" && (
          <div className="space-y-2">
            <Label htmlFor="companyName">Empresa *</Label>
            <Input
              id="companyName"
              placeholder="Tu empresa"
              aria-invalid={errors.companyName ? "true" : "false"}
              aria-required="true"
              aria-describedby={
                errors.companyName ? "companyName-error" : undefined
              }
              autoComplete="organization"
              maxLength={255}
              {...register("companyName")}
              className={cn(
                "input-focus",
                errors.companyName && "border-destructive"
              )}
            />
            {errors.companyName && (
              <p
                id="companyName-error"
                className="text-sm text-destructive"
                role="alert"
              >
                {errors.companyName.message}
              </p>
            )}
          </div>
        )}

        {contactType === "empresa" && (
          <div className="space-y-2">
            <Label htmlFor="employeeCount">Cantidad de participantes</Label>
            <Select
              onValueChange={value =>
                setValue("employeeCount", value, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            >
              <SelectTrigger
                id="employeeCount"
                aria-label="Cantidad de participantes"
                className="input-focus"
              >
                <SelectValue placeholder="Seleccioná una opción" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1-5">1 a 5 empleados</SelectItem>
                <SelectItem value="6-20">6 a 20 empleados</SelectItem>
                <SelectItem value="21-50">21 a 50 empleados</SelectItem>
                <SelectItem value="+50">Más de 50 empleados</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {contactType === "individual" && (
          <div className="space-y-2">
            <Label htmlFor="age">Edad del estudiante</Label>
            <Select
              onValueChange={value =>
                setValue("age", value, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            >
              <SelectTrigger
                id="age"
                aria-label="Edad del estudiante"
                className="input-focus"
              >
                <SelectValue placeholder="Seleccioná una opción" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3-5">3 a 5 años</SelectItem>
                <SelectItem value="6-10">6 a 10 años</SelectItem>
                <SelectItem value="11-15">11 a 15 años</SelectItem>
                <SelectItem value="16-18">16 a 18 años</SelectItem>
                <SelectItem value="adulto">Adulto (+18)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {contactType === "individual" && (
          <div className="space-y-2">
            <Label htmlFor="currentLevel">Nivel actual de inglés</Label>
            <Select
              onValueChange={value =>
                setValue("currentLevel", value, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            >
              <SelectTrigger
                id="currentLevel"
                aria-label="Nivel actual de inglés"
                className="input-focus"
              >
                <SelectValue placeholder="Seleccioná tu nivel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ninguno">Sin conocimientos</SelectItem>
                <SelectItem value="basico">Básico</SelectItem>
                <SelectItem value="intermedio">Intermedio</SelectItem>
                <SelectItem value="avanzado">Avanzado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="courseInterest">
            {contactType === "empresa"
              ? "¿Qué necesita tu equipo?"
              : "¿Qué te interesa?"}
          </Label>
          <Select
            onValueChange={value =>
              setValue("courseInterest", value, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          >
            <SelectTrigger
              id="courseInterest"
              aria-label="Interés principal"
              className="input-focus"
            >
              <SelectValue placeholder="Seleccioná una opción" />
            </SelectTrigger>
            <SelectContent>
              {contactType === "individual" ? (
                <>
                  <SelectItem value="general">Inglés general</SelectItem>
                  <SelectItem value="ninos">Inglés para niños</SelectItem>
                  <SelectItem value="cambridge">
                    Preparación Cambridge
                  </SelectItem>
                  <SelectItem value="conversacion">
                    Taller de conversación
                  </SelectItem>
                  <SelectItem value="profesorado">
                    Ingreso a profesorado
                  </SelectItem>
                </>
              ) : (
                <>
                  <SelectItem value="diagnostico">
                    Diagnóstico de nivel y necesidades
                  </SelectItem>
                  <SelectItem value="reuniones">
                    Inglés para reuniones
                  </SelectItem>
                  <SelectItem value="atencion_cliente">
                    Atención al cliente
                  </SelectItem>
                  <SelectItem value="presentaciones">
                    Presentaciones y liderazgo
                  </SelectItem>
                  <SelectItem value="programa_medida">
                    Programa a medida
                  </SelectItem>
                </>
              )}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="message">Mensaje (opcional)</Label>
        <Textarea
          id="message"
          placeholder="Contanos más sobre lo que buscás..."
          rows={4}
          maxLength={1000}
          {...register("message")}
          className="input-focus resize-none"
        />
      </div>

      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
        <label
          htmlFor="privacyConsent"
          className="flex items-start gap-3 text-sm leading-6 text-slate-700"
        >
          <input
            id="privacyConsent"
            type="checkbox"
            aria-invalid={errors.privacyConsent ? "true" : "false"}
            aria-describedby={
              errors.privacyConsent ? "privacyConsent-error" : undefined
            }
            className="mt-1 h-4 w-4 rounded border-slate-300 text-[var(--primary)] focus:ring-[var(--primary)]"
            {...register("privacyConsent")}
          />
          <span>
            Acepto que NewSwindon use mis datos para responder esta consulta,
            según la{" "}
            <a
              href="/legal#privacidad"
              className="font-semibold text-[var(--primary)] underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              política de privacidad
            </a>
            .
          </span>
        </label>
        {errors.privacyConsent && (
          <p
            id="privacyConsent-error"
            className="text-sm text-destructive"
            role="alert"
          >
            {errors.privacyConsent.message}
          </p>
        )}
      </div>

      {submissionError && (
        <div
          id="contact-form-error"
          className="flex flex-col gap-3 rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
          role="alert"
          aria-live="assertive"
        >
          <span>{submissionError}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleSubmit(onSubmit)()}
            disabled={submitMutation.isPending || !isDirty}
            className="shrink-0 border-destructive/30 text-destructive hover:bg-destructive/10"
          >
            Reintentar
          </Button>
        </div>
      )}

      <Button
        type="submit"
        size="lg"
        className="w-full btn-shine"
        disabled={submitMutation.isPending}
        aria-busy={submitMutation.isPending}
      >
        {submitMutation.isPending ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Enviando...
          </>
        ) : (
          <>
            <Send className="w-4 h-4 mr-2" />
            {contactType === "empresa"
              ? "Quiero una primera orientación"
              : "Solicitar asesoramiento"}
          </>
        )}
      </Button>

      <p
        className="text-center text-xs text-muted-foreground"
        aria-live="polite"
      >
        Usaremos tus datos únicamente para responder esta consulta, orientarte
        sobre nuestros cursos y registrar el origen de la solicitud.
      </p>
    </form>
  );
}
