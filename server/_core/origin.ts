type HeaderAccessor = {
  get?(name: string): string | undefined;
  protocol?: string;
  headers?: Headers | Record<string, string | string[] | undefined>;
  url?: string;
};

function readHeader(req: HeaderAccessor, name: string): string | undefined {
  if (typeof req.get === "function") return req.get(name);
  const headers = req.headers;
  if (!headers) return undefined;
  if (headers instanceof Headers) return headers.get(name) ?? undefined;
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target) {
      return Array.isArray(value) ? value[0] : value;
    }
  }
  return undefined;
}

function normalizedOrigin(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return `${url.protocol}//${url.host}`;
  } catch {
    return null;
  }
}

export function isAllowedMutationOrigin(
  req: HeaderAccessor,
  publicSiteUrl = ""
) {
  const fetchSite = readHeader(req, "sec-fetch-site")?.toLowerCase();
  if (fetchSite === "cross-site") return false;

  const origin = readHeader(req, "origin");
  // Requests without Origin include server-to-server integrations and CLI smoke tests.
  if (!origin) return true;

  let requestOrigin: string | null = null;
  const requestHost = readHeader(req, "host");
  if (requestHost) {
    const forwardedProto = readHeader(req, "x-forwarded-proto")
      ?.split(",")[0]
      ?.trim();
    const requestProtocol =
      forwardedProto?.toLowerCase() === "https"
        ? "https"
        : (req.protocol ??
          (req.url?.startsWith("https://") ? "https" : "http"));
    if (requestProtocol === "http" || requestProtocol === "https") {
      requestOrigin = `${requestProtocol}://${requestHost}`;
    }
  } else if (req.url) {
    requestOrigin = normalizedOrigin(req.url);
  }

  if (!requestOrigin) return false;

  const allowedOrigins = new Set([requestOrigin]);
  const configuredOrigin = publicSiteUrl
    ? normalizedOrigin(publicSiteUrl)
    : null;
  if (configuredOrigin) allowedOrigins.add(configuredOrigin);

  const normalizedRequestOrigin = normalizedOrigin(origin);
  return Boolean(
    normalizedRequestOrigin && allowedOrigins.has(normalizedRequestOrigin)
  );
}
