import pino from "pino";

const redactPaths = [
  "req.headers.authorization",
  "req.headers.cookie",
  "headers.authorization",
  "headers.cookie",
  "password",
  "token",
  "accessToken",
  "refreshToken",
  "clientSecret",
  "googleClientSecret",
  "sentryDsn",
  "redisUrl",
  "email",
  "adminEmail",
  "initialAdminEmail",
  "replyTo",
  "phone",
  "message",
  "fullName",
  "companyName",
  "age",
  "currentLevel",
  "courseInterest",
  "user.email",
  "contact.email",
];

export const logger = pino({
  level:
    process.env.LOG_LEVEL ??
    (process.env.NODE_ENV === "test" ? "warn" : "info"),
  redact: {
    paths: redactPaths,
    censor: "[REDACTED]",
  },
  base: {
    service: "newswindon-web",
    environment: process.env.NODE_ENV ?? "development",
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

type SerializedError = {
  name?: string;
  message: string;
  code?: string;
  statusCode?: number;
  details?: Record<string, string | number | boolean | null>;
  stack?: string;
  cause?: SerializedError;
};

function sanitizeErrorText(value: string, maxLength: number): string {
  return value
    .replace(/params:[^]*$/i, "params: [REDACTED]")
    .replace(
      /(password|token|secret|authorization|cookie)\s*[:=]\s*[^,\s]+/gi,
      "$1=[REDACTED]"
    )
    .replace(/([a-z][a-z0-9+.-]*:\/\/[^:\s/]+:)[^@\s/]+@/gi, "$1[REDACTED]@")
    .replace(/([?&](?:key|token|api_key)=)[^&\s]+/gi, "$1[REDACTED]")
    .slice(0, maxLength);
}

function serializeErrorInternal(
  error: unknown,
  depth: number
): SerializedError {
  if (error instanceof Error) {
    const cause = (error as Error & { cause?: unknown }).cause;
    return {
      name: error.name,
      message: sanitizeErrorText(error.message, 500),
      ...(error.stack ? { stack: sanitizeErrorText(error.stack, 4_000) } : {}),
      ...(cause !== undefined && depth < 3
        ? { cause: serializeErrorInternal(cause, depth + 1) }
        : {}),
    };
  }

  if (error && typeof error === "object") {
    const record = error as Record<string, unknown>;
    const message =
      typeof record.message === "string"
        ? record.message
        : sanitizeErrorText(JSON.stringify(record), 500);
    const details: Record<string, string | number | boolean | null> = {};

    for (const key of [
      "name",
      "code",
      "statusCode",
      "status",
      "error",
      "reason",
    ]) {
      const value = record[key];
      if (
        value === null ||
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
      ) {
        details[key] =
          typeof value === "string" ? sanitizeErrorText(value, 500) : value;
      }
    }

    return {
      ...(typeof record.name === "string"
        ? { name: sanitizeErrorText(record.name, 120) }
        : {}),
      message: sanitizeErrorText(message, 500),
      ...(typeof record.code === "string"
        ? { code: sanitizeErrorText(record.code, 120) }
        : {}),
      ...(typeof record.statusCode === "number"
        ? { statusCode: record.statusCode }
        : typeof record.status === "number"
          ? { statusCode: record.status }
          : {}),
      ...(Object.keys(details).length > 0 ? { details } : {}),
    };
  }

  return { message: sanitizeErrorText(String(error), 500) };
}

export function serializeError(error: unknown): SerializedError {
  return serializeErrorInternal(error, 0);
}

export function requestContext(req: {
  method: string;
  originalUrl?: string;
  path?: string;
  headers: Record<string, unknown>;
}) {
  const rawPath = req.originalUrl ?? req.path ?? "";
  const pathOnly = rawPath.split(/[?#]/, 1)[0]?.slice(0, 300) ?? "";

  return {
    method: req.method,
    path: pathOnly,
    requestId:
      typeof req.headers["x-request-id"] === "string"
        ? req.headers["x-request-id"]
        : undefined,
  };
}
