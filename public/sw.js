const cacheName = "markdownviewer-pwa-v6";
const appShellUrls = [
  "/",
  "/workspace",
  "/zh-CN/workspace",
  "/manifest.webmanifest",
  "/favicon.ico",
  "/markdownviewer-icon.svg",
  "/markdownviewer-icon-192.png",
  "/markdownviewer-icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(appShellUrls))
      .catch(() => undefined)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key.startsWith("markdownviewer-pwa-") && key !== cacheName).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(event, "/workspace"));
    return;
  }

  if (isCacheableStaticAsset(url.pathname)) {
    event.respondWith(cacheFirst(event));
  }
});

function isCacheableStaticAsset(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    /\.(?:css|js|woff2?|png|jpg|jpeg|webp|svg|ico|webmanifest)$/.test(pathname)
  );
}

// Stream the response immediately. A slow or full disk must not block a
// successful navigation or force the offline fallback.
function cacheInBackground(event, response, cache) {
  if (!response.ok || /\bno-store\b/i.test(response.headers.get("cache-control") || "")) {
    return;
  }
  const copy = response.clone();
  event.waitUntil(
    Promise.resolve(cache || caches.open(cacheName))
      .then((store) => store.put(event.request, copy))
      .catch(() => undefined)
  );
}

async function networkFirst(event, fallbackUrl) {
  try {
    const response = await fetch(event.request);
    cacheInBackground(event, response);
    return response;
  } catch {
    const cache = await caches.open(cacheName);
    return (await cache.match(event.request)) ?? (await cache.match(fallbackUrl)) ?? Response.error();
  }
}

async function cacheFirst(event) {
  const cache = await caches.open(cacheName).catch(() => undefined);
  const cached = await cache?.match(event.request).catch(() => undefined);

  if (cached) {
    return cached;
  }

  const response = await fetch(event.request);
  cacheInBackground(event, response, cache);
  return response;
}
