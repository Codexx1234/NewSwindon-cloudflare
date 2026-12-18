import { describe, expect, it } from "vitest";
import { isEditorPreviewRequest } from "./_core/astro";

describe("Astro public preview cache guard", () => {
  it("recognizes the explicit editor preview flag", () => {
    expect(isEditorPreviewRequest("/?editor_preview=1")).toBe(true);
    expect(isEditorPreviewRequest("/empresas?editor_preview=1")).toBe(true);
  });

  it("does not treat public pages or unrelated values as preview", () => {
    expect(isEditorPreviewRequest("/")).toBe(false);
    expect(isEditorPreviewRequest("/empresas?editor_preview=0")).toBe(false);
    expect(isEditorPreviewRequest("/empresas?editor_preview=1&x=2")).toBe(true);
    expect(isEditorPreviewRequest(undefined)).toBe(false);
  });
});
