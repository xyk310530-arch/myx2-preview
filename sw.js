/* 沉舟牧野 X. Service Worker：应用外壳离线可用，阅读数据仍只在 IndexedDB。 */
const CACHE_NAME = 'myx-shell-v1';
/* 构建时由 vite 插件回填（pdf.js worker 带哈希文件名）；开发态为空。 */
self.__MYX_PRECACHE__ = ["/myx2-preview/assets/pdf.worker.min-yatZIOMy.mjs"];
const PRECACHE = ['/myx2-preview/', '/myx2-preview/index.html', '/myx2-preview/manifest.webmanifest', '/myx2-preview/icons/icon-192.png', '/myx2-preview/icons/icon-512.png'];
const EXTRA_PRECACHE = Array.isArray(self.__MYX_PRECACHE__) ? self.__MYX_PRECACHE__ : [];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.all(
        [...PRECACHE, ...EXTRA_PRECACHE].map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          const cache = await caches.open(CACHE_NAME);
          await cache.put('/myx2-preview/index.html', response.clone());
          return response;
        } catch {
          const cached = await caches.match('/myx2-preview/index.html');
          return cached ?? new Response('离线状态下无法打开页面', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        }
      })(),
    );
    return;
  }

  if (url.pathname.startsWith('/myx2-preview/assets/')) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      const network = fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());
          }
          return response;
        })
        .catch(() => undefined);
      return cached ?? (await network) ?? new Response('', { status: 504 });
    })(),
  );
});
