/**
 * Performance-Tuned Runtime Service Worker for VerseBeliever
 *
 * - Static bundles & icons: cache-first
 * - Immutable Bible API reads (/api/bible/chapter, books, translations): stale-while-revalidate (0ms cached playback)
 * - App page navigations: network-first with clean offline cached fallback
 */

const CACHE_NAME = "verseflow-runtime-v1";
const MAX_CACHED_REQUESTS = 140;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

async function trimCache(cache) {
  const keys = await cache.keys();
  if (keys.length > MAX_CACHED_REQUESTS) {
    const excess = keys.slice(0, keys.length - MAX_CACHED_REQUESTS);
    await Promise.all(excess.map((req) => cache.delete(req)));
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isAppNavigation =
    req.mode === "navigate" &&
    !url.pathname.startsWith("/api/") &&
    !url.pathname.startsWith("/_next/");
  const isBibleGet =
    url.pathname === "/api/bible/chapter" ||
    url.pathname === "/api/bible/books" ||
    url.pathname === "/api/bible/translations";
  const isStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/favicon.ico" ||
    url.pathname === "/icon.svg" ||
    url.pathname === "/apple-icon.png" ||
    url.pathname === "/icon-192.png" ||
    url.pathname === "/icon-512.png";

  if (!isAppNavigation && !isBibleGet && !isStaticAsset) return;

  if (isStaticAsset) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(req, copy);
              trimCache(cache);
            });
          }
          return res;
        });
      })
    );
    return;
  }

  if (isBibleGet) {
    // Stale-while-revalidate so revisited Bible chapters & book lists respond in ~0ms
    event.respondWith(
      caches.match(req).then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(req, copy);
                trimCache(cache);
              });
            }
            return res;
          })
          .catch(() => cached);

        return cached || networkFetch;
      })
    );
    return;
  }

  // Network-first with clean cached fallback for page navigations
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(req, copy);
            trimCache(cache);
          });
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
