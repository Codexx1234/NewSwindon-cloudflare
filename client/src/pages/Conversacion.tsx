import { Ear, MessagesSquare, Mic2 } from "lucide-react";
import { ProgramLanding } from "./ProgramLanding";

export default function Conversacion() {
  return (
    <ProgramLanding
      data={{
        canonical: "/conversacion",
        title: "Taller de conversación en inglés",
        metaTitle: "Conversación en inglés en Carapachay",
        metaDescription:
          "Talleres de conversación en inglés para ganar fluidez, vocabulario y confianza al hablar en NewSwindon Carapachay.",
        eyebrow: "Fluidez real",
        heroTitle: "Conversación en inglés para hablar con más soltura.",
        heroText:
          "Practicamos situaciones reales para que el idioma empiece a salir con más naturalidad, sin quedarse pensando cada palabra.",
        courseInterest: "Conversación en inglés",
        idealFor: [
          "Personas que entienden más de lo que se animan a hablar.",
          "Estudiantes que quieren mantener o mejorar fluidez.",
          "Quienes necesitan vocabulario para viajes, estudio o trabajo.",
        ],
        outcomes: [
          {
            icon: Mic2,
            title: "Más soltura",
            text: "Práctica oral frecuente para responder con menos pausa y más seguridad.",
          },
          {
            icon: Ear,
            title: "Mejor escucha",
            text: "Entrenamiento para entender acentos, ritmo y respuestas reales.",
          },
          {
            icon: MessagesSquare,
            title: "Vocabulario útil",
            text: "Frases, expresiones y recursos para conversaciones concretas.",
          },
        ],
        method: [
          {
            title: "Temas con contexto",
            text: "No hablamos por hablar: cada encuentro tiene objetivo comunicativo.",
          },
          {
            title: "Corrección en uso",
            text: "Marcamos errores sin cortar la confianza ni el ritmo.",
          },
          {
            title: "Grupos chicos",
            text: "Más tiempo real para participar y escuchar a otros.",
          },
          {
            title: "Práctica sostenible",
            text: "El avance aparece cuando hablar deja de ser excepcional.",
          },
        ],
        contactTitle: "Contanos para qué querés practicar conversación.",
        contactText:
          "Viaje, trabajo, estudio o confianza general: ese dato ayuda a orientar el grupo.",
      }}
    />
  );
}
