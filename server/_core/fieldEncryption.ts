import type { InsertContact } from "../../drizzle/schema";
import { ENV } from "./env";
import { logger, serializeError } from "./logger";

const ENVELOPE_VERSION = "v1";
const IV_BYTES = 12;

export const CONTACT_SENSITIVE_FIELDS = [
  "phone",
  "age",
  "currentLevel",
  "courseInterest",
  "message",
  "companyName",
  "employeeCount",
  "utmSource",
  "utmMedium",
  "utmCampaign",
  "referrer",
  "notes",
] as const;

export type ContactSensitiveField = (typeof CONTACT_SENSITIVE_FIELDS)[number];
export type ContactSensitiveData = Partial<
  Pick<InsertContact, ContactSensitiveField>
>;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlToBytes(value: string): Uint8Array {
  const padded =
    value.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function parseEncryptionKeyBytes(): Uint8Array | null {
  const raw = ENV.dataEncryptionKey;
  if (!raw) return null;

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    const bytes = new Uint8Array(32);
    for (let i = 0; i < 32; i += 1) {
      bytes[i] = parseInt(raw.slice(i * 2, i * 2 + 2), 16);
    }
    return bytes;
  }

  if (/^[A-Za-z0-9_-]{43}$/.test(raw)) {
    const decoded = base64UrlToBytes(raw);
    if (decoded.length === 32) return decoded;
  }

  return null;
}

async function importAesGcmKey(
  usage: KeyUsage[]
): Promise<CryptoKey | null> {
  const keyBytes = parseEncryptionKeyBytes();
  if (!keyBytes) return null;
  return globalThis.crypto.subtle.importKey(
    "raw",
    keyBytes.buffer as ArrayBuffer,
    { name: "AES-GCM" },
    false,
    usage
  );
}

export function isFieldEncryptionConfigured() {
  return parseEncryptionKeyBytes() !== null;
}

export async function encryptText(value: string): Promise<string | null> {
  const key = await importAesGcmKey(["encrypt"]);
  if (!key) return null;

  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const encoded = new TextEncoder().encode(value);
  const cipherBuffer = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    key,
    encoded
  );
  const cipherBytes = new Uint8Array(cipherBuffer);
  const encrypted = cipherBytes.slice(0, cipherBytes.length - 16);
  const authTag = cipherBytes.slice(cipherBytes.length - 16);

  return [
    ENVELOPE_VERSION,
    bytesToBase64Url(iv),
    bytesToBase64Url(authTag),
    bytesToBase64Url(encrypted),
  ].join(".");
}

export async function decryptText(
  value: string | null | undefined
): Promise<string | null> {
  if (value == null) return null;
  if (!value.startsWith(`${ENVELOPE_VERSION}.`)) return value;

  const key = await importAesGcmKey(["decrypt"]);
  if (!key) return null;

  try {
    const [, ivEncoded, authTagEncoded, encryptedEncoded] = value.split(".");
    if (!ivEncoded || !authTagEncoded || !encryptedEncoded) return null;

    const iv = base64UrlToBytes(ivEncoded);
    const authTag = base64UrlToBytes(authTagEncoded);
    const encrypted = base64UrlToBytes(encryptedEncoded);

    const combined = new Uint8Array(encrypted.length + authTag.length);
    combined.set(encrypted, 0);
    combined.set(authTag, encrypted.length);

    const decryptedBuffer = await globalThis.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv as BufferSource, tagLength: 128 },
      key,
      combined
    );
    return new TextDecoder().decode(decryptedBuffer);
  } catch (error) {
    logger.warn(
      { err: serializeError(error) },
      "Unable to decrypt a sensitive field envelope"
    );
    return null;
  }
}

export async function encryptJson(
  data: ContactSensitiveData
): Promise<string | null> {
  const entries = Object.entries(data).filter(
    ([, value]) => value !== undefined
  );
  if (entries.length === 0) return null;
  return encryptText(JSON.stringify(Object.fromEntries(entries)));
}

export async function decryptJson(
  value: string | null | undefined
): Promise<ContactSensitiveData> {
  if (!value) return {};
  const plaintext = await decryptText(value);
  if (!plaintext) return {};

  try {
    const parsed = JSON.parse(plaintext) as Record<string, unknown>;
    const result: ContactSensitiveData = {};
    for (const field of CONTACT_SENSITIVE_FIELDS) {
      const fieldValue = parsed[field];
      if (typeof fieldValue === "string") {
        result[field] = fieldValue;
      }
    }
    return result;
  } catch (error) {
    logger.warn(
      { err: serializeError(error) },
      "Unable to parse a sensitive field envelope"
    );
    return {};
  }
}

export function splitContactSensitiveData(input: Partial<InsertContact>) {
  const clear: Record<string, unknown> = { ...input };
  const sensitive: ContactSensitiveData = {};

  for (const field of CONTACT_SENSITIVE_FIELDS) {
    if (field in clear) {
      sensitive[field] = clear[field] as never;
      delete clear[field];
    }
  }

  return { clear, sensitive };
}

export function mergeContactSensitiveData(
  contact: ContactSensitiveData,
  updates: ContactSensitiveData
): ContactSensitiveData {
  return { ...contact, ...updates };
}
