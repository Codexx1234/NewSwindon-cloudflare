import { logger, serializeError } from "./logger";

export function initObservability() {
  return false;
}

export function captureException(
  error: unknown,
  context?: Record<string, unknown>
) {
  logger.error(
    { err: serializeError(error), ...context },
    "Unhandled application error"
  );
}

export function flushObservability() {
  return Promise.resolve(true);
}
