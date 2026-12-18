import { SignJWT } from "jose";
import { afterEach, describe, expect, it } from "vitest";
import { ENV } from "./_core/env";
import {
  decryptJson,
  decryptText,
  encryptJson,
  encryptText,
} from "./_core/fieldEncryption";
import { sdk } from "./_core/sdk";
import { isAllowedMutationOrigin } from "./_core/origin";

describe("field encryption", () => {
  const originalKey = ENV.dataEncryptionKey;

  afterEach(() => {
    ENV.dataEncryptionKey = originalKey;
  });

  it("encrypts and decrypts a versioned AES-256-GCM envelope", async () => {
    ENV.dataEncryptionKey =
      "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    const encrypted = await encryptText("dato sensible");
    expect(encrypted).toMatch(/^v1\./);
    expect(await decryptText(encrypted)).toBe("dato sensible");
  });

  it("round-trips only selected contact fields", async () => {
    ENV.dataEncryptionKey =
      "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    const encrypted = await encryptJson({
      phone: "+54 11 5555 5555",
      message: "consulta privada",
    });
    expect(await decryptJson(encrypted)).toEqual({
      phone: "+54 11 5555 5555",
      message: "consulta privada",
    });
  });

  it("returns plaintext legacy values when no envelope is present", async () => {
    ENV.dataEncryptionKey = "";
    expect(await decryptText("legacy-value")).toBe("legacy-value");
  });
});

describe("mutation origin validation", () => {
  const request = (
    origin: string | undefined,
    host = "newswindon.workers.dev"
  ) => ({
    protocol: "https",
    get(name: string) {
      if (name === "origin") return origin;
      if (name === "host") return host;
      if (name === "x-forwarded-proto") return "https";
      return undefined;
    },
  });

  it("allows same-origin browser mutations", () => {
    expect(
      isAllowedMutationOrigin(request("https://newswindon.workers.dev"))
    ).toBe(true);
  });

  it("allows the configured public origin", () => {
    expect(
      isAllowedMutationOrigin(
        request("https://newswindon.com"),
        "https://newswindon.com"
      )
    ).toBe(true);
  });

  it("rejects cross-site browser mutations and allows requests without Origin", () => {
    expect(isAllowedMutationOrigin(request("https://evil.example"))).toBe(
      false
    );
    expect(isAllowedMutationOrigin(request(undefined))).toBe(true);
  });

  it("rejects cross-site Fetch Metadata even when Origin is absent", () => {
    const crossSiteRequest = {
      ...request(undefined),
      get(name: string) {
        if (name === "sec-fetch-site") return "cross-site";
        return request(undefined).get(name);
      },
    };
    expect(isAllowedMutationOrigin(crossSiteRequest)).toBe(false);
  });
});

describe("JWT revocation", () => {
  it("rejects a token after it is revoked", async () => {
    ENV.dataEncryptionKey = "";
    const token = await sdk.createSessionToken("security-test-user", {
      expiresInMs: 60_000,
    });
    expect(await sdk.verifySession(token)).not.toBeNull();
    await sdk.revokeSessionToken(token);
    expect(await sdk.verifySession(token)).toBeNull();
  });

  it("rejects a correctly signed token issued for another app id", async () => {
    const secret = new TextEncoder().encode(ENV.cookieSecret);
    const token = await new SignJWT({
      openId: "cross-app-user",
      appId: `${ENV.appId}-other`,
      name: "Cross app",
    })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setJti("cross-app-test-jti")
      .setIssuedAt()
      .setExpirationTime("1m")
      .sign(secret);

    expect(await sdk.verifySession(token)).toBeNull();
  });
});
