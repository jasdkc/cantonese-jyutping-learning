// 把 src/ 打包成 assets/app.js + assets/app.css（GitHub Pages 直接发布仓库根目录，
// 构建产物需提交入库）。用法：bun install && bun run build
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import tailwind from "bun-plugin-tailwind";

const result = await Bun.build({
  entrypoints: ["src/main.tsx"],
  outdir: "assets",
  naming: { entry: "app.[ext]" },
  minify: true,
  target: "browser",
  // iife 经典脚本：GitHub Pages 与本地双击 index.html（file://）都能跑，
  // ES module 在 file:// 下会被 CORS 拦截
  format: "iife",
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [tailwind],
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}
for (const output of result.outputs) {
  console.log(`${output.path} ${(output.size / 1024).toFixed(1)} KiB`);
}

// 为 index.html 中的 app.css / app.js 写入内容哈希，同步 audio-data 的 AUDIO_VERSION，
// 避免 GitHub Pages 或手机浏览器 HTTP 缓存继续加载旧版资源（file:// 下查询参数同样兼容）。
const shortHash = (path) =>
  createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 8);
const cssHash = shortHash("assets/app.css");
const jsHash = shortHash("assets/app.js");
const audioTs = readFileSync("src/course/audio.ts", "utf8");
const audioVer = audioTs.match(/AUDIO_VERSION\s*=\s*(\d+)/)?.[1] ?? "1";

let html = readFileSync("index.html", "utf8");
html = html.replace(/\.\/assets\/app\.css(?:\?v=[^"]*)?/g, `./assets/app.css?v=${cssHash}`);
html = html.replace(/\.\/assets\/app\.js(?:\?v=[^"]*)?/g, `./assets/app.js?v=${jsHash}`);
html = html.replace(
  /\.\/assets\/(audio-data-\d+\.js)(?:\?v=[^"]*)?/g,
  `./assets/$1?v=${audioVer}`,
);
writeFileSync("index.html", html, "utf8");

// 生成离线 PWA Service Worker（sw.js）：自动按构建哈希与 AUDIO_VERSION 升级缓存名，
// 仅拦截本应用 scope 内请求（不影响同域姊妹站），导航走网络优先、版本化静态资源走缓存优先。
const audioShards = readdirSync("assets")
  .filter((f) => /^audio-data-\d+\.js$/.test(f))
  .sort((a, b) => Number(a.match(/\d+/)?.[0] ?? 0) - Number(b.match(/\d+/)?.[0] ?? 0));
const precacheUrls = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png",
  `./assets/app.css?v=${cssHash}`,
  `./assets/app.js?v=${jsHash}`,
  ...audioShards.map((f) => `./assets/${f}?v=${audioVer}`),
];
const swVersion = createHash("sha256")
  .update(precacheUrls.join("\n"))
  .digest("hex")
  .slice(0, 8);
const cacheName = `jyutping-offline-v${audioVer}-${swVersion}`;
const swSource = `// 由 scripts/build.mjs 自动生成，勿手改。离线缓存版本：${cacheName}
const CACHE_NAME = ${JSON.stringify(cacheName)};
const CACHE_PREFIX = "jyutping-offline-";
const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)};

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
`;
writeFileSync("sw.js", swSource, "utf8");
console.log(`index.html & sw.js synced: app.css?v=${cssHash}, app.js?v=${jsHash}, audio?v=${audioVer}, cache=${cacheName}`);
