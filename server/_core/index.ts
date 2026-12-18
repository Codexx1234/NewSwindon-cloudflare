import "dotenv/config";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import compression from "compression";
import crypto from "crypto";
import express from "express";
import fs from "fs";
import helmet from "helmet";
import { createServer } from "http";
import net from "net";
import path from "path";
import sharp from "sharp";
import { appRouter } from "../routers";
import {
  checkDatabaseHealth,
  closeDatabase,
  recordPerformanceVital,
  runMigrations,
} from "../db";
import { seedComplete } from "../seed-complete";
import { setupAstro } from "./astro";
import { createContext } from "./context";
import { ENV } from "./env";
import { toPublicError } from "./errors";
import { fetchWithTimeout } from "./http";
import { logger, requestContext, serializeError } from "./logger";
import {
  captureException,
  flushObservability,
  initObservability,
} from "./observability";
import { isAllowedMutationOrigin } from "./origin";
import {
  authRateLimiter,
  chatbotRateLimiter,
  contactRateLimiter,
  globalRateLimiter,
  vitalsRateLimiter,
} from "./rateLimit";
import { closeRedis, getRedisStatus } from "./redis";
import { sdk } from "./sdk";
import { serveStatic, setupVite } from "./vite";

const CLOUDINARY_TIMEOUT_MS = 12_000;

async function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const probe = net.createServer();
    probe.once("error", () => resolve(false));
    probe.listen(port, "127.0.0.1", () => {
      probe.close(() => resolve(true));
    });
  });
}

async function findAvailablePort(startPort = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port += 1) {
    if (await isPortAvailable(port)) return port;
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

function getPreferredPort() {
  const rawPort = process.env.PORT ?? "3000";
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }
  return port;
}

function productionHttpsOrigin(req: express.Request) {
  if (ENV.publicSiteUrl) return new URL(ENV.publicSiteUrl).origin;

  const host = req.get("host");
  if (!host || !/^[A-Za-z0-9.-]+(?::\d{1,5})?$/.test(host)) return null;
  return `https://${host}`;
}

async function listen(
  server: ReturnType<typeof createServer>,
  port: number
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const onError = (error: Error) => reject(error);
    server.once("error", onError);
    server.listen(port, () => {
      server.off("error", onError);
      resolve();
    });
  });
}

async function startServer() {
  initObservability();

  // Render prepares the schema during the guarded build step. Production cold
  // starts only verify connectivity; local/dev remain self-initializing.
  if (ENV.isProduction) {
    await checkDatabaseHealth();
  } else {
    await runMigrations();
    await seedComplete();
  }

  const app = express();
  app.set("trust proxy", 1);
  const server = createServer(app);
  const startedAt = Date.now();

  // Correlation IDs and structured request logging without cookies or payloads.
  app.use((req, res, next) => {
    const suppliedId = req.get("x-request-id");
    const requestId =
      suppliedId && /^[A-Za-z0-9._-]{1,64}$/.test(suppliedId)
        ? suppliedId
        : crypto.randomUUID();
    res.setHeader("x-request-id", requestId);
    const requestStartedAt = Date.now();
    res.on("finish", () => {
      logger.info(
        {
          ...requestContext(req),
          requestId,
          statusCode: res.statusCode,
          durationMs: Date.now() - requestStartedAt,
        },
        "request completed"
      );
    });
    next();
  });

  // Render terminates TLS in front of Express. Never build the redirect from an
  // unvalidated Host header when a canonical public URL is configured.
  if (ENV.isProduction && process.env.E2E_TEST !== "true") {
    app.use((req, res, next) => {
      if (req.secure) return next();

      const targetOrigin = productionHttpsOrigin(req);
      if (!targetOrigin) return res.status(400).send("Solicitud inválida");
      return res.redirect(308, `${targetOrigin}${req.originalUrl}`);
    });
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: [
            "'self'",
            "'unsafe-inline'",
            "https://fonts.googleapis.com",
          ],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:", "https:", "blob:"],
          // Astro SSR currently emits small inline bootstrap scripts for islands.
          scriptSrc: ["'self'", "'unsafe-inline'"],
          connectSrc: ["'self'"],
          frameSrc: [
            "'self'",
            "https://www.google.com",
            "https://maps.google.com",
          ],
          frameAncestors: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false,
      referrerPolicy: {
        policy: "strict-origin-when-cross-origin",
      },
      hsts: {
        maxAge: 31_536_000,
        includeSubDomains: true,
        preload: true,
      },
    })
  );

  // The live-editor preview alone may be embedded by the same origin.
  app.use((req, res, next) => {
    if (
      req.method === "GET" &&
      ["/", "/empresas"].includes(req.path) &&
      req.query.editor_preview === "1"
    ) {
      const policy = res.getHeader("Content-Security-Policy");
      if (typeof policy === "string") {
        res.setHeader(
          "Content-Security-Policy",
          policy.replace("frame-ancestors 'none'", "frame-ancestors 'self'")
        );
      }
      res.setHeader("X-Frame-Options", "SAMEORIGIN");
    }
    next();
  });

  app.use(compression({ threshold: 1024 }));

  // Image uploads are authenticated and parsed independently so the general API
  // does not need a multi-megabyte JSON limit.
  app.post(
    "/api/upload",
    authRateLimiter,
    express.json({ limit: "7mb" }),
    async (req, res) => {
      try {
        if (!isAllowedMutationOrigin(req, ENV.publicSiteUrl)) {
          return res.status(403).json({ error: "Origen no permitido" });
        }

        const user = await sdk.authenticateRequest(req);
        if (!user || (user.role !== "admin" && user.role !== "super_admin")) {
          return res
            .status(401)
            .json({ error: "Se requiere una sesión de administrador" });
        }

        const { image } = req.body as { image?: unknown };
        if (typeof image !== "string") {
          return res.status(400).json({ error: "Faltan datos de la imagen" });
        }

        const matches = image.match(
          /^data:image\/(jpeg|jpg|png|webp|gif);base64,([A-Za-z0-9+/=]+)$/i
        );
        if (!matches) {
          return res.status(400).json({ error: "Formato de imagen inválido" });
        }

        const buffer = Buffer.from(matches[2], "base64");
        const maxSize = 5 * 1024 * 1024;
        if (buffer.length === 0 || buffer.length > maxSize) {
          return res
            .status(400)
            .json({ error: "La imagen debe pesar entre 1 byte y 5 MB" });
        }

        const metadata = await sharp(buffer).metadata();
        if (
          !metadata.format ||
          !["jpeg", "png", "webp", "gif"].includes(metadata.format) ||
          !metadata.width ||
          !metadata.height ||
          metadata.width > 5_000 ||
          metadata.height > 5_000
        ) {
          return res.status(400).json({
            error: "La imagen no es válida o supera las dimensiones permitidas",
          });
        }

        const optimizedBuffer = await sharp(buffer)
          .resize(1200, null, { withoutEnlargement: true })
          .webp({ quality: 80 })
          .toBuffer();

        const cloudinaryConfigured = Boolean(
          ENV.cloudinaryCloudName && ENV.cloudinaryUploadPreset
        );
        if (cloudinaryConfigured) {
          const formData = new FormData();
          formData.set(
            "file",
            new Blob([optimizedBuffer], { type: "image/webp" }),
            "newswindon.webp"
          );
          formData.set("upload_preset", ENV.cloudinaryUploadPreset);
          formData.set("folder", "newswindon");

          const cloudinaryResponse = await fetchWithTimeout(
            `https://api.cloudinary.com/v1_1/${ENV.cloudinaryCloudName}/image/upload`,
            { method: "POST", body: formData },
            CLOUDINARY_TIMEOUT_MS
          );
          const cloudinaryBody = (await cloudinaryResponse
            .json()
            .catch(() => ({}))) as {
            secure_url?: string;
            error?: { message?: string };
          };

          if (cloudinaryResponse.ok && cloudinaryBody.secure_url) {
            return res.json({ url: cloudinaryBody.secure_url });
          }

          logger.warn(
            { providerError: cloudinaryBody.error?.message },
            "Cloudinary upload failed"
          );
          if (ENV.isProduction) {
            return res.status(502).json({
              error:
                "El almacenamiento de imágenes no está disponible temporalmente",
            });
          }
        } else if (ENV.isProduction) {
          logger.error(
            "Persistent image storage is not configured in production"
          );
          return res.status(503).json({
            error: "El almacenamiento de imágenes no está configurado",
          });
        }

        // Local filesystem fallback is development-only. Render's web filesystem
        // is ephemeral and must never be reported as durable storage.
        const fileName = `${crypto.randomUUID()}.webp`;
        const uploadDir = path.join(
          process.cwd(),
          "client",
          "public",
          "uploads"
        );
        const uploadPath = path.join(uploadDir, fileName);
        await fs.promises.mkdir(uploadDir, { recursive: true });
        await fs.promises.writeFile(uploadPath, optimizedBuffer);

        return res.json({ url: `/uploads/${fileName}` });
      } catch (error) {
        logger.error({ err: serializeError(error) }, "Image upload failed");
        return res.status(500).json({ error: "Error al subir la imagen" });
      }
    }
  );

  app.use(express.json({ limit: "512kb" }));
  app.use(express.urlencoded({ limit: "128kb", extended: true }));

  // APIs are never cached. Browser mutations must come from an allowed origin.
  app.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    if (
      ["POST", "PUT", "PATCH", "DELETE"].includes(req.method) &&
      !isAllowedMutationOrigin(req, ENV.publicSiteUrl)
    ) {
      return res.status(403).json({ error: "Origen no permitido" });
    }
    return next();
  });

  app.get("/health", async (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    try {
      await checkDatabaseHealth();
      return res.status(200).json({
        status: "ok",
        database: "ok",
        cache: getRedisStatus(),
        uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
      });
    } catch (error) {
      captureException(error, { route: "/health", check: "database" });
      return res
        .status(503)
        .json({ status: "degraded", database: "unavailable" });
    }
  });

  app.post("/api/performance/vitals", vitalsRateLimiter, async (req, res) => {
    const body = req.body as Record<string, unknown>;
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
      return res.status(400).json({ error: "Métrica inválida" });
    }

    try {
      await recordPerformanceVital({
        metricName,
        metricValue,
        rating,
        pagePath,
        navigationType: navigationType?.slice(0, 40) ?? null,
      });
      return res.status(202).json({ accepted: true });
    } catch (error) {
      captureException(error, { route: "/api/performance/vitals", metricName });
      return res.status(503).json({ error: "No se pudo registrar la métrica" });
    }
  });

  app.use((_req, res, next) => {
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), usb=(), bluetooth=(), display-capture=()"
    );
    next();
  });

  app.use(globalRateLimiter);

  app.use("/api/trpc/contacts.submit", contactRateLimiter);
  app.use("/api/trpc/chatbot.ask", chatbotRateLimiter);

  // Existing development/legacy uploads can still be served. New production
  // uploads are never written here because Render's filesystem is ephemeral.
  const uploadsDir = path.join(process.cwd(), "client", "public", "uploads");
  if (!ENV.isProduction && !fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  if (fs.existsSync(uploadsDir)) {
    app.use(
      "/uploads",
      express.static(uploadsDir, {
        etag: true,
        maxAge: "7d",
        setHeaders: response => {
          response.setHeader(
            "Cache-Control",
            "public, max-age=604800, stale-while-revalidate=86400"
          );
        },
      })
    );
  }

  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    await setupAstro(app);
    serveStatic(app);
  }

  // Last barrier for uncaught Express/tRPC errors.
  app.use(
    (
      error: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (res.headersSent) return next(error);
      const parserError = error as { type?: string };
      if (parserError.type === "entity.too.large") {
        return res
          .status(413)
          .json({ error: "El payload supera el límite permitido" });
      }
      if (parserError.type === "entity.parse.failed") {
        return res
          .status(400)
          .json({ error: "El cuerpo de la solicitud no es válido" });
      }

      captureException(error, {
        ...requestContext(req),
        requestId: res.getHeader("x-request-id"),
      });
      const publicError = toPublicError(error);
      return res.status(publicError.statusCode).json({
        error: publicError.message,
        code: publicError.code,
      });
    }
  );

  const preferredPort = getPreferredPort();
  const port = ENV.isProduction
    ? preferredPort
    : await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    logger.warn(
      { preferredPort, port },
      "Preferred port is busy; using fallback port"
    );
  }

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Shutdown requested");
    const forceExit = setTimeout(() => {
      logger.error("Graceful shutdown timed out");
      process.exit(1);
    }, 10_000);
    forceExit.unref();

    try {
      await new Promise<void>((resolve, reject) => {
        server.close(error => (error ? reject(error) : resolve()));
      });
      await Promise.allSettled([
        closeRedis(),
        closeDatabase(),
        flushObservability(2_000),
      ]);
      clearTimeout(forceExit);
      logger.info("Graceful shutdown completed");
      process.exit(0);
    } catch (error) {
      clearTimeout(forceExit);
      captureException(error, { phase: "shutdown", signal });
      process.exit(1);
    }
  };

  process.once("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
  process.once("SIGINT", () => {
    void shutdown("SIGINT");
  });

  await listen(server, port);
  const protocol = ENV.isProduction ? "https" : "http";
  logger.info({ protocol, port }, "server started");
}

startServer().catch(async error => {
  captureException(error, { phase: "startup", error: serializeError(error) });
  await Promise.allSettled([
    closeRedis(),
    closeDatabase(),
    flushObservability(2_000),
  ]);
  process.exit(1);
});
