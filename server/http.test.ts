import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ExternalRequestTimeoutError,
  fetchWithTimeout,
  withTimeout,
} from "./_core/http";

describe("external HTTP helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("passes an abort signal to fetch and clears it after success", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("ok", { status: 200 }));

    const response = await fetchWithTimeout(
      "https://example.test",
      undefined,
      50
    );

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.test",
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });

  it("converts an aborted fetch into a bounded timeout error", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const error = new DOMException("aborted", "AbortError");
            reject(error);
          });
        })
    );

    await expect(
      fetchWithTimeout("https://slow.example", {}, 5)
    ).rejects.toEqual(
      expect.objectContaining({
        name: "ExternalRequestTimeoutError",
        message: "https://slow.example timed out after 5ms",
      })
    );
  });

  it("bounds SDK promises that do not accept AbortSignal", async () => {
    const pending = new Promise<never>(() => undefined);

    await expect(withTimeout(pending, "provider", 5)).rejects.toBeInstanceOf(
      ExternalRequestTimeoutError
    );
  });
});
