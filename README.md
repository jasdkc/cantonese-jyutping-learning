# 粤语拼音发音教学

给没怎么学过粤语、或粤语比较普通的人：学会**看着粤语拼音（Jyutping）自己拼读**，
而不是点着听。讲解用简体中文，例字用繁体并附普通话释义。

纯静态站点，无后端、无账号、无统计。GitHub Pages 从 `main` 分支根目录直接发布，
所有资源都是相对路径，子路径部署（如 `https://<user>.github.io/cantonese-jyutping-learning/`）可直接用。

## 功能

- **8 课闯关**：音节结构 → 六个声调（含 `3-9-4-0-5-2` 记调口诀）→ 声母 →
  韵母元音 → 韵尾 → 日常词拼读 → 日常句子拼读（8 句常见日常粤语）→ 误读总结。全站粤拼三色编码：声母蓝、
  韵母绿、声调数字红。课程支持「遮住汉字自测」模式（第 6 课日常词默认遮住汉字，
  强迫先拼再点卡揭晓），声调图与全部最小对立组均支持一键连播对比，大表折叠减轻手机滑动负担。
- **254 条预生成粤语音频**点读（例字、日常词、日常整句、韵母单独音），
  正常/慢速两档，当前课音频后台预解码缓存。不用设备端语音合成，
  不会读成普通话。
- **韵母单独音**：59 张韵母卡都是两个大点击区——上区只播韵母本身
  （其中 56 个为《粵音資料集叢》CC BY 4.0 香港真人原生零声母录音，带例字声调、
  非整字硬切；a/et/oet 由同一真人发音人音段拼接），下区播例字整字，
  不用自己从整字里拆分推断韵母读音。
- **香港懶音对照**：n/l 不分、ng- 脱落、gw/kw 圆唇脱落、自成音节 ng→m
  四种现象共 10 组标准音 vs 懶音 A/B 对照卡，可分别点听或对比播放；
  教学以标准音为准，懶音只需听懂。
- 6 条口语/边缘韵母（eu、em、ep、et、oet、a）与 `sik3` 錫香港合成语音读不出
  对应读法：掉 deu6、舔 lem2、夾 gep6、錫 sik3 采用《粵音資料集叢》（CC BY 4.0）
  香港真人原生录音；坺 pet6、oet6、a6 由同一真人发音人音段拼接，卡片标注「真人音段拼接」。
- **练习**：听音选粤拼、看粤拼选读音、听纯韵母辨音、声调听辨专项（专攻 3/6 与 2/5、
  全六调、入声 1/3/6 三档）、拼读挑战，并可查看复习队列明细与一键专刷错题。
  选择题两步操作且防泄题——全部点「确定」才判对错，判分后可点各选项试听对比，
  答错后提供「对比听：正确 → 你选的」一键连播；
  其中「看粤拼选读音」提交前可反复试听改选，「听音选粤拼 / 听纯韵母辨音」提交前只选中
  不放选项读音，「声调听辨」参考音避开与题干同声韵。干扰项同类型匹配（单字只配
  单字、词只配词、歌词句只配歌词句），答错给针对性解释并进入复习队列。
- **速查表 & 任意粤拼拆读器**：声母（19 个 + 零声母）/ 韵母全表 / 声调全表，
  每个音都有例字、释义和可点播音频，支持粤拼、繁体或简体汉字、释义检索；
  在搜索框输入**词库外的任意合法粤拼（甚至多音节句子）**，自动三色拆解为
  声母/韵母/声调并可逐部分点听或一键依次拼听。讲解中提到的每个发音，
  下方都有对应例卡，不只举一两个。韵母按官方口径：1993 年 56 个 +
  2018 年新增 a、oet 共 58 个；en 无例字音节，m/ng 为鼻音自成音节，
  表中列有例字的 57 个 + m/ng 共 59 格，en/um/up 无对应音节不列卡。
- **纯本地跟读自听**：拼读挑战、第 7 课日常句子、第 1 课拆解卡、第 6 课词卡与速查拆读器均内置本地麦克风跟读录音（仅存于浏览器内存、绝不上传、录完即释放麦克风），支持「对比：标准音 → 我的录音」一键连播自纠口音。
- **离线 PWA 主屏应用**：提供 `manifest.webmanifest`、主屏图标与自动版本化的 `sw.js` 离线缓存，手机浏览器「添加到主屏幕」后可无地址栏全屏使用，断网也能离线点读全部 254 条粤语音频。
- **进度存浏览器 localStorage**：已会标记、答题成绩、复习队列、课程完成
  都在本机浏览器里，刷新不丢；换设备/清浏览器数据不会同步。
  「重置练习记录」只清答题成绩与复习队列，保留已会标记。

粤拼拼写按香港语言学学会粤语拼音方案核对：
[方案说明（jyutping.org）](https://jyutping.org/en/jyutping/) ·
[香港语言学学会](https://lshk.org/jyutping-scheme/)

## 本地运行

仓库根目录就是站点根目录，起任意静态服务器即可：

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000/
```

也可以直接双击 `index.html` 用浏览器打开（音频数据已打包在页面资源里）。

## 项目结构

```
index.html                  站点入口（Pages 从仓库根目录发布）
manifest.webmanifest        PWA 主屏应用清单
sw.js                       离线缓存 Service Worker（由 build.mjs 自动生成版本）
assets/app.js, app.css      构建产物（提交入库，Pages 直接用）
assets/icon-*.png           PWA 主屏图标（192 / 512 / maskable 512）
assets/audio-data-*.js      预生成音频数据分片（base64，见下）
src/                        React + TypeScript 源码
  course/items.ts           例字/词/歌词句注册表（加词先加这里）
  course/lessons.ts         8 课内容
  course/audio.ts           音频数据层（解码 base64）
  state.tsx                 进度（localStorage）
  player.tsx                常驻播放器（含对比连播与本地录音回放）
  recorder.tsx              纯本地跟读自听录音组件（MediaRecorder）
scripts/build.mjs           构建脚本（Bun + Tailwind + 自动同步 index.html 与 sw.js）
scripts/generate-audio.py   音频重新生成 + 打包脚本
scripts/audio-manifest.json 音频清单（id -> 合成文本）
```

## 开发

改源码后重新构建，并把 `assets/app.js` / `assets/app.css` 一起提交：

```bash
bun install
bun run build       # 输出 assets/app.js + assets/app.css
bun run typecheck   # 可选
```

## 音频数据

录音不是实时合成的，而是预生成后打包进仓库的数据文件：
254 条 mp3 以 base64 文本形式存在 `assets/audio-data-*.js` 分片里，
`index.html` 加载后挂到 `window.__JYUTPING_AUDIO__`，播放时解码为 Blob。
这样仓库里只有文本文件，推送后站点开箱就能发音。

重新生成（例如加了新词）：

```bash
pip install edge-tts                 # 一次性；合成需联网
python3 scripts/generate-audio.py --unpack               # 从仓库分片解出 audio-raw/*.mp3
python3 scripts/generate-audio.py --fetch-jyutnet        # 从《粵音資料集叢》拉取/重建 59 条韵母与真人特殊条目并打包
python3 scripts/generate-audio.py    # 全量重生成可合成条目并打包
python3 scripts/generate-audio.py --only si1 gwong2      # 只重录指定条目（会自动从分片补齐其余 mp3）
python3 scripts/generate-audio.py --pack-only audio-raw  # 只打包已有 mp3
```

- 常规例字/词/歌词：Microsoft Edge TTS 香港粤语具名语音 `zh-HK-HiuGaaiNeural`，
  语速 `-10%`；合成文本与卡片汉字逐条一致（见 `scripts/audio-manifest.json`）。
- 56 条韵母单独音（`final-<韵母>`）、掉 deu6、舔 lem2、夾 gep6、錫 sik3 以及
  ng- 脱落 / 鼻音自成音节四组懶音对照（ngo5/o5、ngaa4/aa4、ngau4/au4、ng5/m5）
  共 68 条为真人原生录音：
  来自 [《粵音資料集叢》粵音音節錄音檔 (`jyutnet/jyutnet-cantonese-syllables`)](https://github.com/jyutnet/jyutnet-cantonese-syllables)
  发音人 `kt`（土生香港人），许可 **CC BY 4.0**，裁剪静音与响度归一化后使用；
  再分发请保留署名「粵音資料集叢」与 CC BY 4.0 许可说明。
- a/et/oet 及其例字 a6/pet6/oet6（共 6 条）由同一位真人发音人 `kt` 的原生音段可复现拼接
  （`generate-audio.py --fetch-jyutnet` 自动生成），卡片标注「真人音段拼接」。
- 中间产物 mp3 在 `audio-raw/`（已 gitignore）；装有 ffmpeg 时自动裁首尾静音。
- 打包后脚本会自动更新 `index.html` 里的分片引用，提交 `assets/audio-data-*.js`
  和 `index.html` 即可。
- 加词流程：`src/course/items.ts` 登记一条 → `scripts/audio-manifest.json`
  加同一 id 与汉字 → 跑上面的生成脚本 → `bun run build`。

## 项目文档

- `HANDOFF.md`：交接文档（背景、当前状态、待验收项、音频红线、回报格式），
  接手开发先读这份。
- `AGENTS.md`：在本仓库工作的 AI Agent 必须遵守的规则。
- `AGENT_WORKLOG.md`：每轮工作、关键决策与验证结果日志。

姊妹站：[粤语歌曲学习](https://jasdkc.github.io/cantonese-song-learning/)（跟唱粤语/台语歌，逐句粤拼 + 慢读），站内顶栏与页脚有互链。
