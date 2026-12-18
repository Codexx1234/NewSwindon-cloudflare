import express, { type Express } from "express";
import fs from "fs";
import type { IncomingMessage, ServerResponse } from "http";
import path from "path";
import { pathToFileURL } from "url";
import { logger, serializeError } from "./logger";

type AstroHandler = (
  request: IncomingMessage,
  response: ServerResponse
) => void | Promise<void>;

type AstroEntry = {
  handler?: AstroHandler;
};

const publicRoutes = new Set(["/", "/empresas"]);

export function isEditorPreviewRequest(url: string | undefined) {
  if (!url) return false;
  try {
    return (
      new URL(url, "http://localhost").searchParams.get("editor_preview") ===
      "1"
    );
  } catch {
    return false;
  }
}

function shouldUseAstro(pathname: string) {
  return (
    publicRoutes.has(pathname) ||
    pathname.startsWith("/_astro/") ||
    pathname === "/_image"
  );
}

async function loadAstroEntry(entryPath: string): Promise<AstroEntry | null> {
  const previousAutostart = process.env.ASTRO_NODE_AUTOSTART;
  process.env.ASTRO_NODE_AUTOSTART = "disabled";

  try {
    const entry = (await import(pathToFileURL(entryPath).href)) as AstroEntry;
    if (typeof entry.handler !== "function") {
      throw new Error("Astro server entry does not export a handler");
    }
    logger.info("Astro SSR handler ready");
    return entry;
  } catch (error) {
    logger.error(
      { err: serializeError(error) },
      "Unable to load Astro SSR handler; public routes will use SPA fallback"
    );
    return null;
  } finally {
    if (previousAutostart === undefined) {
      delete process.env.ASTRO_NODE_AUTOSTART;
    } else {
      process.env.ASTRO_NODE_AUTOSTART = previousAutostart;
    }
  }
}

/**
 * Mounts the built Astro handler without taking ownership of API or admin routes.
 * Loading starts immediately but does not block the HTTP server from listening.
 */
export async function setupAstro(app: Express): Promise<boolean> {
  const entryPath = path.resolve(
    process.cwd(),
    "dist",
    "astro",
    "server",
    "entry.mjs"
  );

  if (!fs.existsSync(entryPath)) {
    logger.warn("Astro server build not found; using SPA fallback");
    return false;
  }

  const astroClientPath = path.resolve(
    process.cwd(),
    "dist",
    "astro",
    "client"
  );
  if (!fs.existsSync(astroClientPath)) {
    logger.warn("Astro client build not found; using SPA fallback");
    return false;
  }

  const entryPromise = loadAstroEntry(entryPath);

  app.use((req, res, next) => {
    if (
      (req.method !== "GET" && req.method !== "HEAD") ||
      !shouldUseAstro(req.path)
    ) {
      next();
      return;
    }

    const editorPreview = isEditorPreviewRequest(req.url);
    res.setHeader(
      "Cache-Control",
      editorPreview
        ? "no-store"
        : "public, max-age=60, stale-while-revalidate=300"
    );

    void entryPromise
      .then(entry => {
        if (!entry?.handler) {
          next();
          return;
        }
        return Promise.resolve(entry.handler(req, res)).catch(next);
      })
      .catch(next);
  });

  app.use(
    "/_astro",
    express.static(astroClientPath, {
      immutable: true,
      maxAge: "1y",
    })
  );
  app.use(
    express.static(astroClientPath, {
      index: false,
      maxAge: "1d",
      setHeaders: response => {
        response.setHeader(
          "Cache-Control",
          "public, max-age=86400, stale-while-revalidate=604800"
        );
      },
    })
  );

  logger.info("Astro public routes mounted; SSR handler warming in parallel");
  return true;
}
