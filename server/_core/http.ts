const DEFAULT_EXTERNAL_REQUEST_TIMEOUT_MS = 10_000;

export class ExternalRequestTimeoutError extends Error {
  constructor(label: string, timeoutMs: number) {
    super(`${label} timed out after ${timeoutMs}ms`);
    this.name = "ExternalRequestTimeoutError";
  }
}

export async function fetchWithTimeout(
  input: string | URL | Request,
  init: RequestInit = {},
  timeoutMs = DEFAULT_EXTERNAL_REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new ExternalRequestTimeoutError(String(input), timeoutMs);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function withTimeout<T>(
  promise: Promise<T>,
  label: string,
  timeoutMs = DEFAULT_EXTERNAL_REQUEST_TIMEOUT_MS
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  return new Promise<T>((resolve, reject) => {
    timeoutId = setTimeout(() => {
      reject(new ExternalRequestTimeoutError(label, timeoutMs));
    }, timeoutMs);

    promise.then(
      value => {
        if (timeoutId) clearTimeout(timeoutId);
        resolve(value);
      },
      error => {
        if (timeoutId) clearTimeout(timeoutId);
        reject(error);
      }
    );
  });
}

export { DEFAULT_EXTERNAL_REQUEST_TIMEOUT_MS };
