import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { createFetchContext } from "./_core/context";
import { applyWorkerEnv, ENV } from "./_core/env";
import { logger, serializeError } from "./_core/logger";
import { captureException } from "./_core/observability";
import { isAllowedMutationOrigin } from "./_core/origin";
import { sdk } from "./_core/sdk";
import {
  checkDatabaseHealth,
  recordPerformanceVital,
  runWithDatabase,
} from "./db";
import { appRouter } from "./routers";
import {
  readImageFromR2,
  uploadImageToR2,
  type R2BucketLike,
} from "./storage";

export interface WorkerEnv {
  ASSETS: {
    fetch: (request: Request | string) => Promise<Response>;
  };
  HYPERDRIVE?: {
    connectionString: string;
  };
  MEDIA_BUCKET?: R2BucketLike;
  NODE_ENV?: string;
  PUBLIC_SITE_URL?: string;
  VITE_APP_ID?: string;
  JWT_SECRET?: string;
  EDITOR_ACCESS_CODE?: string;
  SESSION_TTL_SECONDS?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  DATA_ENCRYPTION_KEY?: string;
  [key: string]: unknown;
}

type ExecutionContextLike = {
  waitUntil: (promise: Promise<unknown>) => void;
  passThroughOnException?: () => void;
};

const STATIC_FILE_EXTENSION_RE =
  /\.(?:css|js|mjs|json|xml|txt|ico|svg|png|jpe?g|webp|avif|gif|woff2?|ttf|map)$/i;

const MAX_API_BODY_BYTES = 1_000_000;
const MAX_UPLOAD_BODY_BYTES = 8_000_000;

type RouteSeo = {
  title: string;
  description: string;
};

type HtmlElementLike = {
  setInnerContent(content: string): void;
  setAttribute(name: string, value: string): void;
};

type HtmlRewriterLike = {
  on(
    selector: string,
    handlers: { element(element: HtmlElementLike): void }
  ): HtmlRewriterLike;
  transform(response: Response): Response;
};

type HtmlRewriterConstructor = new () => HtmlRewriterLike;

const ROUTE_SEO: Record<string, RouteSeo> = {
  "/": {
    title: "Instituto de inglés en Carapachay | NewSwindon",
    description:
      "Aprendé inglés en NewSwindon, academia de Carapachay con propuestas para todas las edades, Cambridge e inglés para empresas.",
  },
  "/cursos": {
    title: "Cursos de inglés en Carapachay | NewSwindon",
    description:
      "Cursos de inglés para niños, adolescentes, adultos, conversación, Cambridge e inglés laboral en NewSwindon Carapachay.",
  },
  "/cambridge": {
    title: "Preparación Cambridge en Carapachay | NewSwindon",
    description:
      "Preparación para exámenes Cambridge con práctica de speaking, listening, writing, reading, simulacros y seguimiento.",
  },
  "/ingles-para-ninos": {
    title: "Inglés para niños desde los 3 años | NewSwindon",
    description:
      "Inglés para niños desde los 3 años, con propuestas por etapa, grupos reducidos y acompañamiento cercano en Carapachay.",
  },
  "/ingles-adolescentes-adultos": {
    title: "Inglés para adolescentes y adultos | NewSwindon",
    description:
      "Cursos de inglés general para adolescentes y adultos, con seguimiento por nivel y práctica para comunicarse con seguridad.",
  },
  "/conversacion": {
    title: "Talleres de conversación en inglés | NewSwindon",
    description:
      "Práctica guiada de conversación en inglés para ampliar vocabulario, ordenar ideas y hablar con más naturalidad.",
  },
  "/profesorados-traductorado": {
    title: "Inglés para profesorados y traductorado | NewSwindon",
    description:
      "Formación académica en inglés para fortalecer comprensión, escritura y expresión oral antes de ingresar a profesorados o traductorado.",
  },
  "/empresas": {
    title: "Inglés para empresas y equipos | NewSwindon",
    description:
      "Programas de inglés para empresas con diagnóstico inicial, contenidos a medida y seguimiento para equipos y profesionales.",
  },
  "/legal": {
    title: "Privacidad y términos de uso | NewSwindon",
    description:
      "Información sobre privacidad, uso del sitio y formularios de contacto de NewSwindon.",
  },
};

function routeSeo(pathname: string): RouteSeo {
  const normalizedPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  return ROUTE_SEO[normalizedPath] ?? ROUTE_SEO["/"];
}

function transformRouteSeo(request: Request, response: Response): Response {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) return response;

  const HtmlRewriter = (globalThis as typeof globalThis & {
    HTMLRewriter?: HtmlRewriterConstructor;
  }).HTMLRewriter;
  if (!HtmlRewriter) return response;

  const url = new URL(request.url);
  const seo = routeSeo(url.pathname);
  const normalizedPath =
    url.pathname === "/" ? "/" : url.pathname.replace(/\/+$/, "");
  const canonicalUrl = `https://newswindon.com${normalizedPath === "/" ? "" : normalizedPath}`;
  const isCanonicalHost =
    url.hostname === "newswindon.com" || url.hostname === "www.newswindon.com";
  const robots = isCanonicalHost ? "index, follow" : "noindex, nofollow";

  const rewriter = new HtmlRewriter()
    .on("title", {
      element(element) {
        element.setInnerContent(seo.title);
      },
    })
    .on('meta[name="description"]', {
      element(element) {
        element.setAttribute("content", seo.description);
      },
    })
    .on('meta[name="robots"]', {
      element(element) {
        element.setAttribute("content", robots);
      },
    })
    .on('meta[property="og:title"]', {
      element(element) {
        element.setAttribute("content", seo.title);
      },
    })
    .on('meta[property="og:description"]', {
      element(element) {
        element.setAttribute("content", seo.description);
      },
    })
    .on('meta[property="og:url"]', {
      element(element) {
        element.setAttribute("content", canonicalUrl);
      },
    })
    .on('meta[name="twitter:title"]', {
      element(element) {
        element.setAttribute("content", seo.title);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(element) {
        element.setAttribute("content", seo.description);
      },
    })
    .on('link[rel="canonical"]', {
      element(element) {
        element.setAttribute("href", canonicalUrl);
      },
    });

  const transformed = rewriter.transform(response);
  if (isCanonicalHost) return transformed;

  const headers = new Headers(transformed.headers);
  headers.set("x-robots-tag", "noindex, nofollow");
  return new Response(transformed.body, {
    status: transformed.status,
    statusText: transformed.statusText,
    headers,
  });
}

let databaseReadyPromise: Promise<void> | null = null;

function ensureDatabaseReady(connectionString: string) {
  if (!databaseReadyPromise) {
    // Hyperdrive is the production query path. Schema migrations and seed data
    // must run separately against the Neon database, not on every Worker cold start.
    databaseReadyPromise = runWithDatabase(connectionString, checkDatabaseHealth).catch(error => {
      databaseReadyPromise = null;
      logger.error(
        { err: serializeError(error) },
        "Database connection check failed"
      );
      throw error;
    });
  }
  return databaseReadyPromise;
}

function buildCspHeader(allowSameOriginFrame: boolean) {
  return [
    "default-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https: blob:",
    "script-src 'self' 'unsafe-inline'",
    "connect-src 'self'",
    "frame-src 'self' https://www.google.com https://maps.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "manifest-src 'self'",
    `frame-ancestors ${allowSameOriginFrame ? "'self'" : "'none'"}`,
  ].join("; ");
}

function withSecurityHeaders(
  response: Response,
  requestId: string,
  allowSameOriginFrame: boolean,
  extraHeaders?: Record<string, string>
): Response {
  const headers = new Headers(response.headers);
  headers.set("x-request-id", requestId);
  headers.set("x-content-type-options", "nosniff");
  headers.set("x-permitted-cross-domain-policies", "none");
  headers.set("x-download-options", "noopen");
  headers.set("cross-origin-opener-policy", "same-origin");
  headers.set("cross-origin-resource-policy", "same-origin");
  headers.set("origin-agent-cluster", "?1");
  headers.set("referrer-policy", "strict-origin-when-cross-origin");
  headers.set(
    "permissions-policy",
    "camera=(), microphone=(), geolocation=(), usb=(), bluetooth=(), display-capture=()"
  );
  headers.set(
    "strict-transport-security",
    "max-age=31536000; includeSubDomains; preload"
  );
  headers.set("content-security-policy", buildCspHeader(allowSameOriginFrame));
  headers.set("x-frame-options", allowSameOriginFrame ? "SAMEORIGIN" : "DENY");
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      headers.set(key, value);
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

async function handleImageUpload(
  request: Request,
  env: WorkerEnv
): Promise<Response> {
  if (!isAllowedMutationOrigin(request, ENV.publicSiteUrl)) {
    return jsonResponse({ error: "Origen no permitido" }, 403);
  }

  const user = await sdk.authenticateRequest(request);
  if (!user || (user.role !== "admin" && user.role !== "super_admin")) {
    return jsonResponse({ error: "Se requiere una sesión válida" }, 401);
  }

  if (!env.MEDIA_BUCKET) {
    logger.error("R2 MEDIA_BUCKET binding is not configured");
    return jsonResponse(
      { error: "El almacenamiento de imágenes no está configurado" },
      503
    );
  }

  let body: { image?: unknown };
  try {
    body = (await request.json()) as { image?: unknown };
  } catch {
    return jsonResponse({ error: "El cuerpo de la solicitud no es válido" }, 400);
  }

  if (typeof body.image !== "string") {
    return jsonResponse({ error: "Faltan datos de la imagen" }, 400);
  }

  try {
    const uploaded = await uploadImageToR2(env.MEDIA_BUCKET, body.image);
    return jsonResponse({ url: uploaded.url }, 200);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al subir la imagen";
    const isClientError =
      message.includes("Formato") ||
      message.includes("imagen") ||
      message.includes("5 MB");
    return jsonResponse({ error: message }, isClientError ? 400 : 500);
  }
}

async function handlePerformanceVitals(request: Request): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "Métrica inválida" }, 400);
  }

  const metricName =
    typeof body.metricName === "string" ? body.metricName.toUpperCase() : "";
  const metricValue =
    typeof body.metricValue === "number"
      ? body.metricValue
      : Number(body.metricValue);
  const rating = typeof body.rating === "string" ? body.rating : "";
  const pagePath = typeof body.pagePath === "string" ? body.pagePath : "";
  const navigationType =
    typeof body.navigationType === "string" ? body.navigationType : null;

  const validMetric = new Set(["CLS", "INP", "LCP", "FCP", "TTFB"]).has(
    metricName
  );
  const validRating = new Set(["good", "needs-improvement", "poor"]).has(
    rating
  );
  const validPath = /^\/[A-Za-z0-9_./-]{0,180}$/.test(pagePath);

  if (
    !validMetric ||
    !Number.isFinite(metricValue) ||
    metricValue < 0 ||
    metricValue > 10_000_000 ||
    !validRating ||
    !validPath
  ) {
    return jsonResponse({ error: "Métrica inválida" }, 400);
  }

  try {
    await recordPerformanceVital({
      metricName,
      metricValue,
      rating,
      pagePath,
      navigationType: navigationType?.slice(0, 40) ?? null,
    });
    return jsonResponse({ accepted: true }, 202);
  } catch (error) {
    captureException(error, { route: "/api/performance/vitals", metricName });
    return jsonResponse({ error: "No se pudo registrar la métrica" }, 503);
  }
}

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx: ExecutionContextLike
  ): Promise<Response> {
    applyWorkerEnv(env);

    const url = new URL(request.url);
    const pathname = url.pathname;
    const isApiRequest = pathname.startsWith("/api/");
    const isUploadRequest = pathname === "/api/upload";
    const requestContentLength = Number(request.headers.get("content-length") ?? 0);
    const maxBodyBytes = isUploadRequest
      ? MAX_UPLOAD_BODY_BYTES
      : isApiRequest
        ? MAX_API_BODY_BYTES
        : 0;
    if (
      maxBodyBytes > 0 &&
      Number.isFinite(requestContentLength) &&
      requestContentLength > maxBodyBytes
    ) {
      return withSecurityHeaders(
        jsonResponse({ error: "La solicitud es demasiado grande" }, 413),
        globalThis.crypto.randomUUID(),
        false,
        { "cache-control": "no-store" }
      );
    }
    const suppliedId = request.headers.get("x-request-id");
    const requestId =
      suppliedId && /^[A-Za-z0-9._-]{1,64}$/.test(suppliedId)
        ? suppliedId
        : globalThis.crypto.randomUUID();
    const connectionString = env.HYPERDRIVE?.connectionString ?? ENV.databaseUrl;
    const databaseReady = ensureDatabaseReady(connectionString);

    try {
      if (pathname === "/health" || pathname.startsWith("/api/trpc")) {
        await databaseReady;
      } else {
        ctx.waitUntil(databaseReady.catch(() => undefined));
      }

      // Serve R2 uploaded images under /uploads/*
      if (
        (request.method === "GET" || request.method === "HEAD") &&
        pathname.startsWith("/uploads/")
      ) {
        if (!env.MEDIA_BUCKET) {
          return withSecurityHeaders(
            new Response("Not Found", { status: 404 }),
            requestId,
            false
          );
        }
        const filename = pathname.slice("/uploads/".length);
        const imageResponse = await readImageFromR2(env.MEDIA_BUCKET, filename);
        if (imageResponse) {
          return withSecurityHeaders(imageResponse, requestId, false);
        }
      }

      // Health check
      if (pathname === "/health") {
        try {
          await runWithDatabase(connectionString, () => checkDatabaseHealth());
          return withSecurityHeaders(
            jsonResponse({ status: "ok", database: "ok" }, 200),
            requestId,
            false
          );
        } catch (error) {
          captureException(error, { route: "/health", check: "database" });
          return withSecurityHeaders(
            jsonResponse({ status: "degraded", database: "unavailable" }, 503),
            requestId,
            false
          );
        }
      }

      // API origin check for browser mutations
      if (
        pathname.startsWith("/api/") &&
        ["POST", "PUT", "PATCH", "DELETE"].includes(request.method) &&
        !isAllowedMutationOrigin(request, ENV.publicSiteUrl)
      ) {
        return withSecurityHeaders(
          jsonResponse({ error: "Origen no permitido" }, 403),
          requestId,
          false,
          { "cache-control": "no-store" }
        );
      }

      // Image upload to R2 (protected)
      if (pathname === "/api/upload" && request.method === "POST") {
        const uploadResponse = await runWithDatabase(connectionString, () =>
          handleImageUpload(request, env)
        );
        return withSecurityHeaders(uploadResponse, requestId, false, {
          "cache-control": "no-store",
        });
      }

      // Web Vitals ingestion
      if (pathname === "/api/performance/vitals" && request.method === "POST") {
        const vitalsResponse = await runWithDatabase(connectionString, () =>
          handlePerformanceVitals(request)
        );
        return withSecurityHeaders(vitalsResponse, requestId, false, {
          "cache-control": "no-store",
        });
      }

      // tRPC API
      if (pathname.startsWith("/api/trpc")) {
        const trpcResponse = await runWithDatabase(connectionString, () =>
          fetchRequestHandler({
            endpoint: "/api/trpc",
            req: request,
            router: appRouter,
            createContext: createFetchContext,
          })
        );
        return withSecurityHeaders(trpcResponse, requestId, false, {
          "cache-control": "no-store",
        });
      }

      // Static assets (Astro _astro/*, Vite assets/*, public files)
      if (
        pathname.startsWith("/_astro/") ||
        pathname.startsWith("/assets/") ||
        STATIC_FILE_EXTENSION_RE.test(pathname)
      ) {
        const assetResponse = await env.ASSETS.fetch(request);
        if (assetResponse.status !== 404) {
          return withSecurityHeaders(assetResponse, requestId, false);
        }
      }

      // SPA routes (/editar, /cursos, /cambridge, etc.)
      if (request.method === "GET" || request.method === "HEAD") {
        // Ask Cloudflare Assets for the original route. Requesting
        // /index.html here causes Assets to canonicalize back to /, which
        // loops through this Worker forever.
        const spaResponse = transformRouteSeo(
          request,
          await env.ASSETS.fetch(request)
        );
        const editorPreviewRequested = url.searchParams.get("editor_preview") === "1";
        const previewUser = editorPreviewRequested
          ? await sdk.authenticateRequest(request)
          : null;
        const allowSameOriginFrame = Boolean(
          previewUser &&
            (previewUser.role === "admin" || previewUser.role === "super_admin")
        );
        return withSecurityHeaders(spaResponse, requestId, allowSameOriginFrame, {
          "cache-control": "no-cache",
        });
      }

      return withSecurityHeaders(
        new Response("Not Found", { status: 404 }),
        requestId,
        false
      );
    } catch (error) {
      logger.error(
        { err: serializeError(error), requestId, pathname },
        "Unhandled Worker error"
      );
      captureException(error, { requestId, pathname });
      return withSecurityHeaders(
        jsonResponse({ error: "Error interno del servidor" }, 500),
        requestId,
        false
      );
    }
  },
};
