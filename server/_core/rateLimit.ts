import { rateLimit } from "express-rate-limit";
import * as db from "../db";

const LOGIN_FAILURE_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_LOCKOUT_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 5;

export const LOGIN_LOCKOUT_CONFIG = {
  maxFailures: LOGIN_MAX_FAILURES,
  windowMs: LOGIN_FAILURE_WINDOW_MS,
  lockoutMs: LOGIN_LOCKOUT_MS,
} as const;

function editorRateLimitKey(ip: string) {
  return `editor_login:${ip.trim().slice(0, 128) || "unknown"}`;
}

export async function getEditorLockoutRemainingMs(ip: string): Promise<number> {
  try {
    const record = await db.getEditorRateLimit(editorRateLimitKey(ip));
    if (!record?.lockedUntil) return 0;
    const remaining = record.lockedUntil.getTime() - Date.now();
    return remaining > 0 ? remaining : 0;
  } catch {
    return 0;
  }
}

export async function recordEditorFailedAttempt(ip: string): Promise<number> {
  try {
    const result = await db.recordEditorRateLimitFailure(
      editorRateLimitKey(ip),
      LOGIN_FAILURE_WINDOW_MS,
      LOGIN_MAX_FAILURES,
      LOGIN_LOCKOUT_MS
    );
    return result.remainingMs;
  } catch {
    return 0;
  }
}

export async function resetEditorFailedAttempts(ip: string): Promise<void> {
  try {
    await db.resetEditorRateLimit(editorRateLimitKey(ip));
  } catch {
    // Non-fatal cleanup.
  }
}


const rateLimitOptions = {
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
};

export const globalRateLimiter = rateLimit({
  ...rateLimitOptions,
  windowMs: 15 * 60 * 1_000,
  limit: 600,
  message: { error: "Demasiadas solicitudes. Intentá nuevamente más tarde." },
});

export const authRateLimiter = rateLimit({
  ...rateLimitOptions,
  windowMs: 15 * 60 * 1_000,
  limit: 30,
  message: { error: "Demasiados intentos. Esperá unos minutos." },
});

export const chatbotRateLimiter = rateLimit({
  ...rateLimitOptions,
  windowMs: 60 * 1_000,
  limit: 20,
  message: { error: "El chatbot recibió demasiadas consultas. Esperá un momento." },
});

export const contactRateLimiter = rateLimit({
  ...rateLimitOptions,
  windowMs: 15 * 60 * 1_000,
  limit: 10,
  message: { error: "Se recibieron demasiados envíos. Intentá más tarde." },
});

export const vitalsRateLimiter = rateLimit({
  ...rateLimitOptions,
  windowMs: 60 * 1_000,
  limit: 120,
  message: { error: "Demasiados registros de métricas." },
});
