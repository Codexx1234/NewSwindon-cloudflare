import { Baby, Gamepad2, HeartHandshake } from "lucide-react";
import { ProgramLanding } from "./ProgramLanding";

export default function InglesNinos() {
  return (
    <ProgramLanding
      data={{
        canonical: "/ingles-para-ninos",
        title: "Inglés para niños",
        metaTitle: "Inglés para niños en Carapachay",
        metaDescription:
          "Clases de inglés para niños en Carapachay desde los 3 años, con grupos reducidos, propuesta lúdica y acompañamiento cercano.",
        eyebrow: "Desde los 3 años",
        heroTitle: "Inglés para niños con una primera experiencia cuidada.",
        heroText:
          "El objetivo es que el idioma aparezca de forma natural: juego, rutina, participación y confianza para empezar bien.",
        courseInterest: "Inglés para niños",
        idealFor: [
          "Familias que buscan un primer contacto amable con el idioma.",
          "Niños que necesitan grupos reducidos y seguimiento cercano.",
          "Etapas iniciales donde importa sostener entusiasmo y hábito.",
        ],
        outcomes: [
          {
            icon: Baby,
            title: "Primeros pasos",
            text: "Vocabulario, escucha y participación con actividades pensadas para cada edad.",
          },
          {
            icon: Gamepad2,
            title: "Aprendizaje lúdico",
            text: "Juegos, canciones y dinámicas que ayudan a incorporar el idioma sin presión.",
          },
          {
            icon: HeartHandshake,
            title: "Confianza",
            text: "Acompañamiento para que preguntar, repetir y probar también sea parte de aprender.",
          },
        ],
        method: [
          {
            title: "Grupos por etapa",
            text: "Buscamos que edad, ritmo y propuesta estén alineados.",
          },
          {
            title: "Rutina clara",
            text: "La continuidad ayuda a que el idioma se vuelva familiar.",
          },
          {
            title: "Participación real",
            text: "Cada clase deja espacio para escuchar, hablar y animarse.",
          },
          {
            title: "Puente con familias",
            text: "La orientación es clara para saber cómo acompañar desde casa.",
          },
        ],
        contactTitle: "Contanos la edad y experiencia previa.",
        contactText:
          "Con esos datos podemos sugerirte el grupo o recorrido que mejor encaje.",
      }}
    />
  );
}
