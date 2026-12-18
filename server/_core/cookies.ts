export type CookieOptions = {
  domain?: string;
  httpOnly: boolean;
  path: string;
  sameSite: "lax" | "strict" | "none";
  secure: boolean;
  maxAge?: number;
};

type CookieRequestLike = {
  protocol?: string;
  url?: string;
  headers: Headers | Record<string, string | string[] | undefined>;
};

function readHeader(req: CookieRequestLike, name: string): string | undefined {
  if (req.headers instanceof Headers) {
    return req.headers.get(name) ?? undefined;
  }
  const raw = req.headers[name] ?? req.headers[name.toLowerCase()];
  if (Array.isArray(raw)) return raw.join(",");
  return raw;
}

function isSecureRequest(req: CookieRequestLike) {
  if (req.protocol === "https") return true;
  if (req.url?.startsWith("https://")) return true;

  const forwardedProto = readHeader(req, "x-forwarded-proto");
  if (!forwardedProto) return false;

  return forwardedProto
    .split(",")
    .some(proto => proto.trim().toLowerCase() === "https");
}

export function getSessionCookieOptions(req: CookieRequestLike): CookieOptions {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: isSecureRequest(req),
  };
}
