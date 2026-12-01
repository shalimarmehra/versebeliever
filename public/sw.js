/**
 * Conservative Production Service Worker for VerseFlow
 *
 * - Never pre-downloads full Bible datasets onto user storage.
 * - Uses network-first for app pages and `/api/bible/*` GET responses with bounded cache cap.
 * - Only registered in production builds so development HMR stays untouched.
 */

const CACHE_NAME = "verseflow-runtime-v1";
const MAX_CACHED_REQUESTS = 80;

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

  // Never intercept search queries across large terms in SW cache unnecessarily if non-bible
  const isAppNavigation = req.mode === "navigate";
  const isBibleGet =
    url.pathname === "/api/bible/chapter" ||
    url.pathname === "/api/bible/books" ||
    url.pathname === "/api/bible/translations";
  const isStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname === "/manifest.webmanifest";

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

  // Network-first with clean cached fallback for offline navigations and Bible API reads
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
