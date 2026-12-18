import { serialize } from "cookie";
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
        opts.resHeaders.append(
          "Set-Cookie",
          serialize(name, value, toCookieSerializeOptions(options))
        );
      },
      clearCookie: (name, options) => {
        opts.resHeaders.append(
          "Set-Cookie",
          serialize(name, "", {
            ...toCookieSerializeOptions(options),
            maxAge: 0,
            expires: new Date(0),
          })
        );
      },
    },
    user,
  };
}
