/* 沉舟牧野 X. Service Worker：应用外壳离线可用，阅读数据仍只在 IndexedDB。 */
// 30fbf3e-202612210513 在构建时替换为 commit + 构建时间，保证每次发布都能被更新检查发现。
const CACHE_NAME = 'myx-shell-30fbf3e-202612210513';
// 相对 SW 自身解析，GitHub Pages 子路径（/myx2-preview/）下也不会缓存到站点根。
const BASE_URL = new URL('./', self.location.href);
const INDEX_URL = new URL('index.html', BASE_URL).href;
const ASSETS_PATH = new URL('assets/', BASE_URL).pathname;
const PRECACHE = [
  BASE_URL.href,
  INDEX_URL,
  new URL('manifest.webmanifest', BASE_URL).href,
  // 图标带 -v2：换图标即换 URL，旧缓存不会再被命中；CACHE_NAME 随构建号一起变。
  new URL('icons/icon-v2-192.png', BASE_URL).href,
  new URL('icons/icon-v2-512.png', BASE_URL).href,
  new URL('icons/icon-v2-maskable-512.png', BASE_URL).href,
  // 开屏首帧：四张风景图都预缓存，离线冷启动随机也能立即出图。
  new URL('splash/bg-plate.webp', BASE_URL).href,
  new URL('splash/scene-dusk-lake.webp', BASE_URL).href,
  new URL('splash/scene-mist-mountain.webp', BASE_URL).href,
  new URL('splash/scene-night-river.webp', BASE_URL).href,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.all(
        PRECACHE.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)),
      );
      // 不自动 skipWaiting：新版本先停在 waiting，等界面提示后由用户决定重启；
      // 用户不操作时，下次冷启动没有旧页面占用，浏览器会自然接管。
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

self.addEventListener('message', (event) => {
  // 设置页「重启生效」：让等待中的新版本立即接管。
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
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
          await cache.put(INDEX_URL, response.clone());
          return response;
        } catch {
          const cached = await caches.match(INDEX_URL);
          return cached ?? new Response('离线状态下无法打开页面', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        }
      })(),
    );
    return;
  }

  if (url.pathname.startsWith(ASSETS_PATH)) {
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
