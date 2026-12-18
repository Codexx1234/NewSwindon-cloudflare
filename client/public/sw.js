/* global self, caches, URL, fetch, Response */

const CACHE_NAME = "newswindon-static-v2";
const PUBLIC_FALLBACK_URLS = [
  "/",
  "/empresas",
  "/cursos",
  "/cambridge",
  "/ingles-para-ninos",
  "/ingles-adolescentes-adultos",
  "/conversacion",
  "/profesorados-traductorado",
  "/manifest.json",
  "/favicon.svg",
];
const PUBLIC_NAVIGATION_FALLBACKS = new Map([
  ["/", "/"],
  ["/empresas", "/empresas"],
  ["/empresas/", "/empresas"],
  ["/cursos", "/cursos"],
  ["/cursos/", "/cursos"],
  ["/cambridge", "/cambridge"],
  ["/cambridge/", "/cambridge"],
  ["/ingles-para-ninos", "/ingles-para-ninos"],
  ["/ingles-para-ninos/", "/ingles-para-ninos"],
  ["/ingles-adolescentes-adultos", "/ingles-adolescentes-adultos"],
  ["/ingles-adolescentes-adultos/", "/ingles-adolescentes-adultos"],
  ["/conversacion", "/conversacion"],
  ["/conversacion/", "/conversacion"],
  ["/profesorados-traductorado", "/profesorados-traductorado"],
  ["/profesorados-traductorado/", "/profesorados-traductorado"],
]);

self.addEventListener("install", event => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(cache => cache.addAll(PUBLIC_FALLBACK_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api")) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const fallback = PUBLIC_NAVIGATION_FALLBACKS.get(url.pathname);
        return fallback
          ? (await caches.match(fallback)) || Response.error()
          : Response.error();
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (!response.ok || response.type !== "basic") return response;
        const copy = response.clone();
        void caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        return response;
      });
    })
  );
});
