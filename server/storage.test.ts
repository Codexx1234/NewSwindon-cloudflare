import { describe, expect, it, vi } from "vitest";
import {
  detectImageFormat,
  parseAndValidateImageDataUrl,
  readImageFromR2,
  sanitizeUploadFilename,
  uploadImageToR2,
  type R2BucketLike,
} from "./storage";

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

describe("R2 image validation and storage", () => {
  const pngBytes = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52,
  ]);

  it("detects valid PNG magic bytes", () => {
    expect(detectImageFormat(pngBytes)).toBe("png");
  });

  it("rejects spoofed MIME types", () => {
    const fakeJpeg = `data:image/jpeg;base64,${toBase64(pngBytes)}`;
    expect(() => parseAndValidateImageDataUrl(fakeJpeg)).toThrow(
      "imagen válida"
    );
  });

  it("rejects SVG or unsupported formats", () => {
    const svg = `data:image/svg+xml;base64,${btoa("<svg></svg>")}`;
    expect(() => parseAndValidateImageDataUrl(svg)).toThrow(
      "Formato de imagen inválido"
    );
  });

  it("uploads a valid image to R2 and serves it back", async () => {
    const store = new Map<string, { bytes: Uint8Array; contentType?: string }>();
    const bucket: R2BucketLike = {
      put: vi.fn(async (key, value, options) => {
        store.set(key, {
          bytes: value as Uint8Array,
          contentType: options?.httpMetadata?.contentType,
        });
      }),
      get: vi.fn(async key => {
        const entry = store.get(key);
        if (!entry) return null;
        return {
          body: new Blob([entry.bytes as BlobPart]).stream(),
          httpEtag: '"etag-1"',
          writeHttpMetadata: headers => {
            if (entry.contentType) {
              headers.set("content-type", entry.contentType);
            }
          },
        };
      }),
    };

    const dataUrl = `data:image/png;base64,${toBase64(pngBytes)}`;
    const uploaded = await uploadImageToR2(bucket, dataUrl);

    expect(uploaded.url).toMatch(/^\/uploads\/[0-9a-f-]+\.png$/);
    expect(bucket.put).toHaveBeenCalledTimes(1);

    const filename = uploaded.url.replace("/uploads/", "");
    const response = await readImageFromR2(bucket, filename);
    expect(response?.status).toBe(200);
    expect(response?.headers.get("content-type")).toBe("image/png");
  });

  it("sanitizes path traversal filenames", () => {
    expect(sanitizeUploadFilename("../secret.png")).toBeNull();
    expect(sanitizeUploadFilename("valid-image_1.webp")).toBe(
      "valid-image_1.webp"
    );
  });
});
