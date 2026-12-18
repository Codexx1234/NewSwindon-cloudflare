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
