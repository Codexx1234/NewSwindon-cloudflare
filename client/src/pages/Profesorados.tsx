import { BookMarked, PenTool, Presentation } from "lucide-react";
import { ProgramLanding } from "./ProgramLanding";

export default function Profesorados() {
  return (
    <ProgramLanding
      data={{
        canonical: "/profesorados-traductorado",
        title: "Ingreso a profesorados y traductorado",
        metaTitle: "Preparación para profesorados y traductorado",
        metaDescription:
          "Preparación y refuerzo de inglés para ingreso a profesorados, traductorado y carreras afines en NewSwindon Carapachay.",
        eyebrow: "Formación académica",
        heroTitle: "Preparación para profesorados, traductorado y carreras afines.",
        heroText:
          "Reforzamos comprensión, escritura, oralidad y base gramatical para llegar con más herramientas al ingreso o cursada.",
        courseInterest: "Profesorado y traductorado",
        idealFor: [
          "Estudiantes que quieren ingresar a profesorado o traductorado.",
          "Personas que necesitan reforzar base antes de una carrera.",
          "Quienes buscan mejorar escritura, lectura y expresión oral académica.",
        ],
        outcomes: [
          {
            icon: BookMarked,
            title: "Comprensión",
            text: "Lectura y análisis de textos para ganar precisión y vocabulario.",
          },
          {
            icon: PenTool,
            title: "Escritura",
            text: "Organización de ideas, corrección y producción escrita más clara.",
          },
          {
            icon: Presentation,
            title: "Oralidad",
            text: "Práctica para explicar, responder y sostener ideas en inglés.",
          },
        ],
        method: [
          {
            title: "Diagnóstico de base",
            text: "Identificamos qué reforzar antes de avanzar con contenidos más exigentes.",
          },
          {
            title: "Trabajo académico",
            text: "La práctica apunta a comprensión, precisión y producción.",
          },
          {
            title: "Objetivos por carrera",
            text: "Ajustamos el foco según profesorado, traductorado u otra meta.",
          },
          {
            title: "Seguimiento claro",
            text: "La devolución ayuda a priorizar estudio y práctica.",
          },
        ],
        contactTitle: "Contanos qué carrera u objetivo tenés.",
        contactText:
          "Con esa información podemos decirte qué tipo de refuerzo conviene.",
      }}
    />
  );
}
