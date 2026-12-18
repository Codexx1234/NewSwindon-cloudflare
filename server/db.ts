/**
 * Database layer - PostgreSQL via Drizzle ORM.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  lt,
  ne,
  sql,
  type SQL,
} from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import {
  Appointment,
  appointments,
  auditLogs,
  chatbotFaqs,
  Contact,
  contacts,
  contentBlocks,
  dailyMetrics,
  DailyMetric,
  editorCredentials,
  editorRateLimits,
  editorRevokedSessions,
  gallery,
  InsertAppointment,
  InsertAuditLog,
  InsertChatbotFaq,
  InsertContact,
  InsertGalleryImage,
  InsertPerformanceVital,
  InsertTestimonial,
  InsertUser,
  pagesContent,
  pagesContentVersions,
  performanceVitals,
  settings,
  testimonials,
  users,
} from "../drizzle/schema";
import {
  PAGE_COMPONENT_SEEDS,
  sanitizePageComponentProperties,
  type PageComponentProperties,
  type PageComponentType,
  type PageSlug,
} from "../shared/pageContent";
import type {
  ContactListSortBy,
  ContactListSortDirection,
} from "../shared/types";
import { ENV } from "./_core/env";
import {
  CONTACT_SENSITIVE_FIELDS,
  decryptJson,
  encryptJson,
  isFieldEncryptionConfigured,
  splitContactSensitiveData,
} from "./_core/fieldEncryption";
import { logger, serializeError } from "./_core/logger";
import { redisDelete, redisGet, redisKey, redisSet } from "./_core/redis";

let _db: ReturnType<typeof drizzle> | null = null;
let _client: ReturnType<typeof postgres> | null = null;
const requestDbStorage = new AsyncLocalStorage<{
  db: ReturnType<typeof drizzle>;
}>();

export async function runWithDatabase<T>(
  connectionString: string,
  fn: () => Promise<T>
): Promise<T> {
  const client = postgres(connectionString, {
    max: 1,
    prepare: false,
    fetch_types: false,
    connect_timeout: 10,
  });
  const db = drizzle(client);
  try {
    return await requestDbStorage.run({ db }, fn);
  } finally {
    await client.end({ timeout: 2 }).catch(() => undefined);
  }
}

function usesLocalPostgres(databaseUrl: string): boolean {
  try {
    const hostname = new URL(databaseUrl).hostname.toLowerCase();
    return hostname === "127.0.0.1" || hostname === "localhost";
  } catch {
    return false;
  }
}

function usesPooledPostgres(databaseUrl: string): boolean {
  try {
    return new URL(databaseUrl).hostname.toLowerCase().includes("-pooler");
  } catch {
    return false;
  }
}

function normalizeUserEmail(email: string) {
  return email.trim().toLowerCase();
}

export function getDb() {
  const scoped = requestDbStorage.getStore();
  if (scoped) return scoped.db;

  if (!_db) {
    const client = createPostgresClient(ENV.databaseUrl, ENV.dbPoolMax);
    _client = client;
    _db = drizzle(client);
  }
  return _db;
}

function createPostgresClient(databaseUrl: string, max: number) {
  return postgres(databaseUrl, {
    ssl: usesLocalPostgres(databaseUrl) ? false : { rejectUnauthorized: true },
    max,
    idle_timeout: ENV.dbIdleTimeoutSeconds,
    connect_timeout: ENV.dbConnectTimeoutSeconds,
    max_lifetime: ENV.dbMaxLifetimeSeconds,
    prepare: false,
  });
}

export async function checkDatabaseHealth(): Promise<void> {
  await getDb().execute(sql`SELECT 1`);
}

export async function closeDatabase(): Promise<void> {
  if (_client) {
    await _client.end({ timeout: 5 });
    _client = null;
    _db = null;
  }
}

async function runQuery<T>(
  fn: (db: ReturnType<typeof drizzle>) => Promise<T>
): Promise<T> {
  const db = getDb();
  try {
    return await fn(db);
  } catch (error) {
    logger.error({ err: serializeError(error) }, "Database query failed");
    throw error;
  }
}

// ==================== MIGRATIONS ====================

export async function runMigrations(databaseUrl?: string): Promise<void> {
  const migrationClient = databaseUrl
    ? null
    : ENV.databaseMigrationUrl === ENV.databaseUrl
      ? null
      : createPostgresClient(ENV.databaseMigrationUrl, 1);
  const db = migrationClient ? drizzle(migrationClient) : getDb();
  logger.info("Running PostgreSQL migrations");

  const strict = ENV.isProduction;
  const run = async (statement: string) => {
    try {
      await db.execute(sql.raw(statement));
    } catch (error) {
      if (strict) throw error;
      const message = error instanceof Error ? error.message : String(error);
      if (!message.includes("already exists")) {
        logger.warn(
          { err: serializeError(error) },
          "Migration statement failed in non-production mode"
        );
      }
    }
  };

  try {
    // Enums
    await run(
      `DO $$ BEGIN CREATE TYPE role AS ENUM ('user','admin','super_admin'); EXCEPTION WHEN duplicate_object THEN null; END $$`
    );
    await run(
      `DO $$ BEGIN CREATE TYPE contact_type AS ENUM ('individual','empresa'); EXCEPTION WHEN duplicate_object THEN null; END $$`
    );
    await run(
      `DO $$ BEGIN CREATE TYPE contact_status AS ENUM ('nuevo','contactado','en_proceso','cerrado','no_interesado'); EXCEPTION WHEN duplicate_object THEN null; END $$`
    );
    await run(
      `DO $$ BEGIN CREATE TYPE appointment_type AS ENUM ('entrevista_nivel','consulta_general','empresa'); EXCEPTION WHEN duplicate_object THEN null; END $$`
    );
    await run(
      `DO $$ BEGIN CREATE TYPE appointment_status AS ENUM ('pendiente','confirmada','cancelada','completada'); EXCEPTION WHEN duplicate_object THEN null; END $$`
    );

    // Tables
    await run(`CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      "openId" TEXT NOT NULL UNIQUE,
      name TEXT,
      email TEXT,
      "loginMethod" TEXT,
      password TEXT,
      role role NOT NULL DEFAULT 'user',
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      "lastSignedIn" TIMESTAMP NOT NULL DEFAULT NOW()
    )`);

    await run(`CREATE TABLE IF NOT EXISTS contacts (
      id SERIAL PRIMARY KEY,
      "fullName" TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      age TEXT,
      "currentLevel" TEXT,
      "courseInterest" TEXT,
      message TEXT,
      "contactType" contact_type NOT NULL DEFAULT 'individual',
      "companyName" TEXT,
      "employeeCount" TEXT,
      source TEXT DEFAULT 'website',
      "utmSource" TEXT,
      "utmMedium" TEXT,
      "utmCampaign" TEXT,
      referrer TEXT,
      status contact_status NOT NULL DEFAULT 'nuevo',
      priority TEXT NOT NULL DEFAULT 'normal',
      tags TEXT,
      "nextFollowUpAt" TIMESTAMP,
      notes TEXT,
      "encryptedData" TEXT,
      "emailSent" BOOLEAN NOT NULL DEFAULT false,
      "lastContactedAt" TIMESTAMP,
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )`);

    await run(
      `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS "encryptedData" TEXT`
    );
    await run(
      `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'normal'`
    );
    await run(`ALTER TABLE contacts ADD COLUMN IF NOT EXISTS tags TEXT`);
    await run(
      `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS "nextFollowUpAt" TIMESTAMP`
    );

    await run(`CREATE TABLE IF NOT EXISTS testimonials (
      id SERIAL PRIMARY KEY,
      "authorName" TEXT NOT NULL,
      "authorRole" TEXT,
      content TEXT NOT NULL,
      rating INTEGER DEFAULT 5,
      "isActive" BOOLEAN NOT NULL DEFAULT true,
      "displayOrder" INTEGER DEFAULT 0,
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )`);

    await run(`CREATE TABLE IF NOT EXISTS chatbot_faqs (
      id SERIAL PRIMARY KEY,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      keywords TEXT,
      category TEXT,
      "isActive" BOOLEAN NOT NULL DEFAULT true,
      "displayOrder" INTEGER DEFAULT 0,
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )`);

    await run(`CREATE TABLE IF NOT EXISTS appointments (
      id SERIAL PRIMARY KEY,
      "fullName" TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      "appointmentDate" TIMESTAMP NOT NULL,
      "appointmentType" appointment_type NOT NULL DEFAULT 'entrevista_nivel',
      status appointment_status NOT NULL DEFAULT 'pendiente',
      notes TEXT,
      "googleCalendarEventId" TEXT,
      source TEXT,
      "utmSource" TEXT,
      "utmMedium" TEXT,
      "utmCampaign" TEXT,
      referrer TEXT,
      "reminderSent" BOOLEAN NOT NULL DEFAULT false,
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )`);

    await run(`CREATE TABLE IF NOT EXISTS daily_metrics (
      id SERIAL PRIMARY KEY,
      date TIMESTAMP NOT NULL UNIQUE,
      "pageViews" INTEGER NOT NULL DEFAULT 0,
      "contactSubmissions" INTEGER NOT NULL DEFAULT 0,
      "appointmentBookings" INTEGER NOT NULL DEFAULT 0,
      "chatbotInteractions" INTEGER NOT NULL DEFAULT 0,
      "whatsappClicks" INTEGER NOT NULL DEFAULT 0,
      "phoneClicks" INTEGER NOT NULL DEFAULT 0,
      "emailClicks" INTEGER NOT NULL DEFAULT 0,
      "mapClicks" INTEGER NOT NULL DEFAULT 0,
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )`);

    await run(
      `ALTER TABLE daily_metrics ADD COLUMN IF NOT EXISTS "phoneClicks" INTEGER NOT NULL DEFAULT 0`
    );
    await run(
      `ALTER TABLE daily_metrics ADD COLUMN IF NOT EXISTS "emailClicks" INTEGER NOT NULL DEFAULT 0`
    );
    await run(
      `ALTER TABLE daily_metrics ADD COLUMN IF NOT EXISTS "mapClicks" INTEGER NOT NULL DEFAULT 0`
    );

    await run(`CREATE TABLE IF NOT EXISTS performance_vitals (
      id SERIAL PRIMARY KEY,
      "metricName" TEXT NOT NULL,
      "metricValue" REAL NOT NULL,
      rating TEXT NOT NULL,
      "pagePath" TEXT NOT NULL,
      "navigationType" TEXT,
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )`);

    await run(`CREATE TABLE IF NOT EXISTS audit_logs (
      id SERIAL PRIMARY KEY,
      "userId" INTEGER REFERENCES users(id) ON DELETE SET NULL,
      action TEXT NOT NULL,
      "entityType" TEXT,
      "entityId" INTEGER,
      details TEXT,
      "ipAddress" TEXT,
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )`);

    await run(`CREATE TABLE IF NOT EXISTS gallery (
      id SERIAL PRIMARY KEY,
      url TEXT NOT NULL,
      caption TEXT,
      "displayOrder" INTEGER NOT NULL DEFAULT 0,
      "isActive" BOOLEAN NOT NULL DEFAULT true,
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )`);

    await run(`CREATE TABLE IF NOT EXISTS settings (
      id SERIAL PRIMARY KEY,
      key TEXT NOT NULL UNIQUE,
      value TEXT NOT NULL,
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )`);

    await run(`CREATE TABLE IF NOT EXISTS content_blocks (
      id SERIAL PRIMARY KEY,
      key TEXT NOT NULL UNIQUE,
      page TEXT NOT NULL,
      section TEXT NOT NULL,
      label TEXT NOT NULL,
      "defaultValue" TEXT NOT NULL,
      value TEXT,
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )`);

    await run(`CREATE TABLE IF NOT EXISTS pages_content (
      id SERIAL PRIMARY KEY,
      "pageSlug" TEXT NOT NULL,
      "componentId" TEXT NOT NULL,
      "componentType" TEXT NOT NULL,
      section TEXT NOT NULL,
      label TEXT NOT NULL,
      "parentComponentId" TEXT,
      properties JSONB NOT NULL DEFAULT '{}'::jsonb,
      "publishedProperties" JSONB NOT NULL DEFAULT '{}'::jsonb,
      "elementHierarchy" JSONB NOT NULL DEFAULT '[]'::jsonb,
      "sortOrder" INTEGER NOT NULL DEFAULT 0,
      "publishedSortOrder" INTEGER NOT NULL DEFAULT 0,
      "isVisible" BOOLEAN NOT NULL DEFAULT true,
      "publishedIsVisible" BOOLEAN NOT NULL DEFAULT true,
      "isDeleted" BOOLEAN NOT NULL DEFAULT false,
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      "updatedBy" INTEGER REFERENCES users(id) ON DELETE SET NULL,
      "publishedAt" TIMESTAMP
    )`);

    await run(`CREATE TABLE IF NOT EXISTS pages_content_versions (
      id SERIAL PRIMARY KEY,
      "pageSlug" TEXT NOT NULL,
      "componentId" TEXT NOT NULL,
      "previousProperties" JSONB NOT NULL DEFAULT '{}'::jsonb,
      "newProperties" JSONB NOT NULL DEFAULT '{}'::jsonb,
      "previousSortOrder" INTEGER,
      "newSortOrder" INTEGER,
      "previousIsVisible" BOOLEAN,
      "newIsVisible" BOOLEAN,
      "changedBy" INTEGER REFERENCES users(id) ON DELETE SET NULL,
      "changedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      "changeReason" TEXT,
      action TEXT NOT NULL DEFAULT 'update'
    )`);

    // Existing databases may predate ON DELETE SET NULL. Recreate these three
    // constraints explicitly so user deletion never destroys historical records.
    await run(
      `ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS "audit_logs_userId_fkey"`
    );
    await run(
      `ALTER TABLE audit_logs ADD CONSTRAINT "audit_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES users(id) ON DELETE SET NULL`
    );
    await run(
      `ALTER TABLE pages_content DROP CONSTRAINT IF EXISTS "pages_content_updatedBy_fkey"`
    );
    await run(
      `ALTER TABLE pages_content ADD CONSTRAINT "pages_content_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES users(id) ON DELETE SET NULL`
    );
    await run(
      `ALTER TABLE pages_content_versions DROP CONSTRAINT IF EXISTS "pages_content_versions_changedBy_fkey"`
    );
    await run(
      `ALTER TABLE pages_content_versions ADD CONSTRAINT "pages_content_versions_changedBy_fkey" FOREIGN KEY ("changedBy") REFERENCES users(id) ON DELETE SET NULL`
    );

    await run(
      `CREATE UNIQUE INDEX IF NOT EXISTS pages_content_page_component_idx ON pages_content("pageSlug", "componentId")`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS pages_content_page_order_idx ON pages_content("pageSlug", "sortOrder")`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS pages_content_published_order_idx ON pages_content("pageSlug", "publishedSortOrder")`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS pages_content_versions_component_changed_at_idx ON pages_content_versions("pageSlug", "componentId", "changedAt" DESC)`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS pages_content_versions_page_changed_at_idx ON pages_content_versions("pageSlug", "changedAt" DESC)`
    );

    await run(`CREATE TABLE IF NOT EXISTS editor_credentials (
      id SERIAL PRIMARY KEY,
      key TEXT NOT NULL UNIQUE,
      "codeHash" TEXT NOT NULL,
      algorithm TEXT NOT NULL DEFAULT 'pbkdf2-sha256',
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )`);

    await run(`CREATE TABLE IF NOT EXISTS editor_revoked_sessions (
      jti TEXT PRIMARY KEY,
      "expiresAt" TIMESTAMP NOT NULL,
      "revokedAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )`);
    await run(
      `CREATE INDEX IF NOT EXISTS editor_revoked_sessions_expires_at_idx ON editor_revoked_sessions("expiresAt")`
    );

    await run(`CREATE TABLE IF NOT EXISTS editor_rate_limits (
      key TEXT PRIMARY KEY,
      failures INTEGER NOT NULL DEFAULT 0,
      "firstFailureAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      "lockedUntil" TIMESTAMP,
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )`);

    await run(
      `CREATE INDEX IF NOT EXISTS performance_vitals_metric_page_idx ON performance_vitals ("metricName", "pagePath")`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS performance_vitals_created_at_idx ON performance_vitals ("createdAt")`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(status)`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS contacts_status_created_at_idx ON contacts(status, "createdAt" DESC)`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS contacts_type_created_at_idx ON contacts("contactType", "createdAt" DESC)`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS contacts_email_idx ON contacts(email)`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS contacts_next_follow_up_idx ON contacts("nextFollowUpAt") WHERE "nextFollowUpAt" IS NOT NULL`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS idx_contacts_contact_type ON contacts("contactType")`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS idx_contacts_created_at ON contacts("createdAt" DESC)`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS idx_contacts_email_sent ON contacts("emailSent") WHERE "emailSent" IS FALSE`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments("appointmentDate")`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status)`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS appointments_status_date_idx ON appointments(status, "appointmentDate")`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS appointments_source_created_at_idx ON appointments(source, "createdAt" DESC)`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS idx_testimonials_active ON testimonials("isActive") WHERE "isActive" = true`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS idx_testimonials_order ON testimonials("displayOrder")`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS idx_gallery_active ON gallery("isActive") WHERE "isActive" = true`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS idx_gallery_order ON gallery("displayOrder")`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs("userId")`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs("createdAt" DESC)`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS audit_logs_user_created_at_idx ON audit_logs("userId", "createdAt" DESC)`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS audit_logs_entity_created_at_idx ON audit_logs("entityType", "entityId", "createdAt" DESC)`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS idx_chatbot_faqs_active ON chatbot_faqs("isActive") WHERE "isActive" = true`
    );
    await run(
      `CREATE INDEX IF NOT EXISTS idx_daily_metrics_date ON daily_metrics(date)`
    );
    await run(`CREATE INDEX IF NOT EXISTS users_email_idx ON users(email)`);
    await run(`DROP INDEX IF EXISTS users_email_unique_idx`);
    await run(
      `CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique_idx ON users (LOWER(email)) WHERE email IS NOT NULL`
    );

    await seedDefaultPageContent();
    logger.info("PostgreSQL migrations completed");
  } finally {
    if (migrationClient) await migrationClient.end({ timeout: 5 });
  }
}

// ==================== USERS ====================

export async function getUserByOpenId(openId: string) {
  return runQuery(async db => {
    const results = await db
      .select()
      .from(users)
      .where(eq(users.openId, openId))
      .limit(1);
    return results[0] || null;
  });
}

export async function getUserByEmail(email: string) {
  const normalizedEmail = normalizeUserEmail(email);
  return runQuery(async db => {
    const results = await db
      .select()
      .from(users)
      .where(sql`LOWER(${users.email}) = ${normalizedEmail}`)
      .limit(1);
    return results[0] || null;
  });
}

export async function createUser(user: InsertUser) {
  const values = user.email
    ? { ...user, email: normalizeUserEmail(user.email) }
    : user;
  return runQuery(async db => {
    const results = await db.insert(users).values(values).returning();
    return results[0];
  });
}

export async function updateUser(id: number, user: Partial<InsertUser>) {
  const values =
    typeof user.email === "string"
      ? { ...user, email: normalizeUserEmail(user.email) }
      : user;
  return runQuery(async db => {
    const results = await db
      .update(users)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return results[0];
  });
}

export async function getAllUsers() {
  return runQuery(async db => {
    return db.select().from(users).orderBy(desc(users.createdAt));
  });
}

export async function deleteUser(id: number) {
  return runQuery(async db => {
    await db.transaction(async tx => {
      // Keep this explicit for installations that have not yet run the FK
      // migration. It also makes user deletion safe during rolling deploys.
      await tx
        .update(auditLogs)
        .set({ userId: null })
        .where(eq(auditLogs.userId, id));
      await tx
        .update(pagesContent)
        .set({ updatedBy: null })
        .where(eq(pagesContent.updatedBy, id));
      await tx
        .update(pagesContentVersions)
        .set({ changedBy: null })
        .where(eq(pagesContentVersions.changedBy, id));
      await tx.delete(users).where(eq(users.id, id));
    });
  });
}

// ==================== CONTACTS ====================

async function hydrateContact(
  contact: Contact | undefined | null
): Promise<Contact | null | undefined> {
  if (!contact) return contact;
  const decrypted = await decryptJson(contact.encryptedData);
  const result = { ...contact } as Contact;
  for (const field of CONTACT_SENSITIVE_FIELDS) {
    const encryptedValue = decrypted[field];
    if (encryptedValue !== undefined) {
      (result as Record<string, unknown>)[field] = encryptedValue;
    } else if (contact.encryptedData) {
      // Do not expose ciphertext as if it were user data when a key is unavailable.
      (result as Record<string, unknown>)[field] = null;
    }
  }
  return result;
}

async function hydrateContacts(rows: Contact[]) {
  return Promise.all(rows.map(contact => hydrateContact(contact) as Promise<Contact>));
}

export async function createContact(contact: InsertContact) {
  const { clear, sensitive } = splitContactSensitiveData(contact);
  const encryptedData = await encryptJson(sensitive);
  const values = (
    encryptedData ? { ...clear, encryptedData } : { ...clear, ...sensitive }
  ) as InsertContact;

  return runQuery(async db => {
    const results = await db.insert(contacts).values(values).returning();
    return hydrateContact(results[0]);
  });
}

export async function getAllContacts(
  filters?: {
    status?: Contact["status"];
    contactType?: Contact["contactType"];
    search?: string;
  },
  pagination?: {
    page: number;
    limit: number;
    sortBy?: ContactListSortBy;
    sortDirection?: ContactListSortDirection;
  }
) {
  return runQuery(async db => {
    const conditions: SQL[] = [];
    if (filters?.status) conditions.push(eq(contacts.status, filters.status));
    if (filters?.contactType) {
      conditions.push(eq(contacts.contactType, filters.contactType));
    }
    if (filters?.search?.trim()) {
      const searchTerm = `%${filters.search.trim().toLowerCase()}%`;
      conditions.push(
        sql`(LOWER(${contacts.fullName}) LIKE ${searchTerm} OR LOWER(${contacts.email}) LIKE ${searchTerm} OR LOWER(COALESCE(${contacts.phone}, '')) LIKE ${searchTerm} OR LOWER(COALESCE(${contacts.companyName}, '')) LIKE ${searchTerm} OR LOWER(COALESCE(${contacts.tags}, '')) LIKE ${searchTerm})`
      );
    }

    let query = db.select().from(contacts);
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query;
    }

    const sortBy = pagination?.sortBy ?? "createdAt";
    const sortDirection = pagination?.sortDirection ?? "desc";
    const sortColumn =
      sortBy === "fullName"
        ? contacts.fullName
        : sortBy === "status"
          ? contacts.status
          : contacts.createdAt;
    const orderExpression =
      sortDirection === "asc" ? asc(sortColumn) : desc(sortColumn);
    query = query.orderBy(orderExpression) as typeof query;

    if (pagination) {
      const limit = Math.min(Math.max(Math.trunc(pagination.limit), 1), 5_000);
      const offset = Math.max((Math.trunc(pagination.page) - 1) * limit, 0);
      query = query.limit(limit).offset(offset) as typeof query;
    }

    const results = await query;
    return hydrateContacts(results);
  });
}

export async function exportContacts(filters?: {
  status?: Contact["status"];
  contactType?: Contact["contactType"];
  search?: string;
}) {
  return getAllContacts(filters, {
    page: 1,
    limit: 5_000,
    sortBy: "createdAt",
    sortDirection: "desc",
  });
}

export async function getContactsCount(filters?: {
  status?: Contact["status"];
  contactType?: Contact["contactType"];
  search?: string;
}) {
  return runQuery(async db => {
    const conditions: SQL[] = [];

    if (filters?.status) conditions.push(eq(contacts.status, filters.status));
    if (filters?.contactType) {
      conditions.push(eq(contacts.contactType, filters.contactType));
    }
    if (filters?.search?.trim()) {
      const searchTerm = `%${filters.search.trim().toLowerCase()}%`;
      conditions.push(
        sql`(LOWER(${contacts.fullName}) LIKE ${searchTerm} OR LOWER(${contacts.email}) LIKE ${searchTerm} OR LOWER(COALESCE(${contacts.phone}, '')) LIKE ${searchTerm} OR LOWER(COALESCE(${contacts.companyName}, '')) LIKE ${searchTerm} OR LOWER(COALESCE(${contacts.tags}, '')) LIKE ${searchTerm})`
      );
    }

    const result = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(contacts)
      .where(conditions.length > 0 ? and(...conditions) : undefined);
    return Number(result[0]?.count ?? 0);
  });
}

export async function getContactStats() {
  return runQuery(async db => {
    const results = await db
      .select({
        status: contacts.status,
        count: sql<number>`count(*)::int`,
      })
      .from(contacts)
      .groupBy(contacts.status);

    const stats = {
      total: 0,
      nuevo: 0,
      contactado: 0,
      en_proceso: 0,
      cerrado: 0,
      no_interesado: 0,
    };

    for (const row of results) {
      const count = Number(row.count);
      stats.total += count;
      if (row.status && row.status in stats) {
        stats[row.status as keyof typeof stats] += count;
      }
    }

    return stats;
  });
}

export async function updateContactStatus(
  id: number,
  status: Contact["status"],
  notes?: string
) {
  return runQuery(async db => {
    const contactedAt =
      status === "contactado" || status === "en_proceso"
        ? new Date()
        : undefined;
    const results = await db
      .update(contacts)
      .set({
        status,
        notes,
        ...(contactedAt ? { lastContactedAt: contactedAt } : {}),
        updatedAt: new Date(),
      })
      .where(eq(contacts.id, id))
      .returning();
    return results[0];
  });
}

export async function markContactEmailSent(id: number) {
  return runQuery(async db => {
    await db
      .update(contacts)
      .set({
        emailSent: true,
        lastContactedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(contacts.id, id));
  });
}

export async function getContactById(id: number) {
  return runQuery(async db => {
    const results = await db
      .select()
      .from(contacts)
      .where(eq(contacts.id, id))
      .limit(1);
    return hydrateContact(results[0] || null);
  });
}

export async function updateContact(id: number, data: Partial<InsertContact>) {
  const { clear, sensitive } = splitContactSensitiveData(data);
  const hasSensitiveUpdates = CONTACT_SENSITIVE_FIELDS.some(
    field => field in sensitive
  );

  return runQuery(async db => {
    let encryptedData: string | null | undefined;
    if (hasSensitiveUpdates) {
      const existing = await db
        .select()
        .from(contacts)
        .where(eq(contacts.id, id))
        .limit(1);
      const current = existing[0];

      if (current?.encryptedData && !isFieldEncryptionConfigured()) {
        throw new Error(
          "Sensitive contact data cannot be updated while DATA_ENCRYPTION_KEY is unavailable"
        );
      }

      const decryptedSensitive = await decryptJson(current?.encryptedData);
      if (
        current?.encryptedData &&
        Object.keys(decryptedSensitive).length === 0
      ) {
        throw new Error(
          "Sensitive contact data could not be decrypted; refusing to overwrite it"
        );
      }

      const legacySensitive = current
        ? Object.fromEntries(
            CONTACT_SENSITIVE_FIELDS.flatMap(field => {
              const value = current[field];
              return value == null ? [] : [[field, value]];
            })
          )
        : {};
      const mergedSensitive = {
        ...legacySensitive,
        ...decryptedSensitive,
        ...sensitive,
      };
      encryptedData = await encryptJson(mergedSensitive);
    }

    const values = (
      hasSensitiveUpdates && encryptedData
        ? {
            ...clear,
            encryptedData,
            ...Object.fromEntries(
              CONTACT_SENSITIVE_FIELDS.map(field => [field, null])
            ),
          }
        : {
            ...clear,
            ...(hasSensitiveUpdates ? sensitive : {}),
          }
    ) as Partial<InsertContact>;
    values.updatedAt = new Date();
    const results = await db
      .update(contacts)
      .set(values)
      .where(eq(contacts.id, id))
      .returning();
    return hydrateContact(results[0]);
  });
}

export async function getContact(id: number) {
  return getContactById(id);
}

export async function deleteContact(id: number) {
  return runQuery(async db => {
    await db.delete(contacts).where(eq(contacts.id, id));
  });
}

// ==================== TESTIMONIALS ====================

export async function getAllTestimonials(onlyActive = true) {
  return runQuery(async db => {
    const query = db.select().from(testimonials);
    if (onlyActive) {
      return query
        .where(eq(testimonials.isActive, true))
        .orderBy(testimonials.displayOrder);
    }
    return query.orderBy(desc(testimonials.createdAt));
  });
}

export async function createTestimonial(testimonial: InsertTestimonial) {
  return runQuery(async db => {
    const results = await db
      .insert(testimonials)
      .values(testimonial)
      .returning();
    return results[0];
  });
}

export async function updateTestimonial(
  id: number,
  testimonial: Partial<InsertTestimonial>
) {
  return runQuery(async db => {
    const results = await db
      .update(testimonials)
      .set({ ...testimonial, updatedAt: new Date() })
      .where(eq(testimonials.id, id))
      .returning();
    return results[0];
  });
}

export async function deleteTestimonial(id: number) {
  return runQuery(async db => {
    await db.delete(testimonials).where(eq(testimonials.id, id));
  });
}

export async function getActiveTestimonials() {
  return getAllTestimonials(true);
}

// ==================== CHATBOT FAQS ====================

export async function getAllChatbotFaqs(onlyActive = true) {
  return runQuery(async db => {
    const query = db.select().from(chatbotFaqs);
    if (onlyActive) {
      return query
        .where(eq(chatbotFaqs.isActive, true))
        .orderBy(chatbotFaqs.displayOrder);
    }
    return query.orderBy(desc(chatbotFaqs.createdAt));
  });
}

export async function createChatbotFaq(faq: InsertChatbotFaq) {
  return runQuery(async db => {
    const results = await db.insert(chatbotFaqs).values(faq).returning();
    return results[0];
  });
}

export async function updateChatbotFaq(
  id: number,
  faq: Partial<InsertChatbotFaq>
) {
  return runQuery(async db => {
    const results = await db
      .update(chatbotFaqs)
      .set({ ...faq, updatedAt: new Date() })
      .where(eq(chatbotFaqs.id, id))
      .returning();
    return results[0];
  });
}

export async function deleteChatbotFaq(id: number) {
  return runQuery(async db => {
    await db.delete(chatbotFaqs).where(eq(chatbotFaqs.id, id));
  });
}

export async function getActiveFaqs() {
  return getAllChatbotFaqs(true);
}

export async function getAllFaqs() {
  return getAllChatbotFaqs(false);
}

export async function createFaq(faq: InsertChatbotFaq) {
  return createChatbotFaq(faq);
}

export async function updateFaq(id: number, faq: Partial<InsertChatbotFaq>) {
  return updateChatbotFaq(id, faq);
}

export async function deleteFaq(id: number) {
  return deleteChatbotFaq(id);
}

// ==================== APPOINTMENTS ====================

export async function createAppointment(appointment: InsertAppointment) {
  return runQuery(async db => {
    const results = await db
      .insert(appointments)
      .values(appointment)
      .returning();
    return results[0];
  });
}

export async function getAllAppointments() {
  return runQuery(async db => {
    return db
      .select()
      .from(appointments)
      .orderBy(desc(appointments.appointmentDate));
  });
}

export async function updateAppointmentStatus(
  id: number,
  status: Appointment["status"]
) {
  return runQuery(async db => {
    const results = await db
      .update(appointments)
      .set({ status, updatedAt: new Date() })
      .where(eq(appointments.id, id))
      .returning();
    return results[0];
  });
}

export async function getPendingReminders() {
  return runQuery(async db => {
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    return db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.status, "confirmada"),
          eq(appointments.reminderSent, false),
          gte(appointments.appointmentDate, now),
          lt(appointments.appointmentDate, tomorrow)
        )
      );
  });
}

export async function markReminderSent(id: number) {
  return runQuery(async db => {
    await db
      .update(appointments)
      .set({ reminderSent: true, updatedAt: new Date() })
      .where(eq(appointments.id, id));
  });
}

export async function getAppointmentById(id: number) {
  return runQuery(async db => {
    const results = await db
      .select()
      .from(appointments)
      .where(eq(appointments.id, id))
      .limit(1);
    return results[0] || null;
  });
}

export async function updateAppointment(
  id: number,
  data: Partial<InsertAppointment>
) {
  return runQuery(async db => {
    const results = await db
      .update(appointments)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(appointments.id, id))
      .returning();
    return results[0];
  });
}

export async function deleteAppointment(id: number) {
  return runQuery(async db => {
    await db.delete(appointments).where(eq(appointments.id, id));
  });
}

export async function checkAppointmentAvailability(date: Date) {
  return runQuery(async db => {
    const start = new Date(date);
    start.setUTCMinutes(0, 0, 0);
    const end = new Date(start.getTime() + 60 * 60 * 1000);

    const results = await db
      .select({ id: appointments.id })
      .from(appointments)
      .where(
        and(
          gte(appointments.appointmentDate, start),
          lt(appointments.appointmentDate, end),
          ne(appointments.status, "cancelada")
        )
      )
      .limit(1);
    return results.length === 0;
  });
}

// ==================== METRICS ====================

export async function trackMetric(
  type: keyof Omit<DailyMetric, "id" | "date" | "updatedAt">
) {
  return runQuery(async db => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const metricColumn = dailyMetrics[type];

    await db
      .insert(dailyMetrics)
      .values({
        date: today,
        [type]: 1,
      })
      .onConflictDoUpdate({
        target: dailyMetrics.date,
        set: {
          [type]: sql`${metricColumn} + 1`,
          updatedAt: new Date(),
        },
      });
  });
}

export async function getMetrics(days = 30) {
  return runQuery(async db => {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    return db
      .select()
      .from(dailyMetrics)
      .where(gte(dailyMetrics.date, startDate))
      .orderBy(desc(dailyMetrics.date));
  });
}

export async function getRecentMetrics(days = 30) {
  return getMetrics(days);
}

export async function getContactInsights(days = 30) {
  const safeDays = Math.min(Math.max(Math.trunc(days), 1), 90);
  return runQuery(async db => {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - safeDays);
    startDate.setHours(0, 0, 0, 0);

    const rows = await hydrateContacts(
      await db
        .select()
        .from(contacts)
        .where(gte(contacts.createdAt, startDate))
        .orderBy(desc(contacts.createdAt))
    );

    const sourceCounts = new Map<string, number>();
    const courseCounts = new Map<string, number>();
    const hourCounts = new Map<number, number>();

    for (const contact of rows) {
      const source =
        String(contact.source || "Sitio web").trim() || "Sitio web";
      const course =
        String(contact.courseInterest || "Sin especificar").trim() ||
        "Sin especificar";
      const createdAt = contact.createdAt ? new Date(contact.createdAt) : null;
      const hour =
        createdAt && Number.isFinite(createdAt.getTime())
          ? createdAt.getHours()
          : 0;

      sourceCounts.set(source, (sourceCounts.get(source) || 0) + 1);
      courseCounts.set(course, (courseCounts.get(course) || 0) + 1);
      hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1);
    }

    const sortCounts = <T extends string | number>(entries: [T, number][]) =>
      entries
        .sort((a, b) => b[1] - a[1])
        .map(([label, count]) => ({ label: String(label), count }));

    return {
      total: rows.length,
      bySource: sortCounts([...sourceCounts.entries()]).slice(0, 6),
      byCourse: sortCounts([...courseCounts.entries()]).slice(0, 6),
      byHour: [...hourCounts.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([hour, count]) => ({
          hour,
          label: `${String(hour).padStart(2, "0")}:00`,
          count,
        })),
    };
  });
}

// ==================== PERFORMANCE VITALS ====================

export type PerformanceVitalSummary = {
  metricName: string;
  pagePath: string;
  samples: number;
  average: number;
  p75: number;
  p95: number;
  goodSamples: number;
  needsImprovementSamples: number;
  poorSamples: number;
};

export type PerformanceVitalTrend = {
  day: string;
  metricName: string;
  samples: number;
  average: number;
  p75: number;
};

export async function recordPerformanceVital(vital: InsertPerformanceVital) {
  return runQuery(async db => {
    await db.insert(performanceVitals).values(vital);
  });
}

export async function getPerformanceVitalSummary(
  days = 30
): Promise<PerformanceVitalSummary[]> {
  const safeDays = Math.min(Math.max(Math.trunc(days), 1), 90);
  return runQuery(async db => {
    const result = await db.execute(sql`
      SELECT
        "metricName",
        "pagePath",
        COUNT(*)::int AS "samples",
        ROUND(AVG("metricValue")::numeric, 2)::float AS "average",
        ROUND(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY "metricValue")::numeric, 2)::float AS "p75",
        ROUND(PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY "metricValue")::numeric, 2)::float AS "p95",
        COUNT(*) FILTER (WHERE rating = 'good')::int AS "goodSamples",
        COUNT(*) FILTER (WHERE rating = 'needs-improvement')::int AS "needsImprovementSamples",
        COUNT(*) FILTER (WHERE rating = 'poor')::int AS "poorSamples"
      FROM performance_vitals
      WHERE "createdAt" >= NOW() - ${safeDays} * INTERVAL '1 day'
      GROUP BY "metricName", "pagePath"
      ORDER BY "pagePath", "metricName"
    `);
    return result as unknown as PerformanceVitalSummary[];
  });
}

export async function getPerformanceVitalTrend(
  days = 30
): Promise<PerformanceVitalTrend[]> {
  const safeDays = Math.min(Math.max(Math.trunc(days), 1), 90);
  return runQuery(async db => {
    const result = await db.execute(sql`
      SELECT
        TO_CHAR(DATE_TRUNC('day', "createdAt"), 'YYYY-MM-DD') AS day,
        "metricName",
        COUNT(*)::int AS samples,
        ROUND(AVG("metricValue")::numeric, 2)::float AS average,
        ROUND(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY "metricValue")::numeric, 2)::float AS p75
      FROM performance_vitals
      WHERE "createdAt" >= NOW() - ${safeDays} * INTERVAL '1 day'
      GROUP BY DATE_TRUNC('day', "createdAt"), "metricName"
      ORDER BY day, "metricName"
    `);
    return result as unknown as PerformanceVitalTrend[];
  });
}

// ==================== AUDIT LOGS ====================

export async function createAuditLog(log: InsertAuditLog) {
  return runQuery(async db => {
    await db.insert(auditLogs).values(log);
  });
}

export async function getAuditLogs(limit = 100) {
  return runQuery(async db => {
    return db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(Math.min(Math.max(Math.trunc(limit), 1), 200));
  });
}

// ==================== GALLERY ====================

export async function getAllGalleryImages(onlyActive = true) {
  return runQuery(async db => {
    const query = db.select().from(gallery);
    if (onlyActive) {
      return query
        .where(eq(gallery.isActive, true))
        .orderBy(gallery.displayOrder);
    }
    return query.orderBy(desc(gallery.createdAt));
  });
}

export async function createGalleryImage(image: InsertGalleryImage) {
  return runQuery(async db => {
    const results = await db.insert(gallery).values(image).returning();
    return results[0];
  });
}

export async function updateGalleryImage(
  id: number,
  image: Partial<InsertGalleryImage>
) {
  return runQuery(async db => {
    const results = await db
      .update(gallery)
      .set({ ...image, updatedAt: new Date() })
      .where(eq(gallery.id, id))
      .returning();
    return results[0];
  });
}

export async function deleteGalleryImage(id: number) {
  return runQuery(async db => {
    await db.delete(gallery).where(eq(gallery.id, id));
  });
}

export async function getActiveGalleryImages() {
  return getAllGalleryImages(true);
}

// ==================== SETTINGS ====================

const DEFAULT_SETTINGS: Record<string, string> = {
  feature_chatbot: "true",
  feature_inscriptions: "true",
  site_phone: "15 3070-7350",
  site_email: "swindoncollege2@gmail.com",
  site_address: "Carapachay, Buenos Aires, Argentina",
  site_hours: "Lunes a Viernes: 9:00 - 21:00 | Sábados: 9:00 - 13:00",
  site_latitude: "-34.5247",
  site_longitude: "-58.5256",
  google_admin_email: "",
  admin_email: "",
};

export async function getSetting(key: string) {
  const cacheKey = redisKey("setting", key);
  const cached = await redisGet(cacheKey);
  if (cached !== null) return cached;

  if (
    ENV.isTest &&
    usesLocalPostgres(ENV.databaseUrl) &&
    DEFAULT_SETTINGS[key] !== undefined
  ) {
    return DEFAULT_SETTINGS[key];
  }

  try {
    const value = await runQuery(async db => {
      const results = await db
        .select()
        .from(settings)
        .where(eq(settings.key, key))
        .limit(1);
      return results[0]?.value ?? DEFAULT_SETTINGS[key] ?? null;
    });
    if (value !== null) await redisSet(cacheKey, value, 60);
    return value;
  } catch (error) {
    logger.warn(
      { err: serializeError(error), setting: key },
      "Using fallback setting value"
    );
    return DEFAULT_SETTINGS[key] ?? null;
  }
}

export async function getAllSettings() {
  try {
    return await runQuery(async db => {
      const persisted = await db.select().from(settings);
      const persistedByKey = new Map(
        persisted.map(setting => [setting.key, setting])
      );
      const result = Object.entries(DEFAULT_SETTINGS).map(([key, value]) => {
        const existing = persistedByKey.get(key);
        return (
          existing ?? {
            id: 0,
            key,
            value,
            updatedAt: new Date(0),
          }
        );
      });

      for (const setting of persisted) {
        if (!(setting.key in DEFAULT_SETTINGS)) result.push(setting);
      }

      await Promise.all(
        result.map(setting =>
          redisSet(redisKey("setting", setting.key), setting.value, 60)
        )
      );
      return result;
    });
  } catch (error) {
    logger.warn({ err: serializeError(error) }, "Using fallback settings");
    return Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({
      id: 0,
      key,
      value,
      updatedAt: new Date(0),
    }));
  }
}

export async function updateSetting(key: string, value: string) {
  return runQuery(async db => {
    const now = new Date();
    await db
      .insert(settings)
      .values({ key, value, updatedAt: now })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value, updatedAt: now },
      });
    await redisDelete(redisKey("setting", key));
    await redisSet(redisKey("setting", key), value, 60);
  });
}

export async function setSetting(key: string, value: string) {
  return updateSetting(key, value);
}

export async function setSettingsBulk(
  updates: { key: string; value: string }[]
) {
  return runQuery(async db => {
    await db.transaction(async tx => {
      for (const update of updates) {
        const now = new Date();
        await tx
          .insert(settings)
          .values({ key: update.key, value: update.value, updatedAt: now })
          .onConflictDoUpdate({
            target: settings.key,
            set: { value: update.value, updatedAt: now },
          });
      }
    });

    await Promise.all(
      updates.flatMap(update => [
        redisDelete(redisKey("setting", update.key)),
        redisSet(redisKey("setting", update.key), update.value, 60),
      ])
    );
  });
}

// ==================== CONTENT BLOCKS ====================

export async function getContentBlocksByPage(page: string) {
  return runQuery(async db => {
    return db.select().from(contentBlocks).where(eq(contentBlocks.page, page));
  });
}

export async function getAllContentBlocks() {
  return runQuery(async db => {
    return db
      .select()
      .from(contentBlocks)
      .orderBy(contentBlocks.page, contentBlocks.section);
  });
}

export async function updateContentBlock(key: string, value: string) {
  return runQuery(async db => {
    const now = new Date();
    await db
      .insert(contentBlocks)
      .values({
        key,
        value,
        page: "general",
        section: "custom",
        label: key,
        defaultValue: value,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: contentBlocks.key,
        set: { value, updatedAt: now },
      });
  });
}

export async function bulkUpdateContentBlocks(
  updates: { key: string; value: string }[]
) {
  return runQuery(async db => {
    await db.transaction(async tx => {
      for (const update of updates) {
        const now = new Date();
        await tx
          .insert(contentBlocks)
          .values({
            key: update.key,
            value: update.value,
            page: "general",
            section: "custom",
            label: update.key,
            defaultValue: update.value,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: contentBlocks.key,
            set: { value: update.value, updatedAt: now },
          });
      }
    });
  });
}

export async function getContentBlockByKey(key: string) {
  return runQuery(async db => {
    const results = await db
      .select()
      .from(contentBlocks)
      .where(eq(contentBlocks.key, key))
      .limit(1);
    return results[0] || null;
  });
}

export async function resetContentBlock(key: string) {
  return runQuery(async db => {
    const rows = await db
      .select({ defaultValue: contentBlocks.defaultValue })
      .from(contentBlocks)
      .where(eq(contentBlocks.key, key))
      .limit(1);
    const block = rows[0];
    if (!block) return;

    await db
      .update(contentBlocks)
      .set({ value: block.defaultValue, updatedAt: new Date() })
      .where(eq(contentBlocks.key, key));
  });
}

// ==================== VISUAL PAGE EDITOR ====================

function clonePageProperties(properties: PageComponentProperties) {
  return JSON.parse(JSON.stringify(properties)) as PageComponentProperties;
}

function pageCacheKey(pageSlug: PageSlug) {
  return redisKey("page-content", pageSlug, "published");
}

async function prunePageVersions(
  db: any,
  pageSlug: PageSlug,
  componentId: string
) {
  const versions = await db
    .select({ id: pagesContentVersions.id })
    .from(pagesContentVersions)
    .where(
      and(
        eq(pagesContentVersions.pageSlug, pageSlug),
        eq(pagesContentVersions.componentId, componentId)
      )
    )
    .orderBy(
      desc(pagesContentVersions.changedAt),
      desc(pagesContentVersions.id)
    );
  const staleIds = versions
    .slice(50)
    .map((version: { id: number }) => version.id);
  if (staleIds.length > 0) {
    await db
      .delete(pagesContentVersions)
      .where(inArray(pagesContentVersions.id, staleIds));
  }
}

export async function seedDefaultPageContent() {
  return runQuery(async db => {
    for (const seed of PAGE_COMPONENT_SEEDS) {
      const properties = sanitizePageComponentProperties(
        seed.componentType,
        seed.properties
      );
      await db
        .insert(pagesContent)
        .values({
          pageSlug: seed.pageSlug,
          componentId: seed.componentId,
          componentType: seed.componentType,
          section: seed.section,
          label: seed.label,
          properties,
          publishedProperties: clonePageProperties(properties),
          elementHierarchy: [],
          sortOrder: seed.sortOrder,
          publishedSortOrder: seed.sortOrder,
          isVisible: true,
          publishedIsVisible: true,
        })
        .onConflictDoNothing();
    }
  });
}

export async function getPageContent(pageSlug: PageSlug) {
  return runQuery(async db =>
    db
      .select()
      .from(pagesContent)
      .where(
        and(
          eq(pagesContent.pageSlug, pageSlug),
          eq(pagesContent.isDeleted, false)
        )
      )
      .orderBy(asc(pagesContent.sortOrder), asc(pagesContent.id))
  );
}

export async function getPublishedPageContent(pageSlug: PageSlug) {
  try {
    const cached = await redisGet(pageCacheKey(pageSlug));
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch {
        await redisDelete(pageCacheKey(pageSlug));
      }
    }

    const content = await runQuery(async db =>
      db
        .select({
          componentId: pagesContent.componentId,
          componentType: pagesContent.componentType,
          section: pagesContent.section,
          label: pagesContent.label,
          sortOrder: pagesContent.publishedSortOrder,
          properties: pagesContent.publishedProperties,
          isVisible: pagesContent.publishedIsVisible,
        })
        .from(pagesContent)
        .where(
          and(
            eq(pagesContent.pageSlug, pageSlug),
            eq(pagesContent.isDeleted, false)
          )
        )
        .orderBy(asc(pagesContent.publishedSortOrder), asc(pagesContent.id))
    );

    await redisSet(pageCacheKey(pageSlug), JSON.stringify(content), 300);
    return content;
  } catch (error) {
    logger.warn(
      { err: serializeError(error), pageSlug },
      "Using fallback page content"
    );
    return [];
  }
}

export async function getPageContentById(
  pageSlug: PageSlug,
  componentId: string
) {
  return runQuery(async db => {
    const rows = await db
      .select()
      .from(pagesContent)
      .where(
        and(
          eq(pagesContent.pageSlug, pageSlug),
          eq(pagesContent.componentId, componentId)
        )
      )
      .limit(1);
    return rows[0] ?? null;
  });
}

export async function updatePageComponent(
  pageSlug: PageSlug,
  componentId: string,
  properties: unknown,
  changedBy: number | null,
  changeReason = "Edición desde el Live Editor",
  isVisible?: boolean
) {
  return runQuery(async db =>
    db.transaction(async tx => {
      const rows = await tx
        .select()
        .from(pagesContent)
        .where(
          and(
            eq(pagesContent.pageSlug, pageSlug),
            eq(pagesContent.componentId, componentId),
            eq(pagesContent.isDeleted, false)
          )
        )
        .limit(1);
      const existing = rows[0];
      if (!existing) return null;

      const nextProperties = sanitizePageComponentProperties(
        existing.componentType as PageComponentType,
        properties
      );
      const nextVisible = isVisible ?? existing.isVisible;
      const changed =
        JSON.stringify(existing.properties) !==
          JSON.stringify(nextProperties) || existing.isVisible !== nextVisible;
      if (!changed) return existing;

      await tx.insert(pagesContentVersions).values({
        pageSlug,
        componentId,
        previousProperties: clonePageProperties(existing.properties),
        newProperties: clonePageProperties(nextProperties),
        previousSortOrder: existing.sortOrder,
        newSortOrder: existing.sortOrder,
        previousIsVisible: existing.isVisible,
        newIsVisible: nextVisible,
        changedBy,
        changeReason: changeReason.slice(0, 200),
        action: "update",
      });
      await tx
        .update(pagesContent)
        .set({
          properties: nextProperties,
          isVisible: nextVisible,
          updatedAt: new Date(),
          updatedBy: changedBy,
        })
        .where(eq(pagesContent.id, existing.id));
      await prunePageVersions(tx, pageSlug, componentId);

      return {
        ...existing,
        properties: nextProperties,
        isVisible: nextVisible,
        updatedAt: new Date(),
        updatedBy: changedBy,
      };
    })
  );
}

export async function reorderPageComponents(
  pageSlug: PageSlug,
  orders: Array<{ componentId: string; newOrder: number }>,
  changedBy: number | null
) {
  return runQuery(async db =>
    db.transaction(async tx => {
      const requestedOrders = new Map(
        orders.map(order => [order.componentId, order.newOrder])
      );
      const rows = await tx
        .select()
        .from(pagesContent)
        .where(
          and(
            eq(pagesContent.pageSlug, pageSlug),
            eq(pagesContent.isDeleted, false)
          )
        );
      for (const row of rows) {
        const newOrder = requestedOrders.get(row.componentId);
        if (newOrder === undefined || newOrder === row.sortOrder) continue;
        await tx.insert(pagesContentVersions).values({
          pageSlug,
          componentId: row.componentId,
          previousProperties: clonePageProperties(row.properties),
          newProperties: clonePageProperties(row.properties),
          previousSortOrder: row.sortOrder,
          newSortOrder: newOrder,
          previousIsVisible: row.isVisible,
          newIsVisible: row.isVisible,
          changedBy,
          changeReason: "Reordenamiento desde el Live Editor",
          action: "reorder",
        });
        await tx
          .update(pagesContent)
          .set({
            sortOrder: newOrder,
            updatedAt: new Date(),
            updatedBy: changedBy,
          })
          .where(eq(pagesContent.id, row.id));
        await prunePageVersions(tx, pageSlug, row.componentId);
      }
      return true;
    })
  );
}

export async function duplicatePageComponent(
  pageSlug: PageSlug,
  componentId: string,
  changedBy: number | null
) {
  return runQuery(async db =>
    db.transaction(async tx => {
      const existingRows = await tx
        .select()
        .from(pagesContent)
        .where(
          and(
            eq(pagesContent.pageSlug, pageSlug),
            eq(pagesContent.componentId, componentId)
          )
        )
        .limit(1);
      const existing = existingRows[0];
      if (!existing) return null;
      const id = `${componentId}.copy-${globalThis.crypto.randomUUID().slice(0, 8)}`;
      const [created] = await tx
        .insert(pagesContent)
        .values({
          pageSlug,
          componentId: id,
          componentType: existing.componentType,
          section: existing.section,
          label: `${existing.label} (copia)`,
          parentComponentId: existing.parentComponentId,
          properties: clonePageProperties(existing.properties),
          publishedProperties: clonePageProperties(
            existing.publishedProperties
          ),
          elementHierarchy: [...existing.elementHierarchy],
          sortOrder: existing.sortOrder + 1,
          publishedSortOrder: existing.publishedSortOrder + 1,
          isVisible: true,
          publishedIsVisible: false,
          updatedBy: changedBy,
        })
        .returning();
      return created ?? null;
    })
  );
}

export async function deletePageComponent(
  pageSlug: PageSlug,
  componentId: string,
  changedBy: number | null
) {
  return runQuery(async db =>
    db.transaction(async tx => {
      const rows = await tx
        .select()
        .from(pagesContent)
        .where(
          and(
            eq(pagesContent.pageSlug, pageSlug),
            eq(pagesContent.componentId, componentId)
          )
        )
        .limit(1);
      const existing = rows[0];
      if (!existing || existing.isDeleted) return existing ?? null;
      await tx.insert(pagesContentVersions).values({
        pageSlug,
        componentId,
        previousProperties: clonePageProperties(existing.properties),
        newProperties: clonePageProperties(existing.properties),
        previousSortOrder: existing.sortOrder,
        newSortOrder: existing.sortOrder,
        previousIsVisible: existing.isVisible,
        newIsVisible: false,
        changedBy,
        changeReason: "Eliminación lógica desde el Live Editor",
        action: "delete",
      });
      const [deleted] = await tx
        .update(pagesContent)
        .set({
          isDeleted: true,
          isVisible: false,
          updatedAt: new Date(),
          updatedBy: changedBy,
        })
        .where(eq(pagesContent.id, existing.id))
        .returning();
      await prunePageVersions(tx, pageSlug, componentId);
      return deleted ?? null;
    })
  );
}

export async function getPageVersionHistory(
  pageSlug: PageSlug,
  componentId?: string
) {
  return runQuery(async db => {
    return db
      .select()
      .from(pagesContentVersions)
      .where(
        and(
          eq(pagesContentVersions.pageSlug, pageSlug),
          componentId
            ? eq(pagesContentVersions.componentId, componentId)
            : undefined
        )
      )
      .orderBy(
        desc(pagesContentVersions.changedAt),
        desc(pagesContentVersions.id)
      )
      .limit(50);
  });
}

export async function restorePageVersion(
  pageSlug: PageSlug,
  componentId: string,
  versionId: number,
  changedBy: number | null
) {
  return runQuery(async db =>
    db.transaction(async tx => {
      const versionRows = await tx
        .select()
        .from(pagesContentVersions)
        .where(
          and(
            eq(pagesContentVersions.id, versionId),
            eq(pagesContentVersions.pageSlug, pageSlug),
            eq(pagesContentVersions.componentId, componentId)
          )
        )
        .limit(1);
      const version = versionRows[0];
      if (!version) return null;
      const rows = await tx
        .select()
        .from(pagesContent)
        .where(
          and(
            eq(pagesContent.pageSlug, pageSlug),
            eq(pagesContent.componentId, componentId)
          )
        )
        .limit(1);
      const existing = rows[0];
      if (!existing) return null;
      const nextProperties = clonePageProperties(version.newProperties);
      const nextOrder = version.newSortOrder ?? existing.sortOrder;
      const nextVisible = version.newIsVisible ?? existing.isVisible;
      await tx.insert(pagesContentVersions).values({
        pageSlug,
        componentId,
        previousProperties: clonePageProperties(existing.properties),
        newProperties: nextProperties,
        previousSortOrder: existing.sortOrder,
        newSortOrder: nextOrder,
        previousIsVisible: existing.isVisible,
        newIsVisible: nextVisible,
        changedBy,
        changeReason: `Restauración de versión ${version.id}`,
        action: "restore",
      });
      const [restored] = await tx
        .update(pagesContent)
        .set({
          properties: nextProperties,
          sortOrder: nextOrder,
          isVisible: nextVisible,
          isDeleted: false,
          updatedAt: new Date(),
          updatedBy: changedBy,
        })
        .where(eq(pagesContent.id, existing.id))
        .returning();
      await prunePageVersions(tx, pageSlug, componentId);
      return restored ?? null;
    })
  );
}

export async function publishPageContent(
  pageSlug: PageSlug,
  publishedBy: number | null
) {
  const publishedAt = new Date();
  const result = await runQuery(async db =>
    db.transaction(async tx => {
      const rows = await tx
        .select()
        .from(pagesContent)
        .where(eq(pagesContent.pageSlug, pageSlug));
      for (const row of rows) {
        await tx
          .update(pagesContent)
          .set({
            publishedProperties: clonePageProperties(row.properties),
            publishedSortOrder: row.sortOrder,
            publishedIsVisible: row.isVisible && !row.isDeleted,
            publishedAt,
            updatedAt: new Date(),
            updatedBy: publishedBy,
          })
          .where(eq(pagesContent.id, row.id));
      }
      return { publishedAt, componentCount: rows.length };
    })
  );
  await redisDelete(pageCacheKey(pageSlug));
  return result;
}

// ==================== EDITOR AUTH & SECURITY ====================

export async function getEditorCredential(key = "primary") {
  return runQuery(async db => {
    const rows = await db
      .select()
      .from(editorCredentials)
      .where(eq(editorCredentials.key, key))
      .limit(1);
    return rows[0] ?? null;
  });
}

export async function upsertEditorCredential(
  codeHash: string,
  algorithm: string,
  key = "primary"
) {
  return runQuery(async db => {
    const now = new Date();
    const rows = await db
      .insert(editorCredentials)
      .values({ key, codeHash, algorithm, createdAt: now, updatedAt: now })
      .onConflictDoUpdate({
        target: editorCredentials.key,
        set: { codeHash, algorithm, updatedAt: now },
      })
      .returning();
    return rows[0];
  });
}

export async function isEditorSessionRevoked(jti: string): Promise<boolean> {
  return runQuery(async db => {
    const now = new Date();
    const rows = await db
      .select({ jti: editorRevokedSessions.jti })
      .from(editorRevokedSessions)
      .where(
        and(
          eq(editorRevokedSessions.jti, jti),
          gte(editorRevokedSessions.expiresAt, now)
        )
      )
      .limit(1);
    return rows.length > 0;
  });
}

export async function revokeEditorSession(jti: string, expiresAt: Date) {
  return runQuery(async db => {
    await db
      .insert(editorRevokedSessions)
      .values({ jti, expiresAt })
      .onConflictDoNothing();
    await db
      .delete(editorRevokedSessions)
      .where(lt(editorRevokedSessions.expiresAt, new Date()));
  });
}

export async function getEditorRateLimit(key: string) {
  return runQuery(async db => {
    const rows = await db
      .select()
      .from(editorRateLimits)
      .where(eq(editorRateLimits.key, key))
      .limit(1);
    return rows[0] ?? null;
  });
}

export async function recordEditorRateLimitFailure(
  key: string,
  windowMs: number,
  maxFailures: number,
  lockoutMs: number
) {
  return runQuery(async db => {
    const now = new Date();
    const existing = await db
      .select()
      .from(editorRateLimits)
      .where(eq(editorRateLimits.key, key))
      .limit(1);
    const current = existing[0];
    const withinWindow =
      current &&
      now.getTime() - current.firstFailureAt.getTime() <= windowMs;

    const failures = (withinWindow ? current.failures : 0) + 1;
    const firstFailureAt = withinWindow ? current.firstFailureAt : now;
    const lockedUntil =
      failures >= maxFailures ? new Date(now.getTime() + lockoutMs) : null;

    await db
      .insert(editorRateLimits)
      .values({
        key,
        failures,
        firstFailureAt,
        lockedUntil,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: editorRateLimits.key,
        set: {
          failures,
          firstFailureAt,
          lockedUntil,
          updatedAt: now,
        },
      });

    return {
      failures,
      lockedUntil,
      remainingMs: lockedUntil
        ? Math.max(0, lockedUntil.getTime() - now.getTime())
        : 0,
    };
  });
}

export async function resetEditorRateLimit(key: string) {
  return runQuery(async db => {
    await db.delete(editorRateLimits).where(eq(editorRateLimits.key, key));
  });
}
