// 把 src/ 打包成 assets/app.js + assets/app.css（GitHub Pages 直接发布仓库根目录，
// 构建产物需提交入库）。用法：bun install && bun run build
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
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
console.log(`index.html synced: app.css?v=${cssHash}, app.js?v=${jsHash}, audio?v=${audioVer}`);
