// 把 src/ 打包成 assets/app.js + assets/app.css（GitHub Pages 直接发布仓库根目录，
// 构建产物需提交入库）。用法：bun install && bun run build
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
