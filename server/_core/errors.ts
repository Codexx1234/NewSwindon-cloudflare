export type AppErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

const statusByCode: Record<AppErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
};

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly statusCode: number;
  readonly expose: boolean;

  constructor(
    code: AppErrorCode,
    message: string,
    options?: { cause?: unknown; expose?: boolean }
  ) {
    super(message, { cause: options?.cause });
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusByCode[code];
    this.expose = options?.expose ?? this.statusCode < 500;
  }
}

export class ValidationError extends AppError {
  constructor(message = "Solicitud inválida") {
    super("BAD_REQUEST", message);
    this.name = "ValidationError";
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "No autenticado") {
    super("UNAUTHORIZED", message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Acceso denegado") {
    super("FORBIDDEN", message);
    this.name = "ForbiddenError";
  }
}

export function toPublicError(error: unknown) {
  if (error instanceof AppError && error.expose) {
    return {
      statusCode: error.statusCode,
      code: error.code,
      message: error.message,
    };
  }
  return {
    statusCode: 500,
    code: "INTERNAL_ERROR" as const,
    message: "Error interno del servidor",
  };
}
