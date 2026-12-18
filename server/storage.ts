export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type AllowedImageFormat = "jpeg" | "png" | "webp" | "gif";

export type R2BucketLike = {
  put: (
    key: string,
    value: ArrayBuffer | ArrayBufferView | string | ReadableStream | Blob | null,
    options?: {
      httpMetadata?: {
        contentType?: string;
        cacheControl?: string;
      };
    }
  ) => Promise<unknown>;
  get: (
    key: string,
    options?: unknown
  ) => Promise<{
    body: ReadableStream | null;
    httpEtag?: string;
    writeHttpMetadata?: (headers: Headers) => void;
  } | null>;
};

const MIME_BY_FORMAT: Record<AllowedImageFormat, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

const EXT_BY_FORMAT: Record<AllowedImageFormat, string> = {
  jpeg: "jpg",
  png: "png",
  webp: "webp",
  gif: "gif",
};

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function detectImageFormat(bytes: Uint8Array): AllowedImageFormat | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }

  // GIF: GIF87a / GIF89a
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return "gif";
  }

  // WEBP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }

  return null;
}

export function parseAndValidateImageDataUrl(dataUrl: string): {
  bytes: Uint8Array;
  format: AllowedImageFormat;
  contentType: string;
  extension: string;
} {
  const matches = dataUrl.match(
    /^data:image\/(jpeg|jpg|png|webp|gif);base64,([A-Za-z0-9+/=]+)$/i
  );
  if (!matches) {
    throw new Error("Formato de imagen inválido");
  }

  const declared = matches[1].toLowerCase() === "jpg"
    ? "jpeg"
    : (matches[1].toLowerCase() as AllowedImageFormat);

  const bytes = decodeBase64ToBytes(matches[2]);
  if (bytes.length === 0 || bytes.length > MAX_IMAGE_BYTES) {
    throw new Error("La imagen debe pesar entre 1 byte y 5 MB");
  }

  const detected = detectImageFormat(bytes);
  if (!detected || detected !== declared) {
    throw new Error("El archivo no coincide con una imagen válida");
  }

  return {
    bytes,
    format: detected,
    contentType: MIME_BY_FORMAT[detected],
    extension: EXT_BY_FORMAT[detected],
  };
}

export async function uploadImageToR2(
  bucket: R2BucketLike,
  dataUrl: string
): Promise<{ key: string; url: string; contentType: string }> {
  const { bytes, contentType, extension } = parseAndValidateImageDataUrl(dataUrl);
  const fileName = `${globalThis.crypto.randomUUID()}.${extension}`;
  const key = `uploads/${fileName}`;

  await bucket.put(key, bytes, {
    httpMetadata: {
      contentType,
      cacheControl: "public, max-age=604800, stale-while-revalidate=86400",
    },
  });

  return {
    key,
    url: `/uploads/${fileName}`,
    contentType,
  };
}

export function sanitizeUploadFilename(rawPath: string): string | null {
  const cleaned = rawPath.replace(/^\/+/, "");
  if (!/^[A-Za-z0-9._-]+$/.test(cleaned)) return null;
  if (cleaned.includes("..")) return null;
  return cleaned;
}

export async function readImageFromR2(
  bucket: R2BucketLike,
  rawFilename: string
): Promise<Response | null> {
  const fileName = sanitizeUploadFilename(rawFilename);
  if (!fileName) return null;

  const object =
    (await bucket.get(`uploads/${fileName}`)) ?? (await bucket.get(fileName));
  if (!object || !object.body) return null;

  const headers = new Headers();
  object.writeHttpMetadata?.(headers);
  if (object.httpEtag) headers.set("etag", object.httpEtag);
  if (!headers.has("cache-control")) {
    headers.set(
      "cache-control",
      "public, max-age=604800, stale-while-revalidate=86400"
    );
  }
  return new Response(object.body, { headers });
}
