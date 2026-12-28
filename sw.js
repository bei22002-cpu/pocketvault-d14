// Offline support for /pocketvault-d14/ only. Other sites share this web address, so this file
// uses its own cache name and never reads or clears a cache that belongs to another site.
const BASE = new URL('./', self.location).pathname;
const PREFIX = 'pocketvault-d14-pwa-';
const CACHE = PREFIX + 'a009a24b5d';
const CORE = [
  "",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "blueprints/d14-approval-brief.html",
  "blueprints/d14-approval.html",
  "blueprints/d14-product-pitch-brief.html",
  "blueprints/d14-product-pitch.html",
  "blueprints/d15-approval-brief.html",
  "blueprints/d15-approval.html",
  "blueprints/demos.html",
  "blueprints/films.html",
  "blueprints/index.html",
  "blueprints/loved.html",
  "blueprints/present.html",
  "blueprints/products.html",
  "blueprints/rolltop.html",
  "blueprints/designs.js",
  "blueprints/pitch/clamp-macro.png",
  "blueprints/pitch/drawing-d14-rt-001.jpg",
  "blueprints/pitch/hero-ui.png",
  "blueprints/pitch/in-use-underwater.jpg",
  "blueprints/pitch/kit-flat.jpg"
];
const FONTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const SKIP = /\.(mp4|webm|stl|step|zip|pdf)$/i;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE.map(u => new Request(BASE + u, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

const keep = async (cache, request, response) => {
  if (response && !response.redirected && (response.status === 200 || response.type === 'opaque')) {
    try { await cache.put(request, response.clone()); } catch (e) { /* storage full: carry on without saving */ }
  }
  return response;
};

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  const own = url.origin === self.location.origin && url.pathname.startsWith(BASE);
  if (!own && !FONTS.includes(url.hostname)) return;
  if (SKIP.test(url.pathname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (request.mode === 'navigate') {
      // Pages: newest copy first, saved copy when there is no connection.
      try { return await keep(cache, request, await fetch(request)); }
      catch (e) {
        const dir = url.pathname.endsWith('/') ? url.pathname : url.pathname + '/';
        return (await cache.match(request, { ignoreSearch: true })) || (await cache.match(dir)) ||
               (await cache.match(dir + 'index.html')) || (await cache.match(BASE)) || Response.error();
      }
    }
    // Styles, scripts, pictures and fonts: saved copy at once, refreshed in the background.
    const saved = await cache.match(request);
    const fresh = fetch(request).then(r => keep(cache, request, r));
    if (saved) { event.waitUntil(fresh.catch(() => {})); return saved; }
    return fresh;
  })());
});
