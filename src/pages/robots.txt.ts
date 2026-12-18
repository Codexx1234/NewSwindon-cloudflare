import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL("https://newswindon.com");
  const sitemap = new URL("/sitemap.xml", base).href;

  return new Response(`User-agent: *\nAllow: /\nDisallow: /editar\nDisallow: /api\nSitemap: ${sitemap}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
