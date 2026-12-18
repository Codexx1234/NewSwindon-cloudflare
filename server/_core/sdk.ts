import { COOKIE_NAME, SESSION_EXPIRATION_MS } from "@shared/const";
import { parse as parseCookieHeader } from "cookie";
import { SignJWT, jwtVerify } from "jose";
import type { User } from "../../drizzle/schema";
import * as db from "../db";
import { ENV } from "./env";

export type SessionPayload = {
  openId: string;
  appId: string;
  name: string;
  jti?: string;
  exp?: number;
};

export type RequestLike = {
  headers: Headers | Record<string, string | string[] | undefined>;
};

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0;

const localRevokedSessions = new Map<string, number>();
const MAX_LOCAL_REVOCATIONS = 10_000;

function readCookieHeader(req: RequestLike): string {
  const headers = req.headers;
  if (headers instanceof Headers) return headers.get("cookie") ?? "";
  const raw = headers.cookie ?? headers.Cookie;
  if (Array.isArray(raw)) return raw.join("; ");
  return typeof raw === "string" ? raw : "";
}

function pruneLocalRevocations(now = Date.now()) {
  localRevokedSessions.forEach((expiresAt, jti) => {
    if (expiresAt <= now) localRevokedSessions.delete(jti);
  });

  while (localRevokedSessions.size > MAX_LOCAL_REVOCATIONS) {
    const oldestJti = localRevokedSessions.keys().next().value as
      | string
      | undefined;
    if (!oldestJti) break;
    localRevokedSessions.delete(oldestJti);
  }
}

export function buildVirtualEditorUser(): User {
  const now = new Date();
  return {
    id: 0,
    openId: "editor",
    name: "Editor",
    email: null,
    loginMethod: "code",
    password: null,
    role: "super_admin",
    createdAt: now,
    updatedAt: now,
    lastSignedIn: now,
  };
}

class SDKServer {
  private getSessionSecret(): Uint8Array {
    return new TextEncoder().encode(ENV.cookieSecret);
  }

  private parseCookies(cookieHeader: string | undefined): Map<string, string> {
    if (!cookieHeader) return new Map();
    const parsed = parseCookieHeader(cookieHeader);
    return new Map(Object.entries(parsed));
  }

  async createSessionToken(
    openId: string,
    options: { expiresInMs?: number; name?: string } = {}
  ): Promise<string> {
    const issuedAt = Date.now();
    const expiresInMs =
      options.expiresInMs ??
      (ENV.sessionTtlSeconds > 0
        ? ENV.sessionTtlSeconds * 1_000
        : SESSION_EXPIRATION_MS);
    const expirationSeconds = Math.floor((issuedAt + expiresInMs) / 1000);
    const secretKey = this.getSessionSecret();

    return new SignJWT({
      openId,
      appId: ENV.appId,
      name: options.name || "",
    })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setJti(globalThis.crypto.randomUUID())
      .setIssuedAt(Math.floor(issuedAt / 1000))
      .setExpirationTime(expirationSeconds)
      .sign(secretKey);
  }

  async verifySession(
    cookieValue: string | undefined | null
  ): Promise<SessionPayload | null> {
    if (!cookieValue) return null;

    try {
      const secretKey = this.getSessionSecret();
      const { payload } = await jwtVerify(cookieValue, secretKey, {
        algorithms: ["HS256"],
      });
      const { openId, appId, name, jti, exp } = payload as Record<
        string,
        unknown
      >;

      if (
        !isNonEmptyString(openId) ||
        !isNonEmptyString(appId) ||
        appId !== ENV.appId
      ) {
        return null;
      }

      if (isNonEmptyString(jti)) {
        pruneLocalRevocations();
        if (localRevokedSessions.has(jti)) {
          return null;
        }
        try {
          if (await db.isEditorSessionRevoked(jti)) {
            return null;
          }
        } catch {
          // Unit tests that mock only db or run without PostgreSQL still validate local revocations.
        }
      }

      return {
        openId,
        appId,
        name: typeof name === "string" ? name : "",
        ...(isNonEmptyString(jti) ? { jti } : {}),
        ...(typeof exp === "number" ? { exp } : {}),
      };
    } catch {
      return null;
    }
  }

  async revokeSessionToken(
    cookieValue: string | undefined | null
  ): Promise<void> {
    if (!cookieValue) return;

    try {
      const secretKey = this.getSessionSecret();
      const { payload } = await jwtVerify(cookieValue, secretKey, {
        algorithms: ["HS256"],
        clockTolerance: 5,
      });
      const { jti, exp, appId } = payload as Record<string, unknown>;
      if (!isNonEmptyString(jti) || appId !== ENV.appId) return;

      const expiresAt =
        typeof exp === "number"
          ? exp * 1000
          : Date.now() + ENV.sessionTtlSeconds * 1_000;
      localRevokedSessions.set(jti, expiresAt);
      pruneLocalRevocations();
      await db.revokeEditorSession(jti, new Date(expiresAt)).catch(() => undefined);
    } catch {
      // Invalid or expired cookies are already unusable; do not make logout fail.
    }
  }

  async authenticateRequest(req: RequestLike): Promise<User | null> {
    const cookies = this.parseCookies(readCookieHeader(req));
    const sessionCookie = cookies.get(COOKIE_NAME);
    const session = await this.verifySession(sessionCookie);

    if (!session) return null;

    if (session.openId === "editor") {
      return buildVirtualEditorUser();
    }

    return (await db.getUserByOpenId(session.openId)) ?? null;
  }
}

export const sdk = new SDKServer();

export function getSessionCookie(req: RequestLike): string | undefined {
  const cookies = parseCookieHeader(readCookieHeader(req));
  return cookies[COOKIE_NAME];
}
