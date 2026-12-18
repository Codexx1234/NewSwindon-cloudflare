import { beforeEach, describe, expect, it, vi } from "vitest";
import { COOKIE_NAME } from "../shared/const";
import type { TrpcContext } from "./_core/context";
import {
  hashEditorCode,
  timingSafeStringEqual,
  verifyEditorCodeHash,
} from "./_core/editorCrypto";
import { ENV } from "./_core/env";
import * as db from "./db";
import { appRouter } from "./routers";

let storedCredential: {
  id: number;
  key: string;
  codeHash: string;
  algorithm: string;
  createdAt: Date;
  updatedAt: Date;
} | null = null;

let rateLimitState = {
  failures: 0,
  firstFailureAt: new Date(),
  lockedUntil: null as Date | null,
};

vi.mock("./db", () => ({
  getEditorCredential: vi.fn(async () => storedCredential),
  upsertEditorCredential: vi.fn(async (codeHash: string, algorithm: string) => {
    storedCredential = {
      id: 1,
      key: "primary",
      codeHash,
      algorithm,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    return storedCredential;
  }),
  getEditorRateLimit: vi.fn(async () => ({
    key: "editor_login:127.0.0.1",
    ...rateLimitState,
    updatedAt: new Date(),
  })),
  recordEditorRateLimitFailure: vi.fn(
    async (
      _key: string,
      _windowMs: number,
      maxFailures: number,
      lockoutMs: number
    ) => {
      rateLimitState.failures += 1;
      if (rateLimitState.failures >= maxFailures) {
        rateLimitState.lockedUntil = new Date(Date.now() + lockoutMs);
      }
      return {
        failures: rateLimitState.failures,
        lockedUntil: rateLimitState.lockedUntil,
        remainingMs: rateLimitState.lockedUntil ? lockoutMs : 0,
      };
    }
  ),
  resetEditorRateLimit: vi.fn(async () => {
    rateLimitState = {
      failures: 0,
      firstFailureAt: new Date(),
      lockedUntil: null,
    };
  }),
  isEditorSessionRevoked: vi.fn(async () => false),
  revokeEditorSession: vi.fn(async () => undefined),
  createAuditLog: vi.fn(async () => undefined),
  getPageContent: vi.fn(async () => []),
  publishPageContent: vi.fn(async () => ({
    publishedAt: new Date(),
    componentCount: 0,
  })),
}));

function createContext(user: TrpcContext["user"] = null) {
  const cookiesSet: Array<{ name: string; value: string; options: unknown }> = [];
  const ctx: TrpcContext = {
    user,
    req: {
      headers: { host: "newswindon.com" },
      protocol: "https",
      ip: "127.0.0.1",
    },
    res: {
      cookie: (name, value, options) => {
        cookiesSet.push({ name, value, options });
      },
      clearCookie: vi.fn(),
    },
  };
  return { ctx, cookiesSet };
}

beforeEach(() => {
  storedCredential = null;
  rateLimitState = {
    failures: 0,
    firstFailureAt: new Date(),
    lockedUntil: null,
  };
  ENV.editorAccessCode = "bootstrap-secret-code";
  vi.clearAllMocks();
});

describe("editorCrypto", () => {
  it("hashes and verifies an editor access code using PBKDF2-SHA256", async () => {
    const { codeHash, algorithm } = await hashEditorCode("my-secret-code");
    expect(algorithm).toBe("pbkdf2-sha256");
    expect(codeHash.startsWith("pbkdf2-sha256$100000$")).toBe(true);
    expect(await verifyEditorCodeHash("my-secret-code", codeHash)).toBe(true);
    expect(await verifyEditorCodeHash("wrong-code", codeHash)).toBe(false);
  });

  it("compares strings in constant time", () => {
    expect(timingSafeStringEqual("abc123", "abc123")).toBe(true);
    expect(timingSafeStringEqual("abc123", "abc124")).toBe(false);
    expect(timingSafeStringEqual("abc123", "abc")).toBe(false);
  });
});

describe("editor authentication and Live View protection", () => {
  it("bootstraps the hash from EDITOR_ACCESS_CODE on first valid login and sets cookie", async () => {
    const { ctx, cookiesSet } = createContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.verifyEditorCode({
      code: "bootstrap-secret-code",
    });

    expect(result).toEqual({ success: true });
    expect(db.upsertEditorCredential).toHaveBeenCalledTimes(1);
    expect(storedCredential?.codeHash).not.toContain("bootstrap-secret-code");
    expect(cookiesSet).toHaveLength(1);
    expect(cookiesSet[0]?.name).toBe(COOKIE_NAME);
  });

  it("rejects wrong codes with a generic error and locks out after 5 failures", async () => {
    const { codeHash, algorithm } = await hashEditorCode("valid-code-999");
    storedCredential = {
      id: 1,
      key: "primary",
      codeHash,
      algorithm,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    ENV.editorAccessCode = "";

    const { ctx } = createContext();
    const caller = appRouter.createCaller(ctx);

    for (let i = 0; i < 5; i += 1) {
      await expect(
        caller.auth.verifyEditorCode({ code: "wrong-code" })
      ).rejects.toThrow("Código inválido.");
    }

    await expect(
      caller.auth.verifyEditorCode({ code: "valid-code-999" })
    ).rejects.toThrow("Demasiados intentos fallidos");
  });

  it("rejects unauthenticated access to Live View operations", async () => {
    const { ctx } = createContext(null);
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.pages.getContent({ pageSlug: "home" })
    ).rejects.toThrow();
    await expect(
      caller.pages.publishPage({ pageSlug: "home" })
    ).rejects.toThrow();
  });
});
