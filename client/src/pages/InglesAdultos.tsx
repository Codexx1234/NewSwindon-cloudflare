import { BookOpenCheck, MessageCircle, Target } from "lucide-react";
import { ProgramLanding } from "./ProgramLanding";

export default function InglesAdultos() {
  return (
    <ProgramLanding
      data={{
        canonical: "/ingles-adolescentes-adultos",
        title: "Inglés para adolescentes y adultos",
        metaTitle: "Inglés para adolescentes y adultos en Carapachay",
        metaDescription:
          "Cursos de inglés para adolescentes y adultos en Carapachay, con niveles, grupos reducidos y foco en comunicación real.",
        eyebrow: "Todos los niveles",
        heroTitle: "Inglés para adolescentes y adultos con objetivos claros.",
        heroText:
          "Trabajamos base, continuidad y comunicación para que avanzar no dependa solo de hacer ejercicios sueltos.",
        courseInterest: "Inglés para adolescentes y adultos",
        idealFor: [
          "Estudiantes que quieren retomar inglés después de una pausa.",
          "Adolescentes que necesitan ordenar base y ganar seguridad.",
          "Adultos que buscan comunicarse mejor en viajes, estudio o trabajo.",
        ],
        outcomes: [
          {
            icon: MessageCircle,
            title: "Comunicación",
            text: "Más práctica oral y escucha para usar el idioma con menos bloqueo.",
          },
          {
            icon: BookOpenCheck,
            title: "Base sólida",
            text: "Gramática y vocabulario aplicados a situaciones reales.",
          },
          {
            icon: Target,
            title: "Objetivo propio",
            text: "El recorrido se ajusta según nivel, disponibilidad y meta.",
          },
        ],
        method: [
          {
            title: "Orientación inicial",
            text: "Ubicamos nivel y necesidad antes de recomendar grupo.",
          },
          {
            title: "Trabajo equilibrado",
            text: "Speaking, listening, reading y writing aparecen de forma integrada.",
          },
          {
            title: "Devolución docente",
            text: "Sabés qué conviene reforzar para seguir avanzando.",
          },
          {
            title: "Continuidad",
            text: "La propuesta busca sostener ritmo sin perder claridad.",
          },
        ],
        contactTitle: "Decinos tu nivel aproximado y objetivo.",
        contactText:
          "Si no sabés tu nivel, no pasa nada: podemos orientarte desde cero.",
      }}
    />
  );
}
