import { TRPCError } from "@trpc/server";
import {
  COOKIE_NAME,
  SPAM_DETECTED_ERR_MSG,
} from "@shared/const";
import { z } from "zod";
import type { TrpcRequest } from "./_core/context";
import { getSessionCookieOptions } from "./_core/cookies";
import {
  hashEditorCode,
  timingSafeStringEqual,
  verifyEditorCodeHash,
} from "./_core/editorCrypto";
import { ENV } from "./_core/env";
import { invokeLLM } from "./_core/llm";
import { logger, serializeError } from "./_core/logger";
import {
  getEditorLockoutRemainingMs,
  recordEditorFailedAttempt,
  resetEditorFailedAttempts,
} from "./_core/rateLimit";
import { getSessionCookie, sdk } from "./_core/sdk";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as db from "./db";
import { listContactsPage } from "./services/contact.service";

type AuditEvent = Parameters<typeof db.createAuditLog>[0];

type AuditRequestContext = {
  req: TrpcRequest;
  user: { id: number };
};

const PUBLIC_SETTING_KEYS = [
  "feature_chatbot",
  "site_phone",
  "site_email",
  "site_address",
  "site_hours",
  "site_latitude",
  "site_longitude",
] as const;

const ADMIN_SETTING_KEYS = [
  ...PUBLIC_SETTING_KEYS,
  "feature_inscriptions",
] as const;

const publicSettingKeys = new Set<string>(PUBLIC_SETTING_KEYS);
const adminSettingKeys = new Set<string>(ADMIN_SETTING_KEYS);
const publicSettingKeySchema = z.enum(PUBLIC_SETTING_KEYS);
const adminSettingKeySchema = z
  .string()
  .trim()
  .refine(
    key => adminSettingKeys.has(key),
    "Clave de configuración no permitida"
  );
const contactPrioritySchema = z.enum(["low", "normal", "high", "urgent"]);

const coordinateSettingRanges = {
  site_latitude: { min: -90, max: 90, label: "latitud" },
  site_longitude: { min: -180, max: 180, label: "longitud" },
} as const;

const contactListQuerySchema = z.object({
  status: z
    .enum(["nuevo", "contactado", "en_proceso", "cerrado", "no_interesado"])
    .optional(),
  contactType: z.enum(["individual", "empresa"]).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.number().int().min(1).max(10_000).default(1),
  pageSize: z.number().int().min(1).max(100).default(25),
  sortBy: z.enum(["createdAt", "fullName", "status"]).default("createdAt"),
  sortDirection: z.enum(["asc", "desc"]).default("desc"),
});

const contactEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Ingresá un email válido")
  .max(254)
  .refine(value => /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(value), {
    message: "Ingresá un email real, por ejemplo nombre@gmail.com",
  });

const contactSubmitSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "El nombre debe tener al menos 2 caracteres")
      .max(100),
    email: contactEmailSchema,
    phone: z.string().trim().max(20).optional(),
    age: z.string().trim().max(50).optional(),
    currentLevel: z.string().trim().max(100).optional(),
    courseInterest: z.string().trim().max(255).optional(),
    message: z.string().trim().max(1000).optional(),
    contactType: z.enum(["individual", "empresa"]).default("individual"),
    companyName: z.string().trim().max(255).optional(),
    employeeCount: z.string().trim().max(50).optional(),
    honeypot: z.string().max(200).optional(),
    source: z.string().trim().max(100).optional(),
    utmSource: z.string().trim().max(150).optional(),
    utmMedium: z.string().trim().max(150).optional(),
    utmCampaign: z.string().trim().max(200).optional(),
    referrer: z.string().trim().max(500).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.contactType === "empresa" && !value.companyName?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["companyName"],
        message: "El nombre de la empresa es obligatorio.",
      });
    }
  });

const safeGalleryUrlSchema = z
  .string()
  .trim()
  .min(1, "La URL de la imagen es obligatoria")
  .max(2_000)
  .refine(
    value =>
      (value.startsWith("/") && !value.startsWith("//")) ||
      /^https:\/\/[^\s<>"']+$/i.test(value),
    "La imagen debe usar una ruta local o una URL HTTPS válida"
  );

function requestIp(req: TrpcRequest) {
  return String(req.ip || req.socket?.remoteAddress || "unknown").slice(0, 128);
}

function dbUserId(userId: number): number | null {
  return userId > 0 ? userId : null;
}

async function writeAuditLog(
  req: TrpcRequest,
  event: Omit<AuditEvent, "ipAddress">
) {
  await db.createAuditLog({ ...event, ipAddress: requestIp(req) });
}

async function writeAuditLogSafely(
  req: TrpcRequest,
  event: Omit<AuditEvent, "ipAddress">
) {
  try {
    await writeAuditLog(req, event);
  } catch (error) {
    logger.warn(
      { err: serializeError(error), action: event.action },
      "Unable to persist audit event"
    );
  }
}

async function writeAdminAudit(
  ctx: AuditRequestContext,
  action: string,
  entityType: string,
  entityId?: number,
  details?: Record<string, unknown>
) {
  await writeAuditLogSafely(ctx.req, {
    userId: dbUserId(ctx.user.id) ?? undefined,
    action,
    entityType,
    entityId,
    details: details ? JSON.stringify(details) : undefined,
  });
}

const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin" && ctx.user.role !== "super_admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Acceso denegado. Solo administradores.",
    });
  }
  return next({ ctx });
});

const superAdminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "super_admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Acceso denegado. Solo el superadministrador.",
    });
  }
  return next({ ctx });
});

function normalizeSettingValue(key: string, value: string) {
  const normalized = value.trim();

  if (key === "feature_chatbot" || key === "feature_inscriptions") {
    if (normalized !== "true" && normalized !== "false") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "El valor del feature flag debe ser true o false.",
      });
    }
    return normalized;
  }

  if (key === "site_email" && normalized !== "") {
    const parsed = z.string().email().safeParse(normalized);
    if (!parsed.success) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "El email configurado no es válido.",
      });
    }
    return parsed.data.toLowerCase();
  }

  const range =
    coordinateSettingRanges[key as keyof typeof coordinateSettingRanges];
  if (!range || normalized === "") return normalized;

  const numericValue = Number(normalized);
  if (
    !Number.isFinite(numericValue) ||
    numericValue < range.min ||
    numericValue > range.max
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `La ${range.label} debe ser un número entre ${range.min} y ${range.max}.`,
    });
  }

  return String(numericValue);
}

function normalizeSettingUpdates(
  updates: Array<{ key: string; value: string }>
) {
  return updates.map(({ key, value }) => ({
    key,
    value: normalizeSettingValue(key, value),
  }));
}

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),

    verifyEditorCode: publicProcedure
      .input(
        z.object({
          code: z.string().min(1).max(128),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const clientIp = requestIp(ctx.req);
        const lockoutRemainingMs = await getEditorLockoutRemainingMs(clientIp);
        if (lockoutRemainingMs > 0) {
          throw new TRPCError({
            code: "TOO_MANY_REQUESTS",
            message:
              "Demasiados intentos fallidos. Intentá nuevamente más tarde.",
          });
        }

        const storedCredential = await db.getEditorCredential("primary");
        let isValid = false;

        if (!storedCredential && !ENV.editorAccessCode) {
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "EDITOR_ACCESS_CODE no está configurado en Cloudflare.",
          });
        }

        if (storedCredential) {
          isValid = await verifyEditorCodeHash(
            input.code,
            storedCredential.codeHash
          );
        }

        // A configured Cloudflare secret is also a safe recovery/rotation path
        // when the database still contains an older editor credential.
        if (
          !isValid &&
          ENV.editorAccessCode &&
          timingSafeStringEqual(ENV.editorAccessCode, input.code)
        ) {
          const { codeHash, algorithm } = await hashEditorCode(input.code);
          await db.upsertEditorCredential(codeHash, algorithm, "primary");
          isValid = true;
          logger.info("Editor credential initialized or rotated from bootstrap secret");
        }

        if (!isValid) {
          await recordEditorFailedAttempt(clientIp);
          await writeAuditLogSafely(ctx.req, {
            action: "auth.editor_code_failed",
            entityType: "auth",
          });
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Código inválido.",
          });
        }

        await resetEditorFailedAttempts(clientIp);

        const ttlMs = ENV.sessionTtlSeconds * 1_000;
        const sessionToken = await sdk.createSessionToken("editor", {
          expiresInMs: ttlMs,
          name: "Editor",
        });

        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie?.(COOKIE_NAME, sessionToken, {
          ...cookieOptions,
          maxAge: ttlMs,
        });

        await writeAuditLogSafely(ctx.req, {
          action: "auth.editor_code_login",
          entityType: "auth",
        });

        return { success: true } as const;
      }),

    logout: publicProcedure.mutation(async ({ ctx }) => {
      await sdk.revokeSessionToken(getSessionCookie(ctx.req));
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      void writeAuditLogSafely(ctx.req, {
        userId: ctx.user ? (dbUserId(ctx.user.id) ?? undefined) : undefined,
        action: "auth.logout",
        entityType: "auth",
        entityId: ctx.user ? (dbUserId(ctx.user.id) ?? undefined) : undefined,
      });
      return { success: true } as const;
    }),
  }),

  contacts: router({
    stats: adminProcedure.query(async () => db.getContactStats()),

    submit: publicProcedure
      .input(contactSubmitSchema)
      .mutation(async ({ input }) => {
        if (input.honeypot) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: SPAM_DETECTED_ERR_MSG,
          });
        }

        const { honeypot: _honeypot, ...cleanInput } = input;
        const isChatbotLead = input.source?.toLowerCase() === "chatbot";
        const contact = await db.createContact({
          ...cleanInput,
          ...(isChatbotLead ? { priority: "high", tags: "chatbot" } : {}),
          emailSent: false,
        });

        if (!contact) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "No se pudo guardar la consulta.",
          });
        }

        const postSaveResults = await Promise.allSettled([
          db.trackMetric("contactSubmissions"),
        ]);
        if (postSaveResults.some(result => result.status === "rejected")) {
          logger.warn(
            { contactId: contact.id },
            "Contact saved but a post-save bookkeeping step failed"
          );
        }

        return {
          success: true,
          emailSent: false,
          message:
            "Recibimos tu consulta correctamente. Te responderemos a la brevedad por WhatsApp o por el medio de contacto indicado.",
        };
      }),

    list: adminProcedure
      .input(
        z
          .object({
            status: z
              .enum([
                "nuevo",
                "contactado",
                "en_proceso",
                "cerrado",
                "no_interesado",
              ])
              .optional(),
            contactType: z.enum(["individual", "empresa"]).optional(),
            search: z.string().trim().max(100).optional(),
          })
          .optional()
      )
      .query(async ({ input }) => db.getAllContacts(input)),

    exportAll: adminProcedure
      .input(
        z
          .object({
            status: z
              .enum([
                "nuevo",
                "contactado",
                "en_proceso",
                "cerrado",
                "no_interesado",
              ])
              .optional(),
            contactType: z.enum(["individual", "empresa"]).optional(),
            search: z.string().trim().max(100).optional(),
          })
          .optional()
      )
      .mutation(async ({ input, ctx }) => {
        const exported = await db.exportContacts(input);
        await writeAdminAudit(ctx, "contact.export", "contact", undefined, {
          count: exported.length,
          filters: input || {},
        });
        return exported;
      }),

    listPage: adminProcedure
      .input(contactListQuerySchema)
      .query(async ({ input }) => listContactsPage(input)),

    getById: adminProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .query(async ({ input }) => db.getContactById(input.id)),

    update: adminProcedure
      .input(
        z.object({
          id: z.number().int().positive(),
          fullName: z.string().trim().min(2).max(100).optional(),
          email: z.string().trim().toLowerCase().email().max(254).optional(),
          phone: z.string().trim().max(20).optional(),
          age: z.string().trim().max(50).optional(),
          currentLevel: z.string().trim().max(100).optional(),
          courseInterest: z.string().trim().max(255).optional(),
          message: z.string().trim().max(1000).optional(),
          companyName: z.string().trim().max(255).optional(),
          employeeCount: z.string().trim().max(50).optional(),
          priority: contactPrioritySchema.optional(),
          tags: z.string().trim().max(300).optional(),
          nextFollowUpAt: z.date().nullable().optional(),
          status: z
            .enum([
              "nuevo",
              "contactado",
              "en_proceso",
              "cerrado",
              "no_interesado",
            ])
            .optional(),
          notes: z.string().trim().max(5000).optional(),
          lastContactedAt: z.date().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { id, ...data } = input;
        if (
          (data.status === "contactado" || data.status === "en_proceso") &&
          !data.lastContactedAt
        ) {
          data.lastContactedAt = new Date();
        }

        const updated = await db.updateContact(id, data);
        if (!updated) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Contacto no encontrado.",
          });
        }
        await writeAdminAudit(ctx, "contact.update", "contact", id, {
          fields: Object.keys(data),
        });
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        const existing = await db.getContactById(input.id);
        if (!existing) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Contacto no encontrado.",
          });
        }
        await db.deleteContact(input.id);
        await writeAdminAudit(ctx, "contact.delete", "contact", input.id);
        return { success: true };
      }),
  }),

  testimonials: router({
    list: publicProcedure.query(async () => db.getActiveTestimonials()),
    listAll: adminProcedure.query(async () => db.getAllTestimonials(false)),

    create: adminProcedure
      .input(
        z.object({
          authorName: z.string().trim().min(2).max(120),
          authorRole: z.string().trim().max(160).optional(),
          content: z.string().trim().min(5).max(2_000),
          rating: z.number().int().min(1).max(5).optional(),
          isActive: z.boolean().optional(),
          displayOrder: z.number().int().min(0).max(10_000).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const created = await db.createTestimonial(input);
        await writeAdminAudit(
          ctx,
          "testimonial.create",
          "testimonial",
          created.id,
          { fields: Object.keys(input) }
        );
        return created;
      }),

    update: adminProcedure
      .input(
        z.object({
          id: z.number().int().positive(),
          authorName: z.string().trim().min(2).max(120).optional(),
          authorRole: z.string().trim().max(160).optional(),
          content: z.string().trim().min(5).max(2_000).optional(),
          rating: z.number().int().min(1).max(5).optional(),
          isActive: z.boolean().optional(),
          displayOrder: z.number().int().min(0).max(10_000).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { id, ...data } = input;
        const updated = await db.updateTestimonial(id, data);
        if (!updated) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Testimonio no encontrado.",
          });
        }
        await writeAdminAudit(ctx, "testimonial.update", "testimonial", id, {
          fields: Object.keys(data),
        });
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        await db.deleteTestimonial(input.id);
        await writeAdminAudit(
          ctx,
          "testimonial.delete",
          "testimonial",
          input.id
        );
        return { success: true };
      }),
  }),

  gallery: router({
    list: publicProcedure.query(async () => db.getActiveGalleryImages()),
    listAll: adminProcedure.query(async () => db.getAllGalleryImages(false)),

    create: adminProcedure
      .input(
        z.object({
          url: safeGalleryUrlSchema,
          caption: z.string().trim().max(500).optional(),
          displayOrder: z.number().int().min(0).max(10_000).default(0),
          isActive: z.boolean().default(true),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const created = await db.createGalleryImage(input);
        await writeAdminAudit(ctx, "gallery.create", "gallery", created.id, {
          fields: Object.keys(input),
        });
        return created;
      }),

    update: adminProcedure
      .input(
        z.object({
          id: z.number().int().positive(),
          url: safeGalleryUrlSchema.optional(),
          caption: z.string().trim().max(500).optional(),
          displayOrder: z.number().int().min(0).max(10_000).optional(),
          isActive: z.boolean().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { id, ...data } = input;
        const updated = await db.updateGalleryImage(id, data);
        if (!updated) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Imagen no encontrada.",
          });
        }
        await writeAdminAudit(ctx, "gallery.update", "gallery", id, {
          fields: Object.keys(data),
        });
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        await db.deleteGalleryImage(input.id);
        await writeAdminAudit(ctx, "gallery.delete", "gallery", input.id);
        return { success: true };
      }),
  }),

  settings: router({
    get: publicProcedure
      .input(z.object({ key: publicSettingKeySchema }))
      .query(async ({ input }) =>
        input.key === "site_address"
          ? "Carlos Tejedor 3062, Munro, Buenos Aires, Argentina"
          : db.getSetting(input.key)
      ),

    getAll: publicProcedure.query(async () => {
      const settings = await db.getAllSettings();
      const result: Record<string, string> = {};
      for (const setting of settings) {
        if (publicSettingKeys.has(setting.key)) {
          result[setting.key] = setting.value;
        }
      }
      result.site_address = "Carlos Tejedor 3062, Munro, Buenos Aires, Argentina";
      return result;
    }),

    getAllAdmin: adminProcedure.query(async () => {
      const settings = await db.getAllSettings();
      const result: Record<string, string> = {};
      for (const setting of settings) result[setting.key] = setting.value;
      result.site_address = "Carlos Tejedor 3062, Munro, Buenos Aires, Argentina";
      return result;
    }),

    set: adminProcedure
      .input(
        z.object({
          key: adminSettingKeySchema,
          value: z.string().max(500),
        })
      )
      .mutation(async ({ input, ctx }) => {
        await db.setSetting(
          input.key,
          normalizeSettingValue(input.key, input.value)
        );
        await writeAdminAudit(ctx, "settings.set", "setting", undefined, {
          keys: [input.key],
        });
        return { success: true };
      }),

    setBulk: adminProcedure
      .input(
        z
          .array(
            z.object({
              key: adminSettingKeySchema,
              value: z.string().max(500),
            })
          )
          .min(1)
          .max(ADMIN_SETTING_KEYS.length)
      )
      .mutation(async ({ input, ctx }) => {
        const uniqueKeys = new Set(input.map(item => item.key));
        if (uniqueKeys.size !== input.length) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "La configuración contiene claves duplicadas.",
          });
        }
        await db.setSettingsBulk(normalizeSettingUpdates(input));
        await writeAdminAudit(ctx, "settings.set_bulk", "setting", undefined, {
          keys: input.map(({ key }) => key),
        });
        return { success: true };
      }),
  }),

  metrics: router({
    getRecent: adminProcedure
      .input(z.object({ days: z.number().int().min(1).max(90).default(7) }))
      .query(async ({ input }) => db.getRecentMetrics(input.days)),
    getPerformanceSummary: adminProcedure
      .input(z.object({ days: z.number().int().min(1).max(90).default(30) }))
      .query(async ({ input }) => db.getPerformanceVitalSummary(input.days)),
    getPerformanceTrend: adminProcedure
      .input(z.object({ days: z.number().int().min(1).max(90).default(30) }))
      .query(async ({ input }) => db.getPerformanceVitalTrend(input.days)),
    getLeadInsights: adminProcedure
      .input(z.object({ days: z.number().int().min(1).max(90).default(30) }))
      .query(async ({ input }) => db.getContactInsights(input.days)),
    trackPageView: publicProcedure.mutation(async () => {
      await db.trackMetric("pageViews");
      return { success: true };
    }),
    trackWhatsAppClick: publicProcedure.mutation(async () => {
      await db.trackMetric("whatsappClicks");
      return { success: true };
    }),
    trackPhoneClick: publicProcedure.mutation(async () => {
      await db.trackMetric("phoneClicks");
      return { success: true };
    }),
    trackEmailClick: publicProcedure.mutation(async () => {
      await db.trackMetric("emailClicks");
      return { success: true };
    }),
    trackMapClick: publicProcedure.mutation(async () => {
      await db.trackMetric("mapClicks");
      return { success: true };
    }),
    getAuditLogs: adminProcedure
      .input(z.object({ limit: z.number().int().min(1).max(200).default(50) }))
      .query(async ({ input }) => db.getAuditLogs(input.limit)),
  }),

  chatbot: router({
    ask: publicProcedure
      .input(z.object({ message: z.string().trim().min(1).max(500) }))
      .mutation(async ({ input }) => {
        let faqs: Awaited<ReturnType<typeof db.getActiveFaqs>> = [];
        try {
          faqs = await db.getActiveFaqs();
        } catch (error) {
          // The built-in answers keep the public chatbot useful while a
          // missing/unmigrated FAQ table or a transient DB error is repaired.
          logger.warn(
            { err: serializeError(error) },
            "Chatbot FAQ lookup failed; using built-in knowledge"
          );
        }
        const builtInKnowledge = [
          {
            question: "¿Qué cursos de inglés ofrecen?",
            answer: "NewSwindon ofrece inglés para niños desde los 3 años, cursos para adolescentes y adultos, talleres de conversación, preparación Cambridge, formación para profesorados y traductorado e inglés para empresas.",
            keywords: "cursos, propuestas, opciones, ofrecen, estudiar, aprender",
          },
          {
            question: "¿Desde qué edad hay clases de inglés?",
            answer: "En NewSwindon hay propuestas de inglés para niños desde los 3 años, con actividades adaptadas a cada etapa.",
            keywords: "edad mínima, edad minima, niños, ninos, 3 años, tres años, empezar",
          },
          {
            question: "¿Puedo estudiar de manera presencial o virtual?",
            answer: "Sí. Podés cursar de forma presencial en Carlos Tejedor 3062, Munro, o estudiar en modalidad virtual a distancia. Escribinos para orientarte sobre la opción disponible según el curso.",
            keywords: "presencial, virtual, online, en linea, a distancia, remoto, zoom, internet, modalidad",
          },
          {
            question: "¿Cómo son las clases para niños?",
            answer: "La propuesta para niños adapta las actividades a cada etapa, con juegos, canciones, hábitos de aula, grupos reducidos y acompañamiento cercano.",
            keywords: "niños, ninos, chicos, juegos, canciones, grupos reducidos, infancia",
          },
          {
            question: "¿Qué ofrecen para adolescentes y adultos?",
            answer: "Hay cursos de inglés general para adolescentes y adultos, con práctica de speaking y listening, lectura, escritura y seguimiento por nivel y etapa.",
            keywords: "adolescentes, adultos, jovenes, jóvenes, speaking, listening, lectura, escritura, nivel",
          },
          {
            question: "¿Qué es el taller de conversación?",
            answer: "Es una práctica guiada para ampliar vocabulario, ordenar ideas y hablar con más naturalidad en situaciones cotidianas, con corrección útil y grupos pequeños.",
            keywords: "conversación, conversacion, hablar, fluidez, vocabulario, conversación real",
          },
          {
            question: "¿Dónde queda NewSwindon?",
            answer: "NewSwindon está en Carlos Tejedor 3062, Munro, Buenos Aires, Argentina. Podés abrir la ubicación en Google Maps desde el menú o la sección de contacto.",
            keywords: "donde, dirección, direccion, ubicación, ubicacion, munro, mapa",
          },
          {
            question: "¿Preparan exámenes Cambridge?",
            answer: "Sí. Trabajamos preparación para exámenes Cambridge, incluyendo práctica de comprensión, escritura, escucha y expresión oral.",
            keywords: "cambridge, examen, fce, cpe, first, proficiency",
          },
          {
            question: "¿Qué se trabaja en Cambridge?",
            answer: "La preparación Cambridge trabaja speaking, listening, writing y reading & use of English, con práctica específica, simulacros y devoluciones.",
            keywords: "cambridge, speaking, listening, writing, reading, use of english, simulacros",
          },
          {
            question: "¿Qué es la formación para profesorados y traductorado?",
            answer: "Es una formación académica para fortalecer comprensión, escritura y expresión oral, con base gramatical, lectura intensiva y práctica antes del ingreso.",
            keywords: "profesorado, profesorados, traductorado, formación académica, ingreso, gramática",
          },
          {
            question: "¿Ofrecen inglés para empresas?",
            answer: "Sí. Diseñamos programas de inglés para equipos, con diagnóstico inicial, contenidos a medida y seguimiento del proceso.",
            keywords: "empresa, empresas, corporativo, equipos, rrhh, trabajo",
          },
        ];
        let pageSettings: Record<string, string> = {};
        try {
          const settingKeys = [
            "site_phone",
            "site_email",
            "site_address",
            "site_hours",
          ] as const;
          const values = await Promise.all(
            settingKeys.map(async key => [key, await db.getSetting(key)] as const)
          );
          pageSettings = Object.fromEntries(
            values.filter(
              (entry): entry is readonly [typeof settingKeys[number], string] =>
                typeof entry[1] === "string" && entry[1].trim().length > 0
            )
          );
        } catch (error) {
          logger.warn(
            { err: serializeError(error) },
            "Chatbot page settings lookup failed; using defaults"
          );
        }

        const dynamicPageKnowledge = [
          {
            question: "¿Cuál es el teléfono y cómo contacto?",
            answer: `Podés escribir por WhatsApp al ${pageSettings.site_phone || "15 3070-7350"}, enviar un email a ${pageSettings.site_email || "swindoncollege2@gmail.com"} o dejar tus datos en el formulario de contacto.`,
            keywords: "teléfono, telefono, contacto, whatsapp, email, correo, hablar",
          },
          {
            question: "¿Cuál es el horario de atención?",
            answer: `El horario de atención publicado es ${pageSettings.site_hours || "de lunes a viernes de 9:00 a 21:00"}. Si necesitás confirmar una vacante o turno, dejá tus datos en el formulario.`,
            keywords: "horario, horarios, atención, atencion, abierto, dias, días",
          },
          {
            question: "¿Cuál es la dirección exacta?",
            answer: "La dirección de NewSwindon es Carlos Tejedor 3062, Munro, Buenos Aires, Argentina. También podés abrir el mapa desde la sección de contacto.",
            keywords: "dirección, direccion, ubicación, ubicacion, donde, dónde, mapa",
          },
        ];
        // The institute's public location is canonical and must not fall back to
        // legacy FAQ or settings values from the previous Carapachay address.
        const canonicalAddress =
          "Carlos Tejedor 3062, Munro, Buenos Aires, Argentina";
        pageSettings.site_address = canonicalAddress;
        faqs = faqs.map(faq =>
          /ubicaci[oó]n|direcci[oó]n|d[oó]nde.*(?:queda|est[aá]n)|(?:queda|est[aá]n).*d[oó]nde/i.test(faq.question)
            ? { ...faq, answer: `NewSwindon está en ${canonicalAddress}. Podés abrir el mapa desde la sección de contacto.` }
            : faq
        );
        const knowledge = [...faqs, ...builtInKnowledge, ...dynamicPageKnowledge];

        const findFaqMatch = (userMessage: string): string | null => {
          const normalize = (value: string) =>
            value
              .toLowerCase()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .replace(/[^a-z0-9\s]/g, " ")
              .replace(/\s+/g, " ")
              .trim();
          const stopWords = new Set([
            "que",
            "como",
            "para",
            "por",
            "con",
            "del",
            "las",
            "los",
            "una",
            "uno",
            "unos",
            "unas",
            "hay",
            "tienen",
            "tiene",
            "puedo",
            "quiero",
            "necesito",
            "ustedes",
            "desde",
            "sobre",
            "me",
            "mi",
            "en",
            "de",
            "el",
            "la",
            "y",
            "o",
            "es",
            "son",
            "se",
            "al",
            "un",
          ]);
          const synonymGroups = [
            [
              "virtual",
              "online",
              "remoto",
              "distancia",
              "zoom",
              "internet",
              "videollamada",
            ],
            [
              "presencial",
              "sede",
              "instituto",
              "ubicacion",
              "direccion",
              "mapa",
            ],
            [
              "ninos",
              "chicos",
              "infantil",
              "infancia",
              "peques",
              "nene",
              "nena",
              "hijo",
              "hija",
              "menores",
            ],
            [
              "adultos",
              "adulto",
              "adolescente",
              "adolescentes",
              "joven",
              "jovenes",
              "mayores",
              "grandes",
            ],
            [
              "precio",
              "precios",
              "arancel",
              "aranceles",
              "cuota",
              "costo",
              "valor",
            ],
            ["horario", "horarios", "turno", "turnos", "dias", "atencion"],
            [
              "inscripcion",
              "inscribirme",
              "anotarme",
              "matricula",
              "vacante",
            ],
            [
              "cambridge",
              "first",
              "fce",
              "proficiency",
              "examen",
              "certificacion",
            ],
            ["conversacion", "speaking", "hablar", "fluidez", "charlar"],
          ];
          const words = (value: string) =>
            normalize(value)
              .split(" ")
              .filter(
                word => word.length >= 2 && !stopWords.has(word)
              );
          const expand = (source: string[]) => {
            const result = new Set(source);
            for (const group of synonymGroups) {
              if (group.some(word => result.has(word))) {
                group.forEach(word => result.add(word));
              }
            }
            return result;
          };
          const normalizedMessage = normalize(userMessage);
          const messageWords = words(userMessage);
          const messageSet = expand(messageWords);
          let bestMatch: { answer: string; score: number } | null = null;

          for (const faq of knowledge) {
            const questionWords = words(faq.question);
            const questionSet = expand(questionWords);
            const answerSet = new Set(words(faq.answer).slice(0, 80));
            const keywordList = (faq.keywords || "")
              .split(",")
              .map(item => normalize(item))
              .filter(Boolean);
            let score = 0;

            for (const keyword of keywordList) {
              if (normalizedMessage.includes(keyword)) {
                score += keyword.includes(" ") ? 5 : 2.5;
              } else if (words(keyword).some(word => messageSet.has(word))) {
                score += 1.1;
              }
            }

            const questionOverlap = [...questionSet].filter(word =>
              messageSet.has(word)
            ).length;
            const questionCoverage = questionSet.size
              ? questionOverlap / questionSet.size
              : 0;
            const queryCoverage = messageSet.size
              ? questionOverlap / messageSet.size
              : 0;
            score += questionCoverage * 4 + queryCoverage * 2;

            const answerOverlap = [...answerSet].filter(word =>
              messageSet.has(word)
            ).length;
            score += Math.min(answerOverlap, 5) * 0.25;

            if (
              score >= 2.6 &&
              (!bestMatch || score > bestMatch.score)
            ) {
              bestMatch = { answer: faq.answer, score };
            }
          }

          return bestMatch?.answer ?? null;
        };

        const faqMatch = findFaqMatch(input.message);
        void db.trackMetric("chatbotInteractions").catch(() => undefined);
        const normalizedMessage = input.message
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        const hasLeadIntent =
          /(precio|arancel|inscrib|anotar|contact|whatsapp|llamar|empresa|curso|cambridge|horario|clase|consulta|info|informacion|vacante)/i.test(
            normalizedMessage
          );

        if (faqMatch) {
          return {
            response: hasLeadIntent
              ? `${faqMatch}\n\nSi querés, dejá tus datos en el chat y te contactamos.`
              : faqMatch,
          };
        }

        if (!ENV.geminiApiKey) {
          return {
            response:
              "¡Hola! Para esa información específica, por favor escribinos al WhatsApp +54 9 11 3070-7350 o usá el formulario de contacto.",
          };
        }

        let pageContentContext = "";
        try {
          const [contentBlocks, homePage, companyPage] = await Promise.all([
            db.getAllContentBlocks(),
            db.getPublishedPageContent("home"),
            db.getPublishedPageContent("empresas"),
          ]);
          const contentBlockText = contentBlocks
            .filter(block =>
              (block.value || block.defaultValue || "").trim()
            )
            .map(
              block =>
                `[${block.page} / ${block.section}] ${block.label}: ${(
                  block.value || block.defaultValue
                ).slice(0, 900)}`
            );
          type ChatbotPageComponent = {
            section: string;
            label: string;
            properties?: Record<string, unknown> | null;
          };
          const pageComponentText = [
            ...(homePage as ChatbotPageComponent[]).map((component: ChatbotPageComponent) => ({
              pageSlug: "Inicio",
              component,
            })),
            ...(companyPage as ChatbotPageComponent[]).map((component: ChatbotPageComponent) => ({
              pageSlug: "Empresas",
              component,
            })),
          ]
            .map(({ pageSlug, component }) => {
              const properties = component.properties || {};
              const value =
                typeof properties.text === "string"
                  ? properties.text
                  : typeof properties.label === "string"
                    ? properties.label
                    : typeof properties.imageAlt === "string"
                      ? properties.imageAlt
                      : "";
              return value.trim()
                ? `[${pageSlug} / ${component.section}] ${component.label}: ${value.slice(0, 900)}`
                : "";
            })
            .filter(Boolean);
          pageContentContext = [...contentBlockText, ...pageComponentText]
            .slice(0, 100)
            .join("\n");
        } catch (error) {
          logger.warn(
            { err: serializeError(error) },
            "Chatbot page-content retrieval failed; using FAQ knowledge"
          );
        }

        const faqContext =
          knowledge.length > 0
            ? knowledge
                .slice(0, 50)
                .map(
                  faq =>
                    `P: ${faq.question.slice(0, 300)}\nR: ${faq.answer.slice(0, 1_000)}`
                )
                .join("\n\n")
            : "No hay preguntas frecuentes cargadas actualmente.";

        const systemPrompt = `Sos el asistente virtual de NewSwindon English Academy, un instituto de inglés ubicado en Carlos Tejedor 3062, Munro, Buenos Aires, Argentina.

PREGUNTAS FRECUENTES:
${faqContext}

INFORMACIÓN PUBLICADA EN LAS PÁGINAS:
${pageContentContext || "Usá las preguntas frecuentes y los datos oficiales del instituto."}

INSTRUCCIONES:
- Respondé siempre en español de Argentina usando voseo.
- Sé amable, profesional y muy conciso.
- Priorizá la información de las preguntas frecuentes.
- Si detectás interés real en inscribirse, precio, horarios, empresas, Cambridge o contacto, invitá a dejar nombre, email y teléfono en el chat.
- Si no encontrás la respuesta en la información del sitio, reconocé que no tenés ese dato y sugerí contactar por WhatsApp (+54 9 11 3070-7350) o dejar una consulta desde el chat.
- No inventes precios, horarios, promociones ni políticas.
- Máximo 2 oraciones cortas por respuesta.`;

        try {
          const response = await invokeLLM({
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: input.message },
            ],
          });
          const messageContent = response.choices[0]?.message?.content;
          if (typeof messageContent === "string" && messageContent.trim()) {
            return { response: messageContent.trim() };
          }
        } catch (error) {
          logger.warn(
            { err: serializeError(error) },
            "Chatbot LLM fallback failed"
          );
        }

        return {
          response:
            "¡Hola! Por favor escribinos al WhatsApp +54 9 11 3070-7350 o usá el formulario de contacto.",
        };
      }),

    listAll: adminProcedure.query(async () => db.getAllFaqs()),

    createFaq: adminProcedure
      .input(
        z.object({
          question: z.string().trim().min(5).max(300),
          answer: z.string().trim().min(10).max(4_000),
          keywords: z.string().trim().max(500).optional(),
          category: z.string().trim().max(100).optional(),
          isActive: z.boolean().optional(),
          displayOrder: z.number().int().min(0).max(10_000).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const created = await db.createFaq(input);
        await writeAdminAudit(ctx, "faq.create", "faq", created.id, {
          fields: Object.keys(input),
        });
        return created;
      }),

    updateFaq: adminProcedure
      .input(
        z.object({
          id: z.number().int().positive(),
          question: z.string().trim().min(5).max(300).optional(),
          answer: z.string().trim().min(10).max(4_000).optional(),
          keywords: z.string().trim().max(500).optional(),
          category: z.string().trim().max(100).optional(),
          isActive: z.boolean().optional(),
          displayOrder: z.number().int().min(0).max(10_000).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { id, ...data } = input;
        const updated = await db.updateFaq(id, data);
        if (!updated) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Pregunta frecuente no encontrada.",
          });
        }
        await writeAdminAudit(ctx, "faq.update", "faq", id, {
          fields: Object.keys(data),
        });
        return { success: true };
      }),

    deleteFaq: adminProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        await db.deleteFaq(input.id);
        await writeAdminAudit(ctx, "faq.delete", "faq", input.id);
        return { success: true };
      }),
  }),

  pages: router({
    getInlineEdits: publicProcedure
      .input(z.object({ pagePath: z.string().trim().max(200) }))
      .query(async ({ input }) => {
        const allowedPaths = new Set([
          "/",
          "/empresas",
          "/cursos",
          "/cambridge",
          "/ingles-para-ninos",
          "/ingles-adolescentes-adultos",
          "/conversacion",
          "/profesorados-traductorado",
          "/legal",
        ]);
        if (!allowedPaths.has(input.pagePath)) return [];

        const raw = await db.getSetting(`inline_edits:${input.pagePath}`);
        if (!raw) return [];

        try {
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) return [];

          return parsed
            .filter(
              item =>
                item &&
                typeof item.selector === "string" &&
                (item.selector.startsWith("#") ||
                  item.selector.startsWith("body > ")) &&
                ["text", "image", "alt", "href"].includes(item.kind) &&
                typeof item.value === "string"
            )
            .slice(0, 250);
        } catch {
          return [];
        }
      }),

    saveInlineEdits: adminProcedure
      .input(
        z.object({
          pagePath: z.string().trim().max(200),
          edits: z
            .array(
              z.object({
                selector: z
                  .string()
                  .trim()
                  .min(1)
                  .max(1200)
                  .refine(
                    value =>
                      value.startsWith("#") || value.startsWith("body > "),
                    "Selector no válido."
                  ),
                kind: z.enum(["text", "image", "alt", "href"]),
                value: z.string().max(5_000),
              })
            )
            .max(250),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const allowedPaths = new Set([
          "/",
          "/empresas",
          "/cursos",
          "/cambridge",
          "/ingles-para-ninos",
          "/ingles-adolescentes-adultos",
          "/conversacion",
          "/profesorados-traductorado",
          "/legal",
        ]);
        if (!allowedPaths.has(input.pagePath)) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "La página seleccionada no está habilitada para edición.",
          });
        }

        const seen = new Set<string>();
        for (const edit of input.edits) {
          const key = edit.selector + "::" + edit.kind;
          if (seen.has(key)) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Hay cambios duplicados en el borrador.",
            });
          }
          seen.add(key);

          if (
            edit.kind === "image" &&
            !/^(https?:\/\/|\/)(?!\/)/i.test(edit.value)
          ) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "La imagen debe usar HTTPS o una ruta local.",
            });
          }
          if (
            edit.kind === "href" &&
            !/^(#|\/)(?!\/)|^https?:\/\/|^mailto:|^tel:/i.test(
              edit.value
            )
          ) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "El enlace no tiene un destino permitido.",
            });
          }
        }

        await db.setSetting(
          `inline_edits:${input.pagePath}`,
          JSON.stringify(input.edits)
        );
        await writeAdminAudit(
          ctx,
          "pages.inline_edits.save",
          "page",
          undefined,
          {
            pagePath: input.pagePath,
            editCount: input.edits.length,
          }
        );
        return { success: true, editCount: input.edits.length };
      }),

    getContent: adminProcedure
      .input(z.object({ pageSlug: z.enum(["home", "empresas"]) }))
      .query(async ({ input }) => db.getPageContent(input.pageSlug)),

    getPublished: publicProcedure
      .input(z.object({ pageSlug: z.enum(["home", "empresas"]) }))
      .query(async ({ input }) => db.getPublishedPageContent(input.pageSlug)),

    updateComponentProperties: adminProcedure
      .input(
        z.object({
          pageSlug: z.enum(["home", "empresas"]),
          componentId: z.string().trim().min(1).max(160),
          properties: z.record(z.string().max(64), z.unknown()).default({}),
          isVisible: z.boolean().optional(),
          changeReason: z.string().trim().max(200).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const updated = await db.updatePageComponent(
          input.pageSlug,
          input.componentId,
          input.properties,
          dbUserId(ctx.user.id),
          input.changeReason,
          input.isVisible
        );
        if (!updated) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "El componente no existe o ya no está disponible.",
          });
        }
        await writeAdminAudit(
          ctx,
          "pages.component.update",
          "page_component",
          undefined,
          { pageSlug: input.pageSlug, componentId: input.componentId }
        );
        return updated;
      }),

    reorderComponents: adminProcedure
      .input(
        z.object({
          pageSlug: z.enum(["home", "empresas"]),
          orders: z
            .array(
              z.object({
                componentId: z.string().trim().min(1).max(160),
                newOrder: z.number().int().min(0).max(10_000),
              })
            )
            .max(300),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const componentIds = input.orders.map(order => order.componentId);
        if (new Set(componentIds).size !== componentIds.length) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "No se puede reordenar el mismo componente dos veces.",
          });
        }
        await db.reorderPageComponents(
          input.pageSlug,
          input.orders,
          dbUserId(ctx.user.id)
        );
        await writeAdminAudit(
          ctx,
          "pages.components.reorder",
          "page",
          undefined,
          { pageSlug: input.pageSlug, count: input.orders.length }
        );
        return { success: true };
      }),

    duplicateComponent: adminProcedure
      .input(
        z.object({
          pageSlug: z.enum(["home", "empresas"]),
          componentId: z.string().trim().min(1).max(160),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const duplicated = await db.duplicatePageComponent(
          input.pageSlug,
          input.componentId,
          dbUserId(ctx.user.id)
        );
        if (!duplicated) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "El componente no existe.",
          });
        }
        await writeAdminAudit(
          ctx,
          "pages.component.duplicate",
          "page_component",
          undefined,
          { pageSlug: input.pageSlug, componentId: input.componentId }
        );
        return duplicated;
      }),

    deleteComponent: adminProcedure
      .input(
        z.object({
          pageSlug: z.enum(["home", "empresas"]),
          componentId: z.string().trim().min(1).max(160),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const deleted = await db.deletePageComponent(
          input.pageSlug,
          input.componentId,
          dbUserId(ctx.user.id)
        );
        if (!deleted) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "El componente no existe.",
          });
        }
        await writeAdminAudit(
          ctx,
          "pages.component.delete",
          "page_component",
          undefined,
          { pageSlug: input.pageSlug, componentId: input.componentId }
        );
        return { success: true };
      }),

    getVersionHistory: adminProcedure
      .input(
        z.object({
          pageSlug: z.enum(["home", "empresas"]),
          componentId: z.string().trim().min(1).max(160).optional(),
        })
      )
      .query(async ({ input }) =>
        db.getPageVersionHistory(input.pageSlug, input.componentId)
      ),

    restoreVersion: adminProcedure
      .input(
        z.object({
          pageSlug: z.enum(["home", "empresas"]),
          componentId: z.string().trim().min(1).max(160),
          versionId: z.number().int().positive(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const restored = await db.restorePageVersion(
          input.pageSlug,
          input.componentId,
          input.versionId,
          dbUserId(ctx.user.id)
        );
        if (!restored) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "La versión o el componente no existe.",
          });
        }
        await writeAdminAudit(
          ctx,
          "pages.component.restore",
          "page_component",
          undefined,
          {
            pageSlug: input.pageSlug,
            componentId: input.componentId,
            versionId: input.versionId,
          }
        );
        return restored;
      }),

    publishPage: adminProcedure
      .input(z.object({ pageSlug: z.enum(["home", "empresas"]) }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.publishPageContent(
          input.pageSlug,
          dbUserId(ctx.user.id)
        );
        await writeAdminAudit(ctx, "pages.publish", "page", undefined, {
          pageSlug: input.pageSlug,
          componentCount: result.componentCount,
        });
        return result;
      }),
  }),

  content: router({
    getAll: publicProcedure.query(async () => db.getAllContentBlocks()),

    getByKey: publicProcedure
      .input(z.object({ key: z.string().trim().min(1).max(100) }))
      .query(async ({ input }) => {
        const block = await db.getContentBlockByKey(input.key);
        return block ? block.value || block.defaultValue : undefined;
      }),

    update: adminProcedure
      .input(
        z.object({
          key: z.string().trim().min(1).max(100),
          value: z.string().max(5_000),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const sanitized = input.value
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
          .replace(/javascript:/gi, "")
          .slice(0, 5_000);
        await db.updateContentBlock(input.key, sanitized);
        await writeAdminAudit(ctx, "content.update", "content", undefined, {
          key: input.key,
        });
        return { success: true };
      }),

    reset: adminProcedure
      .input(z.object({ key: z.string().trim().min(1).max(100) }))
      .mutation(async ({ input, ctx }) => {
        await db.resetContentBlock(input.key);
        await writeAdminAudit(ctx, "content.reset", "content", undefined, {
          key: input.key,
        });
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
