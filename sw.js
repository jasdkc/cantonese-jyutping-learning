// 由 scripts/build.mjs 自动生成，勿手改。离线缓存版本：jyutping-offline-v9-4c411494
const CACHE_NAME = "jyutping-offline-v9-4c411494";
const CACHE_PREFIX = "jyutping-offline-";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png",
  "./assets/app.css?v=26370478",
  "./assets/app.js?v=8597b7fd",
  "./assets/audio-data-1.js?v=9",
  "./assets/audio-data-2.js?v=9",
  "./assets/audio-data-3.js?v=9",
  "./assets/audio-data-4.js?v=9",
  "./assets/audio-data-5.js?v=9",
  "./assets/audio-data-6.js?v=9",
  "./assets/audio-data-7.js?v=9"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const scopePath = new URL(self.registration.scope).pathname;
  // 严格限定在本应用目录内，避免拦截同源的姊妹站（如 /cantonese-song-learning/）
  if (url.origin !== self.location.origin || !url.pathname.startsWith(scopePath)) return;

  // 页面导航网络优先，在线永远拿最新 index.html，离线回退缓存
  if (req.mode === "navigate" || url.pathname === scopePath || url.pathname === scopePath + "index.html") {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put("./index.html", copy));
          }
          return resp;
        })
        .catch(() => caches.match("./index.html").then((hit) => hit || caches.match("./"))),
    );
    return;
  }

  // 带版本哈希的静态资源与图标：缓存优先，未命中则联网拉取并写入当前缓存
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((resp) => {
        if (resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return resp;
      });
    }),
  );
});
