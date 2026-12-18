import { z } from "zod";
import { fromError } from "zod-validation-error";

const safeProcessEnv =
  typeof process !== "undefined" && process.env ? process.env : {};

const isTestEnvironment = safeProcessEnv.NODE_ENV === "test";
const isCloudflareWorker =
  typeof globalThis !== "undefined" &&
  "caches" in globalThis &&
  typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair !==
    "undefined";

const runtimeDefaults =
  isTestEnvironment || isCloudflareWorker
    ? {
        JWT_SECRET: "worker-or-test-placeholder-secret-change-me-1234",
        DATABASE_URL: "postgres://placeholder:placeholder@127.0.0.1:5432/newswindon",
      }
    : {};

const blankToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalString = z.preprocess(blankToUndefined, z.string().optional());
const optionalUrl = z.preprocess(
  blankToUndefined,
  z.string().trim().url().optional()
);

const postgresUrlSchema = z
  .string()
  .trim()
  .refine(value => {
    try {
      const parsed = new URL(value);
      return (
        (parsed.protocol === "postgres:" ||
          parsed.protocol === "postgresql:") &&
        Boolean(parsed.hostname) &&
        Boolean(parsed.pathname && parsed.pathname !== "/")
      );
    } catch {
      return false;
    }
  }, "must be a valid PostgreSQL connection URL");

const optionalPostgresUrl = z.preprocess(
  blankToUndefined,
  postgresUrlSchema.optional()
);

const encryptionKeySchema = z.preprocess(
  blankToUndefined,
  z
    .string()
    .optional()
    .refine(value => {
      if (!value) return true;
      if (/^[0-9a-fA-F]{64}$/.test(value)) return true;
      if (!/^[A-Za-z0-9_-]{43}$/.test(value)) return false;
      const padded =
        value.replace(/-/g, "+").replace(/_/g, "/") +
        "=".repeat((4 - (value.length % 4)) % 4);
      return atob(padded).length === 32;
    }, "DATA_ENCRYPTION_KEY must be exactly 32 bytes encoded as 64 hex or 43 base64url characters")
);

const envSchema = z.object({
  VITE_APP_ID: z.string().trim().min(1).default("newswindon-prod"),
  PUBLIC_SITE_URL: optionalUrl,
  JWT_SECRET: z.string().min(16, "JWT_SECRET should be at least 16 characters"),
  DATABASE_URL: postgresUrlSchema,
  DATABASE_URL_UNPOOLED: optionalPostgresUrl,
  DATABASE_MIGRATION_URL: optionalPostgresUrl,
  EDITOR_ACCESS_CODE: optionalString,
  SESSION_TTL_SECONDS: z.coerce
    .number()
    .int()
    .min(300)
    .max(60 * 60 * 24 * 30)
    .optional()
    .default(60 * 60 * 24),
  GEMINI_API_KEY: optionalString,
  CLOUDINARY_CLOUD_NAME: optionalString,
  CLOUDINARY_UPLOAD_PRESET: optionalString,
  GEMINI_MODEL: z.preprocess(
    blankToUndefined,
    z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9._-]{1,100}$/)
      .optional()
      .default("gemini-3.8-flash")
  ),
  SENTRY_DSN: optionalUrl,
  SENTRY_TRACES_SAMPLE_RATE: z.coerce
    .number()
    .min(0)
    .max(1)
    .optional()
    .default(0.1),
  DATA_ENCRYPTION_KEY: encryptionKeySchema,
  DB_POOL_MAX: z.coerce.number().int().min(1).max(50).optional().default(10),
  DB_IDLE_TIMEOUT_SECONDS: z.coerce
    .number()
    .int()
    .min(0)
    .max(3600)
    .optional()
    .default(20),
  DB_CONNECT_TIMEOUT_SECONDS: z.coerce
    .number()
    .int()
    .min(1)
    .max(60)
    .optional()
    .default(10),
  DB_MAX_LIFETIME_SECONDS: z.coerce
    .number()
    .int()
    .min(0)
    .max(86400)
    .optional()
    .default(1800),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
});

const _env = envSchema.safeParse({ ...runtimeDefaults, ...safeProcessEnv });

if (!_env.success) {
  console.error("❌ Invalid environment variables:");
  console.error(fromError(_env.error).toString());
  if (typeof process !== "undefined" && typeof process.exit === "function") {
    process.exit(1);
  }
  throw new Error("Invalid environment variables");
}

if (
  !isCloudflareWorker &&
  _env.data.NODE_ENV === "production" &&
  _env.data.JWT_SECRET.length < 32
) {
  console.error(
    "❌ Invalid environment variables: JWT_SECRET must be at least 32 characters in production"
  );
  if (typeof process !== "undefined" && typeof process.exit === "function") {
    process.exit(1);
  }
  throw new Error("JWT_SECRET must be at least 32 characters in production");
}

function deriveDirectPostgresUrl(databaseUrl: string) {
  try {
    const parsed = new URL(databaseUrl);
    if (parsed.hostname.toLowerCase().includes("-pooler")) {
      parsed.hostname = parsed.hostname.replace(/-pooler/i, "");
      return parsed.toString();
    }
  } catch {
    // Validation already guarantees DATABASE_URL is a valid PostgreSQL URL.
  }
  return databaseUrl;
}

const databaseMigrationUrl =
  _env.data.DATABASE_MIGRATION_URL ??
  _env.data.DATABASE_URL_UNPOOLED ??
  deriveDirectPostgresUrl(_env.data.DATABASE_URL);

export const ENV = {
  appId: _env.data.VITE_APP_ID,
  publicSiteUrl: _env.data.PUBLIC_SITE_URL ?? "",
  cookieSecret: _env.data.JWT_SECRET,
  databaseUrl: _env.data.DATABASE_URL,
  databaseMigrationUrl,
  editorAccessCode: _env.data.EDITOR_ACCESS_CODE ?? "",
  sessionTtlSeconds: _env.data.SESSION_TTL_SECONDS,
  geminiApiKey: _env.data.GEMINI_API_KEY ?? "",
  cloudinaryCloudName: _env.data.CLOUDINARY_CLOUD_NAME ?? "",
  cloudinaryUploadPreset: _env.data.CLOUDINARY_UPLOAD_PRESET ?? "",
  geminiModel: _env.data.GEMINI_MODEL,
  sentryDsn: _env.data.SENTRY_DSN ?? "",
  sentryTracesSampleRate: _env.data.SENTRY_TRACES_SAMPLE_RATE ?? 0.1,
  dataEncryptionKey: _env.data.DATA_ENCRYPTION_KEY ?? "",
  dbPoolMax: _env.data.DB_POOL_MAX ?? 10,
  dbIdleTimeoutSeconds: _env.data.DB_IDLE_TIMEOUT_SECONDS ?? 20,
  dbConnectTimeoutSeconds: _env.data.DB_CONNECT_TIMEOUT_SECONDS ?? 10,
  dbMaxLifetimeSeconds: _env.data.DB_MAX_LIFETIME_SECONDS ?? 1800,
  isProduction: _env.data.NODE_ENV === "production",
  isTest: _env.data.NODE_ENV === "test",
};

export function applyWorkerEnv(workerEnv: Record<string, unknown>) {
  if (typeof workerEnv.VITE_APP_ID === "string" && workerEnv.VITE_APP_ID.trim()) {
    ENV.appId = workerEnv.VITE_APP_ID.trim();
  }
  if (typeof workerEnv.PUBLIC_SITE_URL === "string") {
    ENV.publicSiteUrl = workerEnv.PUBLIC_SITE_URL.trim();
  }
  if (typeof workerEnv.JWT_SECRET === "string" && workerEnv.JWT_SECRET) {
    ENV.cookieSecret = workerEnv.JWT_SECRET;
  }
  if (typeof workerEnv.EDITOR_ACCESS_CODE === "string") {
    ENV.editorAccessCode = workerEnv.EDITOR_ACCESS_CODE.trim();
  }
  if (workerEnv.SESSION_TTL_SECONDS !== undefined) {
    const ttl = Number(workerEnv.SESSION_TTL_SECONDS);
    if (Number.isInteger(ttl) && ttl >= 300 && ttl <= 60 * 60 * 24 * 30) {
      ENV.sessionTtlSeconds = ttl;
    }
  }
  if (typeof workerEnv.GEMINI_API_KEY === "string") {
    ENV.geminiApiKey = workerEnv.GEMINI_API_KEY.trim();
  }
  if (
    typeof workerEnv.GEMINI_MODEL === "string" &&
    /^[A-Za-z0-9._-]{1,100}$/.test(workerEnv.GEMINI_MODEL.trim())
  ) {
    ENV.geminiModel = workerEnv.GEMINI_MODEL.trim();
  }
  if (typeof workerEnv.DATA_ENCRYPTION_KEY === "string") {
    ENV.dataEncryptionKey = workerEnv.DATA_ENCRYPTION_KEY.trim();
  }
  if (workerEnv.NODE_ENV === "production" || workerEnv.NODE_ENV === "development") {
    ENV.isProduction = workerEnv.NODE_ENV === "production";
  }
}
