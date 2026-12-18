/**
 * PostgreSQL schema used by the application (Neon in production).
 */
import { sql } from "drizzle-orm";
import {
  pgTable,
  serial,
  text,
  integer,
  real,
  boolean,
  timestamp,
  pgEnum,
  index,
  jsonb,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["user", "admin", "super_admin"]);
export const contactTypeEnum = pgEnum("contact_type", [
  "individual",
  "empresa",
]);
export const contactStatusEnum = pgEnum("contact_status", [
  "nuevo",
  "contactado",
  "en_proceso",
  "cerrado",
  "no_interesado",
]);
export const appointmentTypeEnum = pgEnum("appointment_type", [
  "entrevista_nivel",
  "consulta_general",
  "empresa",
]);
export const appointmentStatusEnum = pgEnum("appointment_status", [
  "pendiente",
  "confirmada",
  "cancelada",
  "completada",
]);

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    openId: text("openId").notNull().unique(),
    name: text("name"),
    email: text("email"),
    loginMethod: text("loginMethod"),
    password: text("password"),
    role: roleEnum("role").notNull().default("user"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
    lastSignedIn: timestamp("lastSignedIn").notNull().defaultNow(),
  },
  table => ({
    emailUniqueIdx: uniqueIndex("users_email_lower_unique_idx")
      .on(sql`LOWER(${table.email})`)
      .where(sql`${table.email} IS NOT NULL`),
  })
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const contacts = pgTable(
  "contacts",
  {
    id: serial("id").primaryKey(),
    fullName: text("fullName").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    age: text("age"),
    currentLevel: text("currentLevel"),
    courseInterest: text("courseInterest"),
    message: text("message"),
    contactType: contactTypeEnum("contactType").notNull().default("individual"),
    companyName: text("companyName"),
    employeeCount: text("employeeCount"),
    source: text("source").default("website"),
    utmSource: text("utmSource"),
    utmMedium: text("utmMedium"),
    utmCampaign: text("utmCampaign"),
    referrer: text("referrer"),
    status: contactStatusEnum("status").notNull().default("nuevo"),
    priority: text("priority").notNull().default("normal"),
    tags: text("tags"),
    nextFollowUpAt: timestamp("nextFollowUpAt"),
    notes: text("notes"),
    /** AES-256-GCM envelope for selected sensitive fields; null means legacy/plaintext row. */
    encryptedData: text("encryptedData"),
    emailSent: boolean("emailSent").notNull().default(false),
    lastContactedAt: timestamp("lastContactedAt"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  table => ({
    statusCreatedAtIdx: index("contacts_status_created_at_idx").on(
      table.status,
      table.createdAt
    ),
    typeCreatedAtIdx: index("contacts_type_created_at_idx").on(
      table.contactType,
      table.createdAt
    ),
    emailIdx: index("contacts_email_idx").on(table.email),
    nextFollowUpIdx: index("contacts_next_follow_up_idx").on(
      table.nextFollowUpAt
    ),
  })
);

export type Contact = typeof contacts.$inferSelect;
export type InsertContact = typeof contacts.$inferInsert;

export const testimonials = pgTable("testimonials", {
  id: serial("id").primaryKey(),
  authorName: text("authorName").notNull(),
  authorRole: text("authorRole"),
  content: text("content").notNull(),
  rating: integer("rating").default(5),
  isActive: boolean("isActive").notNull().default(true),
  displayOrder: integer("displayOrder").default(0),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

export type Testimonial = typeof testimonials.$inferSelect;
export type InsertTestimonial = typeof testimonials.$inferInsert;

export const chatbotFaqs = pgTable("chatbot_faqs", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  keywords: text("keywords"),
  category: text("category"),
  isActive: boolean("isActive").notNull().default(true),
  displayOrder: integer("displayOrder").default(0),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

export type ChatbotFaq = typeof chatbotFaqs.$inferSelect;
export type InsertChatbotFaq = typeof chatbotFaqs.$inferInsert;

export const appointments = pgTable(
  "appointments",
  {
    id: serial("id").primaryKey(),
    fullName: text("fullName").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    appointmentDate: timestamp("appointmentDate").notNull(),
    appointmentType: appointmentTypeEnum("appointmentType")
      .notNull()
      .default("entrevista_nivel"),
    status: appointmentStatusEnum("status").notNull().default("pendiente"),
    notes: text("notes"),
    googleCalendarEventId: text("googleCalendarEventId"),
    source: text("source"),
    utmSource: text("utmSource"),
    utmMedium: text("utmMedium"),
    utmCampaign: text("utmCampaign"),
    referrer: text("referrer"),
    reminderSent: boolean("reminderSent").notNull().default(false),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  table => ({
    statusDateIdx: index("appointments_status_date_idx").on(
      table.status,
      table.appointmentDate
    ),
    sourceCreatedAtIdx: index("appointments_source_created_at_idx").on(
      table.source,
      table.createdAt
    ),
  })
);

export type Appointment = typeof appointments.$inferSelect;
export type InsertAppointment = typeof appointments.$inferInsert;

export const dailyMetrics = pgTable("daily_metrics", {
  id: serial("id").primaryKey(),
  date: timestamp("date").notNull().unique(),
  pageViews: integer("pageViews").notNull().default(0),
  contactSubmissions: integer("contactSubmissions").notNull().default(0),
  appointmentBookings: integer("appointmentBookings").notNull().default(0),
  chatbotInteractions: integer("chatbotInteractions").notNull().default(0),
  whatsappClicks: integer("whatsappClicks").notNull().default(0),
  phoneClicks: integer("phoneClicks").notNull().default(0),
  emailClicks: integer("emailClicks").notNull().default(0),
  mapClicks: integer("mapClicks").notNull().default(0),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

export type DailyMetric = typeof dailyMetrics.$inferSelect;
export type InsertDailyMetric = typeof dailyMetrics.$inferInsert;

export const performanceVitals = pgTable(
  "performance_vitals",
  {
    id: serial("id").primaryKey(),
    metricName: text("metricName").notNull(),
    metricValue: real("metricValue").notNull(),
    rating: text("rating").notNull(),
    pagePath: text("pagePath").notNull(),
    navigationType: text("navigationType"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  table => ({
    metricPageIdx: index("performance_vitals_metric_page_idx").on(
      table.metricName,
      table.pagePath
    ),
    createdAtIdx: index("performance_vitals_created_at_idx").on(
      table.createdAt
    ),
  })
);

export type PerformanceVital = typeof performanceVitals.$inferSelect;
export type InsertPerformanceVital = typeof performanceVitals.$inferInsert;

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    userId: integer("userId").references(() => users.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    entityType: text("entityType"),
    entityId: integer("entityId"),
    details: text("details"),
    ipAddress: text("ipAddress"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  table => ({
    userCreatedAtIdx: index("audit_logs_user_created_at_idx").on(
      table.userId,
      table.createdAt
    ),
    entityCreatedAtIdx: index("audit_logs_entity_created_at_idx").on(
      table.entityType,
      table.entityId,
      table.createdAt
    ),
  })
);

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;

export const gallery = pgTable("gallery", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  caption: text("caption"),
  displayOrder: integer("displayOrder").notNull().default(0),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

export type GalleryImage = typeof gallery.$inferSelect;
export type InsertGalleryImage = typeof gallery.$inferInsert;

export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

export type Setting = typeof settings.$inferSelect;
export type InsertSetting = typeof settings.$inferInsert;

export const contentBlocks = pgTable("content_blocks", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  page: text("page").notNull(),
  section: text("section").notNull(),
  label: text("label").notNull(),
  defaultValue: text("defaultValue").notNull(),
  value: text("value"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

export type ContentBlock = typeof contentBlocks.$inferSelect;
export type InsertContentBlock = typeof contentBlocks.$inferInsert;

export const pagesContent = pgTable(
  "pages_content",
  {
    id: serial("id").primaryKey(),
    pageSlug: text("pageSlug").notNull(),
    componentId: text("componentId").notNull(),
    componentType: text("componentType").notNull(),
    section: text("section").notNull(),
    label: text("label").notNull(),
    parentComponentId: text("parentComponentId"),
    properties: jsonb("properties").$type<Record<string, unknown>>().notNull(),
    publishedProperties: jsonb("publishedProperties")
      .$type<Record<string, unknown>>()
      .notNull(),
    elementHierarchy: jsonb("elementHierarchy").$type<string[]>().notNull(),
    sortOrder: integer("sortOrder").notNull().default(0),
    publishedSortOrder: integer("publishedSortOrder").notNull().default(0),
    isVisible: boolean("isVisible").notNull().default(true),
    publishedIsVisible: boolean("publishedIsVisible").notNull().default(true),
    isDeleted: boolean("isDeleted").notNull().default(false),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
    updatedBy: integer("updatedBy").references(() => users.id, {
      onDelete: "set null",
    }),
    publishedAt: timestamp("publishedAt"),
  },
  table => ({
    pageComponentUniqueIdx: uniqueIndex("pages_content_page_component_idx").on(
      table.pageSlug,
      table.componentId
    ),
    pageOrderIdx: index("pages_content_page_order_idx").on(
      table.pageSlug,
      table.sortOrder
    ),
    publishedPageOrderIdx: index("pages_content_published_order_idx").on(
      table.pageSlug,
      table.publishedSortOrder
    ),
  })
);

export type PageContent = typeof pagesContent.$inferSelect;
export type InsertPageContent = typeof pagesContent.$inferInsert;

export const pagesContentVersions = pgTable(
  "pages_content_versions",
  {
    id: serial("id").primaryKey(),
    pageSlug: text("pageSlug").notNull(),
    componentId: text("componentId").notNull(),
    previousProperties: jsonb("previousProperties")
      .$type<Record<string, unknown>>()
      .notNull(),
    newProperties: jsonb("newProperties")
      .$type<Record<string, unknown>>()
      .notNull(),
    previousSortOrder: integer("previousSortOrder"),
    newSortOrder: integer("newSortOrder"),
    previousIsVisible: boolean("previousIsVisible"),
    newIsVisible: boolean("newIsVisible"),
    changedBy: integer("changedBy").references(() => users.id, {
      onDelete: "set null",
    }),
    changedAt: timestamp("changedAt").notNull().defaultNow(),
    changeReason: text("changeReason"),
    action: text("action").notNull().default("update"),
  },
  table => ({
    componentChangedAtIdx: index(
      "pages_content_versions_component_changed_at_idx"
    ).on(table.pageSlug, table.componentId, table.changedAt),
    pageChangedAtIdx: index("pages_content_versions_page_changed_at_idx").on(
      table.pageSlug,
      table.changedAt
    ),
  })
);

export type PageContentVersion = typeof pagesContentVersions.$inferSelect;
export type InsertPageContentVersion = typeof pagesContentVersions.$inferInsert;

export const editorCredentials = pgTable("editor_credentials", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  codeHash: text("codeHash").notNull(),
  algorithm: text("algorithm").notNull().default("pbkdf2-sha256"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

export type EditorCredential = typeof editorCredentials.$inferSelect;

export const editorRevokedSessions = pgTable(
  "editor_revoked_sessions",
  {
    jti: text("jti").primaryKey(),
    expiresAt: timestamp("expiresAt").notNull(),
    revokedAt: timestamp("revokedAt").notNull().defaultNow(),
  },
  table => ({
    expiresAtIdx: index("editor_revoked_sessions_expires_at_idx").on(
      table.expiresAt
    ),
  })
);

export const editorRateLimits = pgTable("editor_rate_limits", {
  key: text("key").primaryKey(),
  failures: integer("failures").notNull().default(0),
  firstFailureAt: timestamp("firstFailureAt").notNull().defaultNow(),
  lockedUntil: timestamp("lockedUntil"),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});
