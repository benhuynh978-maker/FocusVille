/* ============================================================
   FocusVille – Service Worker
   Enables offline access to the website.
   Bump CACHE_VERSION whenever you update files to force a refresh.
   ============================================================ */

const CACHE_VERSION = "focusville-v50";
const CACHE_NAME = `${CACHE_VERSION}`;

/* App shell: files REQUIRED for the site to run offline.
   Paths are relative to the location of service-worker.js (project root). */
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./src/views/dashboard.html",
  "./src/css/style.css",
  "./src/css/dashboard.css",
  "./AI/buddy-widget.css",
  "./src/js/main.js",
  "./src/js/dashboard.js",
  "./src/js/gemini-chat.js",
  "./AI/buddy-widget.js",
  "./src/js/maze-gen.js",
  "./src/js/offline-ready.js",
  "./src/css/offline-ready.css",
  "./manifest.webmanifest",
  "./assets/images/Hero.png",
  "./assets/pixel/home-banner.webp",
  "./assets/pixel/home-banner-dawn.webp",
  "./assets/pixel/home-banner-afternoon.webp",
  "./assets/pixel/home-banner-sunset.webp",
  "./assets/pixel/home-banner-evening.webp",
  "./assets/pixel/home-banner-night.webp",
  "./assets/pixel/an-backdrop.webp",
  "./assets/pixel/an-foot.webp",
  "./assets/pixel/an-field-tile.webp",
  "./assets/pixel/an-banner-morning.webp",
  "./assets/pixel/an-banner-dawn.webp",
  "./assets/pixel/an-banner-afternoon.webp",
  "./assets/pixel/an-banner-sunset.webp",
  "./assets/pixel/an-banner-evening.webp",
  "./assets/pixel/an-banner-night.webp",
  "./assets/pixel/st-backdrop.webp",
  "./assets/pixel/st-banner-morning.webp",
  "./assets/pixel/st-banner-dawn.webp",
  "./assets/pixel/st-banner-afternoon.webp",
  "./assets/pixel/st-banner-sunset.webp",
  "./assets/pixel/st-banner-evening.webp",
  "./assets/pixel/st-banner-night.webp",
  "./assets/pixel/pr-backdrop.webp",
  "./assets/pixel/pr-banner-morning.webp",
  "./assets/pixel/pr-banner-dawn.webp",
  "./assets/pixel/pr-banner-afternoon.webp",
  "./assets/pixel/pr-banner-sunset.webp",
  "./assets/pixel/pr-banner-evening.webp",
  "./assets/pixel/pr-banner-night.webp",
  "./assets/pixel/fm-backdrop.webp",
  "./assets/pixel/fm-banner-morning.webp",
  "./assets/pixel/fm-banner-dawn.webp",
  "./assets/pixel/fm-banner-afternoon.webp",
  "./assets/pixel/fm-banner-sunset.webp",
  "./assets/pixel/fm-banner-evening.webp",
  "./assets/pixel/fm-banner-night.webp",
  "./assets/pixel/home-backdrop.webp",
  "./assets/pixel/home-grass.webp",
  "./assets/pixel/home-foot.webp",
  "./assets/images/2building.png",
  "./assets/images/avatar-default.svg",
];

/* Third-party origins allowed to be cached (Google Fonts). */
const FONT_ORIGINS = [
  "https://fonts.googleapis.com",
  "https://fonts.gstatic.com",
];

/* AI APIs & Models – never cached, always go straight to the network. */
const NETWORK_ONLY_HOSTS = [
  "api.groq.com",
  "api.openai.com",
  "esm.run",
  "huggingface.co", // Bỏ qua bộ đệm SW khi tải model weights để tránh đầy RAM
  // Piper TTS is fully self-hosted under /assets/vendor/ and /assets/voices/
  // (same-origin — cached via the normal cache-first rule below), no CDN.
];

/* ---------- INSTALL: preload the app shell ---------- */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // addAll fails if a SINGLE file errors → use a more tolerant loop
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch((err) => {
            console.warn("[SW] Skipping file that failed to precache:", url, err);
          })
        )
      )
    )
  );
  // Activate the new SW immediately, without waiting for old tabs to close.
  self.skipWaiting();
});

/* ---------- ACTIVATE: clean up old caches ---------- */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

/* ---------- FETCH: route every request ---------- */
self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Handle GET only; skip POST (e.g. chat API calls).
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // 1) AI APIs and dynamic modules → always hit the network, no interference.
  if (NETWORK_ONLY_HOSTS.some((h) => url.hostname.includes(h))) {
    return; // let the browser handle it normally
  }

  // 2) Page navigation (opening/refreshing an HTML page) → network-first.
  //    Online: fetch the latest; Offline: return the cached copy.
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  // 3) Google Fonts → stale-while-revalidate (cached for offline use).
  if (FONT_ORIGINS.includes(url.origin)) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  // 4) Same-origin assets (css/js/images) → cache-first.
  if (url.origin === self.location.origin) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // 5) Everything else → try the network, fall back to cache on failure.
  event.respondWith(networkFirst(request));
});

/* ---------- Strategies ---------- */

// Cache-first: fast, suited to versioned static files (?v=).
async function cacheFirst(request) {
  const cached = await caches.match(request, { ignoreSearch: false });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.status === 200) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    // Try matching while ignoring the query string (e.g. style.css?v=5 → style.css)
    const fallback = await caches.match(request, { ignoreSearch: true });
    if (fallback) return fallback;
    throw err;
  }
}

// Network-first: prefer the latest, fall back to cache when offline.
async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.status === 200) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    const cached =
      (await cache.match(request)) ||
      (await cache.match(request, { ignoreSearch: true }));
    if (cached) return cached;
    // Last-resort fallback for navigation: return the cached home page.
    if (request.mode === "navigate") {
      const shell = await cache.match("./index.html");
      if (shell) return shell;
    }
    throw err;
  }
}

// Stale-while-revalidate: return cache immediately, update in the background.
async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response && response.status === 200) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);
  return cached || network || fetch(request);
}

/* Let the page ask the SW to update immediately (optional). */
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
