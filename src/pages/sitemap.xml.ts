import type { APIRoute } from "astro";

const publicPaths = [
  "/",
  "/empresas",
  "/cursos",
  "/cambridge",
  "/ingles-para-ninos",
  "/ingles-adolescentes-adultos",
  "/conversacion",
  "/profesorados-traductorado",
  "/privacidad",
  "/cookies",
  "/terminos",
  "/reembolsos",
];

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL("https://newswindon.com");
  const urls = publicPaths
    .map((path) => {
      const loc = new URL(path, base).href;
      return `  <url><loc>${loc}</loc><changefreq>weekly</changefreq><priority>${path === "/" ? "1.0" : "0.8"}</priority></url>`;
    })
    .join("\n");

  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
