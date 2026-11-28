// Hand-written, deliberately small service worker (no Workbox/vite-plugin-pwa
// — see DECISIONS.md M7-01). Scope is intentionally narrow:
//
//   - Content-hashed build assets (`/assets/*`) are cache-first — safe,
//     since a new deploy always produces new filenames, so a cached copy
//     can never be stale.
//   - React Router's own `<path>.data` loader requests are NEVER cached
//     and NEVER served from cache. Caching them would silently replay
//     pre-mutation data after an action, or after any transient failure
//     that isn't really "offline" (a 5xx, a cold start, an aborted
//     request) — see DECISIONS.md M7-04. Real offline access to loader
//     data is handled deliberately, per route, via `clientLoader` +
//     IndexedDB (app/lib/offline/view-cache.ts), which can show the data
//     labeled "cached as of <time>" instead of pretending it's live.
//   - Full-page navigations carry the same baked-in-data risk as `.data`
//     responses (the SSR'd HTML embeds the same loader output for
//     hydration), so they're never cached either — a failed navigation
//     falls back to a generic `/offline.html`, not a stale copy of
//     whatever page that URL used to render.
//   - Mutations (POST) are never intercepted here at all.

const ASSET_CACHE = "trailbook-assets-v1";
const SHELL_CACHE = "trailbook-shell-v1";
const CURRENT_CACHES = [ASSET_CACHE, SHELL_CACHE];

const SHELL_ASSETS = [
  "/manifest.webmanifest",
  "/icons/icon.svg",
  "/icons/apple-touch-icon.png",
  "/offline.html",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !CURRENT_CACHES.includes(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache or serve from cache — see the file header.
  if (url.pathname.endsWith(".data")) return;

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.open(ASSET_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) void cache.put(request, response.clone());
        return response;
      }),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const offlinePage = await caches.match("/offline.html");
        return offlinePage ?? Response.error();
      }),
    );
    return;
  }

  // Everything else same-origin (manifest, icons, …) — network first,
  // falling back to the shell cache; these are small, stable, and not
  // loader-sourced data.
  event.respondWith(
    fetch(request).catch(async () => {
      const cached = await caches.match(request);
      return cached ?? Response.error();
    }),
  );
});
