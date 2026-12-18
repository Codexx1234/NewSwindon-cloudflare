import { Helmet } from "@/components/Helmet";

const sections = [
  {
    id: "privacidad",
    title: "Política de privacidad y datos personales",
    body: [
      "Responsable del sitio: NewSwindon English Academy, con atención en Carapachay, Buenos Aires, Argentina. Para consultas sobre tus datos podés escribir a swindoncollege2@gmail.com o comunicarte al 15 3070-7350.",
      "Cuando completás un formulario podemos recibir tu nombre, email, teléfono, edad, nivel actual, curso de interés, empresa, cantidad de empleados y el mensaje que decidas enviar. No solicitamos datos sensibles.",
      "Usamos esos datos para responder tu consulta, orientarte sobre cursos, coordinar una entrevista o contacto y atender propuestas de capacitación para empresas. No vendemos datos personales ni los usamos para publicidad de terceros.",
      "Los datos se almacenan en la base privada de la aplicación y pueden ser procesados por proveedores técnicos necesarios para operar el sitio, como Cloudflare y Neon. Esos proveedores actúan sobre la infraestructura del servicio; NewSwindon sigue siendo responsable de la finalidad del tratamiento.",
      "Conservamos la información mientras sea necesaria para responder y mantener el historial de atención, o mientras exista una obligación legal. Si pedís su eliminación y no existe un motivo legítimo o legal para conservarla, la eliminaremos o dejaremos de utilizarla.",
      "Podés pedir acceso, corrección, actualización o supresión de tus datos escribiendo a swindoncollege2@gmail.com. Para proteger tu privacidad podemos solicitar información razonable para verificar tu identidad. En Argentina, estos derechos están reconocidos por la Ley 25.326.",
    ],
  },
  {
    id: "cookies",
    title: "Cookies y almacenamiento local",
    body: [
      "El sitio usa almacenamiento local del navegador para recordar si aceptaste el aviso de cookies. Esa preferencia no contiene tu nombre ni tu email.",
      "El panel de edición usa una cookie técnica de sesión, protegida y necesaria para mantener el acceso después de validar el código. Esa cookie no se utiliza para publicidad.",
      "Si aceptás las cookies opcionales, registramos métricas simples y agregadas —por ejemplo, visitas y clics en canales de contacto— para saber qué contenidos funcionan y mejorar el sitio. No usamos perfiles publicitarios ni vendemos esa información.",
      "Podés borrar el almacenamiento del sitio o bloquear cookies desde tu navegador. Si lo hacés, algunas funciones como la sesión del editor o la memoria de tu preferencia pueden dejar de funcionar correctamente.",
    ],
  },
  {
    id: "terminos",
    title: "Términos de uso",
    body: [
      "El contenido de newswindon.com es informativo y describe la propuesta educativa de NewSwindon. Horarios, niveles, cupos, modalidades y valores pueden cambiar y se confirman directamente con la academia.",
      "Enviar un formulario, escribir por WhatsApp o solicitar información no reserva una vacante ni crea por sí solo una relación contractual. La inscripción o contratación existe únicamente cuando NewSwindon confirma las condiciones por un canal de contacto.",
      "No está permitido utilizar el sitio para enviar contenido ilícito, spam, datos de terceros sin autorización, código malicioso o intentos de acceso al panel de edición. NewSwindon puede bloquear usos abusivos y conservar los registros técnicos necesarios para investigar incidentes.",
      "Podemos actualizar esta página cuando cambie el funcionamiento del sitio, la forma de contacto o la normativa aplicable. La versión publicada en esta URL es la vigente.",
    ],
  },
];

export default function Legal() {
  return (
    <>
      <Helmet
        title="Información legal"
        description="Privacidad, cookies y términos de uso de NewSwindon."
      />
      <section className="bg-[#fff9f2] px-4 py-16 md:py-24">
        <div className="mx-auto max-w-4xl">
          <p className="section-kicker inline-flex !bg-[#f6c85f] !text-[#102a5c]">
            Información legal
          </p>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-[#102a5c] md:text-6xl">
            Cómo cuidamos tus datos cuando nos consultás.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
            Estas son las condiciones que aplican a los formularios, al contacto con NewSwindon y al uso de este sitio.
          </p>
          <div className="mt-10 space-y-6">
            {sections.map(section => (
              <article
                id={section.id}
                key={section.id}
                className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
              >
                <h2 className="text-2xl font-bold text-[#102a5c]">{section.title}</h2>
                <div className="mt-4 space-y-3 leading-7 text-slate-600">
                  {section.body.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
