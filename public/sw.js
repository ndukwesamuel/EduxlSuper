// EduXL service worker: keeps the app shell on the phone so repeat visits cost
// almost no data and the app opens offline. It never caches API responses:
// they are personal, and a phone may be shared.
const CACHE = 'eduxl-shell-v1';
const SHELL = '/index.html';
const EXTRAS = ['/manifest.webmanifest', '/icons/icon-192.png'];

const isStatic = (path) => path.startsWith('/_expo/static/') || path.startsWith('/assets/') || path.startsWith('/icons/');

// Save index.html plus the hashed bundles it points to, then drop old bundles.
async function saveShell(response) {
  const cache = await caches.open(CACHE);
  const html = await response.clone().text();
  const bundles = [...html.matchAll(/(?:src|href)="(\/_expo\/static\/[^"]+)"/g)].map((m) => m[1]);
  if (!bundles.length) return; // not our app page (error page, captive portal)
  for (const url of bundles) {
    if (!(await cache.match(url))) await cache.add(url);
  }
  // Only switch pages once its bundles are saved, so offline never half-loads.
  await cache.put(SHELL, response);
  for (const req of await cache.keys()) {
    const path = new URL(req.url).pathname;
    if (path.startsWith('/_expo/static/') && !bundles.includes(path)) await cache.delete(req);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    await saveShell(await fetch('/', { cache: 'no-cache' }));
    await (await caches.open(CACHE)).addAll(EXTRAS);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('eduxl-shell-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

// The page reports files it loaded before this worker took control (fonts, images).
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'CACHE_ASSETS') return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const path of event.data.paths) {
      if (isStatic(path) && !(await cache.match(path))) await cache.add(path).catch(() => {});
    }
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        if (fresh.ok) event.waitUntil(saveShell(fresh.clone()).catch(() => {}));
        return fresh;
      } catch {
        return (await caches.match(SHELL)) ?? Response.error();
      }
    })());
    return;
  }

  // File names contain a content hash, so a cached copy is always current.
  if (isStatic(url.pathname)) {
    event.respondWith((async () => {
      const hit = await caches.match(request);
      if (hit) return hit;
      const fresh = await fetch(request);
      if (fresh.ok) {
        const copy = fresh.clone();
        event.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy)));
      }
      return fresh;
    })());
  }
});
