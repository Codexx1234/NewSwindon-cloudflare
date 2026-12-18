import { afterEach, describe, expect, it, vi } from "vitest";
import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { createContext } from "./_core/context";
import { sdk } from "./_core/sdk";

const request = {} as CreateExpressContextOptions["req"];
const response = {} as CreateExpressContextOptions["res"];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("createContext", () => {
  it("treats an invalid session as an anonymous public request", async () => {
    vi.spyOn(sdk, "authenticateRequest").mockResolvedValueOnce(null);

    await expect(createContext({ req: request, res: response })).resolves.toEqual({
      req: request,
      res: response,
      user: null,
    });
  });

  it("propagates infrastructure failures instead of hiding them as logout", async () => {
    const databaseError = new Error("database unavailable");
    vi.spyOn(sdk, "authenticateRequest").mockRejectedValueOnce(databaseError);

    await expect(
      createContext({ req: request, res: response })
    ).rejects.toBe(databaseError);
  });
});
