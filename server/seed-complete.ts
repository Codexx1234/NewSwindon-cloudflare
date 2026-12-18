import { getDb } from "./db";
import { chatbotFaqs } from "../drizzle/schema";
import { sql } from "drizzle-orm";
import { ENV } from "./_core/env";
import { logger, serializeError } from "./_core/logger";

const initialFaqs = [
  {
    question: "¿Qué cursos ofrecen?",
    answer:
      "Ofrecemos cursos de inglés para todas las edades: niños desde 3 años, jóvenes y adultos. También tenemos preparación para exámenes Cambridge (First Certificate y Proficiency), taller de conversación, preparación para ingreso a profesorado/traductorado, y capacitación corporativa para empresas.",
    category: "cursos",
    isActive: true,
  },
  {
    question: "¿Desde qué edad pueden empezar los niños?",
    answer:
      "Los niños pueden comenzar desde los 3 años. Tenemos grupos especiales para los más pequeños con metodología lúdica y divertida, adaptada a cada etapa del desarrollo.",
    category: "cursos",
    isActive: true,
  },
  {
    question: "¿Preparan para exámenes de Cambridge?",
    answer:
      "Sí, somos especialistas en preparación para exámenes de la Universidad de Cambridge. Preparamos para First Certificate (FCE) y Proficiency (CPE) con un alto índice de aprobación.",
    category: "examenes",
    isActive: true,
  },
  {
    question: "¿Cuántos alumnos hay por grupo?",
    answer:
      "Trabajamos con grupos reducidos de máximo 8 alumnos por clase. Esto nos permite brindar una atención personalizada a cada estudiante.",
    category: "cursos",
    isActive: true,
  },
  {
    question: "¿Cobran matrícula?",
    answer:
      "No, no cobramos matrícula ni derecho de examen. Solo abonás las clases mensuales.",
    category: "precios",
    isActive: true,
  },
  {
    question: "¿Cuáles son los horarios de clase?",
    answer:
      "Tenemos horarios flexibles de lunes a viernes de 9:00 a 21:00 y sábados de 9:00 a 13:00. Ofrecemos turnos mañana, tarde y noche para adaptarnos a tu disponibilidad.",
    category: "horarios",
    isActive: true,
  },
  {
    question: "¿Dónde están ubicados?",
    answer:
      "Estamos ubicados en Carlos Tejedor 3062, Munro, Buenos Aires, Argentina. Podés contactarnos al 15 3070-7350 o por email a swindoncollege2@gmail.com para más información.",
    category: "general",
    isActive: true,
  },
  {
    question: "¿Tienen capacitación para empresas?",
    answer:
      "Sí, tenemos más de 30 años de experiencia brindando capacitación en inglés a empresas. Ofrecemos programas personalizados, modalidad in-company, y horarios flexibles adaptados a las necesidades de cada organización.",
    category: "empresas",
    isActive: true,
  },
  {
    question: "¿Qué metodología utilizan?",
    answer:
      "Utilizamos un enfoque comunicativo con recursos multimedios modernos: revistas en inglés, DVDs, videos y CDs. Nuestro objetivo es que los alumnos desarrollen las 4 habilidades del idioma: comprensión auditiva, lectura, escritura y conversación.",
    category: "cursos",
    isActive: true,
  },
  {
    question: "¿Cuántos años de experiencia tienen?",
    answer:
      "Tenemos más de 35 años de experiencia formando estudiantes de todas las edades. Nuestro mayor orgullo es mantener una relación de más de 30 años brindando servicios de capacitación a empresas.",
    category: "general",
    isActive: true,
  },
  {
    question: "¿Tienen taller de conversación?",
    answer:
      "Sí, ofrecemos un taller de conversación donde podrás practicar el idioma de forma intensiva en grupos reducidos. Es ideal para quienes quieren ganar fluidez y confianza al hablar en inglés.",
    category: "cursos",
    isActive: true,
  },
  {
    question: "¿Cómo puedo inscribirme?",
    answer:
      "Podés inscribirte completando el formulario de contacto en nuestra web, llamando al 15 3070-7350, o enviando un email a swindoncollege2@gmail.com. Te contactaremos a la brevedad para coordinar una entrevista y evaluar tu nivel.",
    category: "general",
    isActive: true,
  },
];

export async function seedComplete() {
  const db = getDb();
  logger.info("Starting database initialization");

  try {
    // 1. Seed FAQs
    const existingFaqs = await db.select().from(chatbotFaqs).limit(1);
    if (existingFaqs.length === 0) {
      logger.info("Inserting initial FAQs");
      for (const faq of initialFaqs) {
        await db.insert(chatbotFaqs).values(faq);
      }
      logger.info(
        { count: initialFaqs.length },
        "Initial FAQs inserted successfully"
      );
    } else {
      await db.update(chatbotFaqs)
        .set({
          answer: "Estamos ubicados en Carlos Tejedor 3062, Munro, Buenos Aires, Argentina. Podés contactarnos al 15 3070-7350 o por email a swindoncollege2@gmail.com para más información.",
        })
        .where(sql`question = '¿Dónde están ubicados?'`);
      logger.info("FAQs already exist; refreshed the institute location");
    }

    // 3. Seed Initial Settings
    const { settings } = await import("../drizzle/schema");
    const initialSettings = [
      { key: "feature_chatbot", value: "true" },
      { key: "feature_inscriptions", value: "true" },
      { key: "site_phone", value: "15 3070-7350" },
      { key: "site_email", value: "swindoncollege2@gmail.com" },
      { key: "site_address", value: "Carlos Tejedor 3062, Munro, Buenos Aires, Argentina" },
      {
        key: "site_hours",
        value: "Lunes a Viernes: 9:00 - 21:00 | Sábados: 9:00 - 13:00",
      },
      { key: "site_latitude", value: "" },
      { key: "site_longitude", value: "" },
    ];

    for (const setting of initialSettings) {
      const existing = await db
        .select()
        .from(settings)
        .where(sql`key = ${setting.key}`)
        .limit(1);
      if (existing.length === 0) {
        await db.insert(settings).values(setting);
      } else if (["site_address", "site_latitude", "site_longitude"].includes(setting.key)) {
        // Keep the public address canonical even when an older setting already exists.
        await db.update(settings).set({ value: setting.value }).where(sql`key = ${setting.key}`);
      }
    }
    logger.info("Settings initialized");

    // 4. Seed Content Blocks
    const { contentBlocks } = await import("../drizzle/schema");
    const initialContentBlocks = [
      {
        key: "hero_title",
        page: "home",
        section: "hero",
        label: "Título Principal",
        defaultValue: "Aprendé inglés en NewSwindon",
        value: null,
      },
      {
        key: "hero_subtitle",
        page: "home",
        section: "hero",
        label: "Subtítulo",
        defaultValue:
          "Instituto de inglés con más de tres décadas formando estudiantes de todas las edades. Grupos reducidos, profesores especializados y metodología efectiva.",
        value: null,
      },
      {
        key: "hero_cta_primary",
        page: "home",
        section: "hero",
        label: "CTA Primario",
        defaultValue: "Inscribite ahora",
        value: null,
      },
      {
        key: "hero_cta_secondary",
        page: "home",
        section: "hero",
        label: "CTA Secundario",
        defaultValue: "Ver cursos",
        value: null,
      },
      {
        key: "home_about_title",
        page: "home",
        section: "about",
        label: "Título de Acerca De",
        defaultValue: "Sobre NewSwindon",
        value: null,
      },
      {
        key: "home_about_description",
        page: "home",
        section: "about",
        label: "Descripción",
        defaultValue:
          "Somos un instituto de inglés con más de 35 años de trayectoria, formando estudiantes de todas las edades.",
        value: null,
      },
      {
        key: "home_courses_title",
        page: "home",
        section: "courses",
        label: "Título de Cursos",
        defaultValue: "Nuestros Cursos",
        value: null,
      },
      {
        key: "home_testimonials_title",
        page: "home",
        section: "testimonials",
        label: "Título de Testimonios",
        defaultValue: "Lo que dicen nuestros alumnos",
        value: null,
      },
      {
        key: "home_cta_title",
        page: "home",
        section: "cta",
        label: "Título de Llamada a Acción",
        defaultValue: "¿Listo para comenzar?",
        value: null,
      },
      {
        key: "home_cta_description",
        page: "home",
        section: "cta",
        label: "Descripción CTA",
        defaultValue: "Contáctanos hoy para una entrevista de nivel gratuita",
        value: null,
      },
    ];

    const existingBlocks = await db.select().from(contentBlocks).limit(1);
    if (existingBlocks.length === 0) {
      for (const block of initialContentBlocks) {
        await db.insert(contentBlocks).values(block);
      }
      logger.info(
        { count: initialContentBlocks.length },
        "Initial content blocks inserted successfully"
      );
    } else {
      // Merge legacy keys into the canonical keys without overwriting an
      // existing edited canonical value or violating the unique key constraint.
      const keyMappings: Record<string, string> = {
        home_hero_title: "hero_title",
        home_hero_subtitle: "hero_subtitle",
      };
      for (const [oldKey, newKey] of Object.entries(keyMappings)) {
        const oldRows = await db
          .select()
          .from(contentBlocks)
          .where(sql`key = ${oldKey}`)
          .limit(1);
        const oldBlock = oldRows[0];
        if (!oldBlock) continue;

        const newRows = await db
          .select()
          .from(contentBlocks)
          .where(sql`key = ${newKey}`)
          .limit(1);
        const newBlock = newRows[0];

        if (!newBlock) {
          await db
            .update(contentBlocks)
            .set({ key: newKey, updatedAt: new Date() })
            .where(sql`id = ${oldBlock.id}`);
          logger.info({ oldKey, newKey }, "Content block key updated");
          continue;
        }

        if (!newBlock.value && oldBlock.value) {
          await db
            .update(contentBlocks)
            .set({ value: oldBlock.value, updatedAt: new Date() })
            .where(sql`id = ${newBlock.id}`);
        }
        await db.delete(contentBlocks).where(sql`id = ${oldBlock.id}`);
        logger.info({ oldKey, newKey }, "Legacy content block merged");
      }

      // Insertar bloques nuevos que no existan
      for (const block of initialContentBlocks) {
        const existing = await db
          .select()
          .from(contentBlocks)
          .where(sql`key = ${block.key}`)
          .limit(1);
        if (existing.length === 0) {
          await db.insert(contentBlocks).values(block);
          logger.info({ key: block.key }, "Missing content block inserted");
        }
      }
    }

    logger.info("Database initialization completed");
  } catch (error) {
    logger.error(
      { err: serializeError(error) },
      "Database initialization failed"
    );
    if (ENV.isProduction) throw error;
  }
}
