import { useEffect, useRef, useState } from "react";
import {
  Bot,
  CheckCircle,
  ChevronLeft,
  MessageCircle,
  Send,
  User,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import "@/styles/chatbot.css";

interface Message {
  id: string;
  content: string;
  role: "user" | "assistant";
  timestamp: Date;
}

const INITIAL_MESSAGE: Message = {
  id: "welcome",
  content:
    "¡Hola! Te ayudo con cursos, Cambridge, empresas y contacto. Si querés avanzar, también podés dejar tus datos acá.",
  role: "assistant",
  timestamp: new Date(),
};

const LEAD_INTENT_PATTERN =
  /(precio|arancel|inscrib|anotar|contact|whatsapp|llamar|empresa|curso|cambridge|horario|clase|consulta|info|informaci[oó]n|vacante)/i;

const SUGGESTED_PROMPTS = [
  "Quiero dejar mis datos",
  "Busco inglés para empresa",
  "Necesito preparar Cambridge",
];

const REAL_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

export function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [leadOpen, setLeadOpen] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadSuggestionVisible, setLeadSuggestionVisible] = useState(false);
  const messagesViewportRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  const chatMutation = trpc.chatbot.ask.useMutation();
  const leadMutation = trpc.contacts.submit.useMutation({
    onSuccess: result => {
      const assistantMessage: Message = {
        id: (Date.now() + 2).toString(),
        content:
          result.message ||
          "Gracias, recibimos tus datos. Te vamos a contactar a la brevedad.",
        role: "assistant",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);
      setLeadName("");
      setLeadEmail("");
      setLeadPhone("");
      setLeadOpen(false);
      setLeadSuggestionVisible(false);
    },
  });

  useEffect(() => {
    if (!isOpen || leadOpen) return;

    const viewport = messagesViewportRef.current;
    if (!viewport) return;

    const frame = window.requestAnimationFrame(() => {
      viewport.scrollTo({
        top: viewport.scrollHeight,
        behavior: messages.length > 1 ? "smooth" : "auto",
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [isOpen, leadOpen, messages, isTyping]);

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      if (!leadOpen) inputRef.current?.focus();
      return;
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      launcherRef.current?.focus();
    }
  }, [isOpen, leadOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (leadOpen) setLeadOpen(false);
        else setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, leadOpen]);

  const handleSend = async (messageText?: string) => {
    const text = messageText?.trim() || input.trim();
    if (!text || isTyping) return;

    if (text.toLowerCase().includes("dejar mis datos")) {
      setLeadOpen(true);
      setInput("");
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      content: text,
      role: "user",
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);

    try {
      const response = await chatMutation.mutateAsync({ message: text });
      const responseText =
        typeof response.response === "string" ? response.response.trim() : "";
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: responseText || "Lo siento, no pude procesar tu consulta.",
        role: "assistant",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);
      if (LEAD_INTENT_PATTERN.test(text)) {
        setLeadSuggestionVisible(true);
      }
    } catch {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content:
          "Disculpá, hubo un error al procesar tu consulta. Intentá de nuevo o escribinos por WhatsApp.",
        role: "assistant",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
      if (LEAD_INTENT_PATTERN.test(text)) {
        setLeadSuggestionVisible(true);
      }
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  const handleLeadSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!leadName.trim() || !REAL_EMAIL_PATTERN.test(leadEmail.trim())) return;

    leadMutation.mutate({
      fullName: leadName.trim(),
      email: leadEmail.trim(),
      phone: leadPhone.trim() || undefined,
      contactType: "individual",
      message: messages
        .filter(message => message.role === "user")
        .slice(-3)
        .map(message => message.content)
        .join("\n")
        .slice(0, 1_000),
      source: "chatbot",
    });
  };

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        onClick={() => setIsOpen(open => !open)}
        className={cn(
          "fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 right-auto z-[100] flex h-14 w-14 items-center justify-center rounded-full border border-white/15 text-white shadow-[0_18px_40px_rgba(11,26,40,0.28)] transition-all duration-300 md:bottom-6 md:left-auto md:right-6",
          "bg-[linear-gradient(135deg,var(--primary),#21476d)] hover:scale-110 hover:shadow-[0_24px_44px_rgba(11,26,40,0.34)]",
          isOpen && "rotate-90 max-sm:hidden"
        )}
        aria-label={isOpen ? "Cerrar chat" : "Abrir chat"}
        aria-expanded={isOpen}
        aria-controls="chatbot-panel"
        data-testid="chatbot-launcher"
      >
        {isOpen ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>

      <div
        id="chatbot-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="chatbot-title"
        aria-describedby="chatbot-description"
        aria-busy={isTyping}
        aria-hidden={!isOpen}
        className={cn(
          "chatbot-container",
          isOpen ? "open" : "closed",
          leadOpen && "chatbot-contact-mode"
        )}
        style={{ zIndex: 90 }}
      >
        <div className="gradient-primary relative shrink-0 border-b border-white/10 px-4 py-3 text-white">
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="absolute right-3 top-3 inline-flex min-h-10 min-w-10 items-center justify-center rounded-full border border-white/12 bg-white/10 p-2 text-white/82 leading-none transition-colors hover:bg-white/16 hover:text-white"
            aria-label="Cerrar chat"
            data-testid="chatbot-header-close"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-3 pr-11">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl border border-white/12 bg-white/12 shadow-inner shadow-black/10">
              <Bot className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 id="chatbot-title" className="text-base font-semibold tracking-tight">
                  Asistente NewSwindon
                </h3>
                <span className="dark-glass-chip px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em]">
                  En línea
                </span>
              </div>
              <p
                id="chatbot-description"
                className="mb-0 mt-0.5 hidden text-xs leading-4 text-white/82 sm:block"
              >
                Edades, Cambridge, empresas y contacto directo.
              </p>
            </div>
          </div>
        </div>

        {leadOpen ? (
          <div className="chatbot-contact-panel min-h-0 flex-1 overflow-y-auto bg-[#fbf7ef] p-4">
            <form onSubmit={handleLeadSubmit} className="mx-auto flex min-h-full max-w-sm flex-col justify-center py-2">
              <button
                type="button"
                onClick={() => setLeadOpen(false)}
                className="mb-4 inline-flex w-fit items-center gap-1 rounded-full border border-[rgba(23,50,77,0.12)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] shadow-sm"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Volver al chat
              </button>

              <div className="mb-4">
                <p className="mb-1 text-lg font-semibold leading-6 text-[var(--foreground)]">
                  Te contactamos
                </p>
                <p className="mb-0 text-sm leading-5 text-[var(--muted-foreground)]">
                  Dejanos tus datos y seguimos la consulta por contacto directo.
                </p>
              </div>

              <div className="space-y-2.5">
                <Input
                  value={leadName}
                  onChange={event => setLeadName(event.target.value)}
                  placeholder="Nombre y apellido"
                  autoComplete="name"
                  maxLength={100}
                  className="h-11 rounded-xl"
                  required
                />
                <Input
                  value={leadEmail}
                  onChange={event => setLeadEmail(event.target.value)}
                  placeholder="Email"
                  type="email"
                  pattern="[^\s@]+@[^\s@]+\.[A-Za-z]{2,}"
                  autoComplete="email"
                  maxLength={254}
                  className="h-11 rounded-xl"
                  required
                />
                <p className="text-xs text-slate-500">Usá un email real, por ejemplo nombre@gmail.com o nombre@outlook.com.</p>
                <Input
                  value={leadPhone}
                  onChange={event => setLeadPhone(event.target.value)}
                  placeholder="Teléfono opcional"
                  type="tel"
                  autoComplete="tel"
                  maxLength={20}
                  className="h-11 rounded-xl"
                />
                <Button
                  type="submit"
                  disabled={leadMutation.isPending || !leadName.trim() || !REAL_EMAIL_PATTERN.test(leadEmail.trim())}
                  className="h-11 w-full rounded-xl"
                >
                  {leadMutation.isPending ? (
                    "Enviando..."
                  ) : (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Enviar datos
                    </>
                  )}
                </Button>
              </div>

              {leadMutation.isError && (
                <p className="mb-0 mt-2 text-xs leading-4 text-destructive" role="alert">
                  No pudimos enviar tus datos. Intentá de nuevo o escribinos por WhatsApp.
                </p>
              )}
            </form>
          </div>
        ) : (
          <>
            <div
              ref={messagesViewportRef}
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              className="chatbot-messages min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#fbf7ef] px-4 py-4"
            >
              <div className="space-y-4 pb-1">
                {messages.map(message => (
                  <div
                    key={message.id}
                    className={cn(
                      "flex gap-2",
                      message.role === "user" ? "justify-end" : "justify-start"
                    )}
                  >
                    {message.role === "assistant" && (
                      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-[rgba(23,50,77,0.08)] bg-white shadow-sm">
                        <Bot className="h-4 w-4 text-primary" />
                      </div>
                    )}

                    <div
                      className={cn(
                        "rounded-[20px] px-4 py-3 shadow-sm",
                        message.role === "user"
                          ? "max-w-[82%] rounded-br-md bg-[linear-gradient(135deg,var(--primary),#21476d)] text-sm leading-6 text-white shadow-[0_14px_30px_-22px_rgba(15,41,66,0.9)]"
                          : "max-w-[88%] rounded-bl-md border border-[rgba(23,50,77,0.08)] bg-white text-[15px] font-medium leading-6 text-[var(--foreground)] sm:text-base"
                      )}
                    >
                      <p className="m-0 whitespace-pre-wrap">{message.content}</p>
                    </div>

                    {message.role === "user" && (
                      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[var(--primary)] shadow-sm">
                        <User className="h-4 w-4 text-primary-foreground" />
                      </div>
                    )}
                  </div>
                ))}

                {isTyping && (
                  <div
                    className="flex justify-start gap-2"
                    role="status"
                    aria-label="El asistente está escribiendo"
                  >
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-[rgba(23,50,77,0.08)] bg-white shadow-sm">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                    <div className="rounded-2xl rounded-bl-md border border-[rgba(23,50,77,0.08)] bg-white px-4 py-3 shadow-sm">
                      <div className="flex gap-1">
                        {[0, 150, 300].map(delay => (
                          <span
                            key={delay}
                            className="h-2 w-2 animate-bounce rounded-full bg-primary/60"
                            style={{ animationDelay: `${delay}ms` }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                {leadSuggestionVisible && !isTyping && (
                  <div className="ml-10 rounded-2xl border border-[rgba(14,91,120,0.14)] bg-white px-4 py-3 shadow-sm">
                    <p className="m-0 text-sm font-semibold leading-5 text-[var(--foreground)]">
                      ¿Querés que te contacten?
                    </p>
                    <p className="mb-3 mt-1 text-xs leading-5 text-[var(--muted-foreground)]">
                      Dejá nombre, email y teléfono y seguimos la consulta directo.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setLeadOpen(true)}
                      className="h-9 rounded-full"
                    >
                      Dejar consulta
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <div className="chatbot-composer shrink-0 border-t border-[rgba(23,50,77,0.08)] bg-white p-3">
              {messages.length <= 1 && (
                <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
                  {SUGGESTED_PROMPTS.map(prompt => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isTyping}
                      onClick={() => void handleSend(prompt)}
                      className="shrink-0 rounded-full border border-[rgba(23,50,77,0.1)] bg-[#fbf7ef] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] transition-colors hover:border-[rgba(14,91,120,0.28)] hover:bg-white disabled:opacity-60"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
              <div className="mb-2 flex items-center justify-between gap-2 text-[11px] leading-4 text-[var(--muted-foreground)]">
                <span>
                  Sugerencia: contá edad, nivel u objetivo para orientarte mejor.
                </span>
                <button
                  type="button"
                  disabled={isTyping}
                  onClick={() => setLeadOpen(true)}
                  className="shrink-0 rounded-full border border-[rgba(159,84,39,0.22)] px-2 py-1 text-[10px] font-semibold text-[var(--primary)] transition-colors hover:bg-[rgba(199,118,62,0.08)] disabled:opacity-60"
                >
                  Contacto
                </button>
              </div>
              <div className="flex gap-2">
                <Input
                  ref={inputRef}
                  value={input}
                  onChange={event => setInput(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Escribí tu consulta..."
                  disabled={isTyping}
                  maxLength={500}
                  aria-label="Mensaje para el asistente"
                  className="input-focus h-11 flex-1 rounded-xl border-[rgba(23,50,77,0.12)] px-4 text-sm shadow-none"
                />
                <Button
                  type="button"
                  onClick={() => void handleSend()}
                  disabled={!input.trim() || isTyping}
                  size="icon"
                  aria-label="Enviar mensaje"
                  className="h-11 w-11 flex-shrink-0 rounded-xl border border-[rgba(15,41,66,0.08)] bg-[linear-gradient(135deg,var(--primary),#21476d)] text-white shadow-[0_16px_32px_-22px_rgba(15,41,66,0.95)] hover:bg-[linear-gradient(135deg,var(--primary),#28527a)] disabled:border-transparent disabled:bg-[var(--muted)] disabled:text-[var(--muted-foreground)] disabled:shadow-none"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
