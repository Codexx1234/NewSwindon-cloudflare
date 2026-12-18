import { describe, expect, it } from "vitest";
import { requestContext, serializeError } from "./_core/logger";

describe("logger helpers", () => {
  it("redacts credentials and query-string API keys from error messages and stacks", () => {
    const error = new Error(
      "postgres://user:super-secret@example.com/db?key=gemini-secret"
    );
    error.stack = `Error: postgres://user:super-secret@example.com/db?key=gemini-secret\n    at test`;

    const serialized = serializeError(error);

    expect(serialized.message).not.toContain("super-secret");
    expect(serialized.message).not.toContain("gemini-secret");
    expect(serialized.stack).not.toContain("super-secret");
    expect(serialized.stack).not.toContain("gemini-secret");
  });

  it("drops query strings and fragments from request logging context", () => {
    expect(
      requestContext({
        method: "GET",
        originalUrl: "/admin/login?email=private@example.com#section",
        headers: { "x-request-id": "request-1" },
      })
    ).toEqual({
      method: "GET",
      path: "/admin/login",
      requestId: "request-1",
    });
  });
});
