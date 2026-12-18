import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import type { User } from "../../drizzle/schema";
import type { CookieOptions } from "./cookies";
import { sdk } from "./sdk";

export type TrpcRequest = {
  headers: Headers | Record<string, string | string[] | undefined>;
  protocol?: string;
  url?: string;
  ip?: string;
  socket?: { remoteAddress?: string };
};

export type TrpcResponse = {
  cookie?: (name: string, value: string, options: CookieOptions) => void;
  clearCookie: (name: string, options: CookieOptions) => void;
};

export type TrpcContext = {
  req: TrpcRequest;
  res: TrpcResponse;
  user: User | null;
};

function toCookieSerializeOptions(options: CookieOptions) {
  return {
    domain: options.domain,
    httpOnly: options.httpOnly,
    path: options.path,
    sameSite: options.sameSite,
    secure: options.secure,
    maxAge:
      typeof options.maxAge === "number"
        ? Math.floor(options.maxAge / 1_000)
        : undefined,
  };
}

function serializeCookie(name: string, value: string, options: CookieOptions, clear = false) {
  const attributes = toCookieSerializeOptions(options);
  const parts = [`${name}=${encodeURIComponent(value)}`];
  if (attributes.domain) parts.push(`Domain=${attributes.domain}`);
  if (attributes.path) parts.push(`Path=${attributes.path}`);
  if (attributes.maxAge !== undefined) parts.push(`Max-Age=${clear ? 0 : attributes.maxAge}`);
  if (clear) parts.push(`Expires=${new Date(0).toUTCString()}`);
  if (attributes.httpOnly) parts.push("HttpOnly");
  if (attributes.secure) parts.push("Secure");
  if (attributes.sameSite) {
    parts.push(`SameSite=${attributes.sameSite[0].toUpperCase()}${attributes.sameSite.slice(1)}`);
  }
  return parts.join("; ");
}

export async function createFetchContext(
  opts: FetchCreateContextFnOptions
): Promise<TrpcContext> {
  const user = await sdk.authenticateRequest(opts.req);

  return {
    req: {
      headers: opts.req.headers,
      url: opts.req.url,
      protocol: opts.req.url.startsWith("https://") ? "https" : "http",
      ip:
        opts.req.headers.get("cf-connecting-ip") ??
        opts.req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
        "unknown",
    },
    res: {
      cookie: (name, value, options) => {
        opts.resHeaders.append("Set-Cookie", serializeCookie(name, value, options));
      },
      clearCookie: (name, options) => {
        opts.resHeaders.append("Set-Cookie", serializeCookie(name, "", options, true));
      },
    },
    user,
  };
}

export async function createContext({ req, res }: CreateExpressContextOptions): Promise<TrpcContext> {
  const user = await sdk.authenticateRequest(req);
  return {
    req: {
      headers: req.headers,
      protocol: req.protocol,
      url: req.originalUrl,
      ip: req.ip,
      socket: { remoteAddress: req.socket.remoteAddress },
    },
    res: {
      cookie: (name, value, options) => {
        res.cookie(name, value, {
          ...options,
          maxAge: options.maxAge,
        });
      },
      clearCookie: (name, options) => {
        res.clearCookie(name, options);
      },
    },
    user,
  };
}
