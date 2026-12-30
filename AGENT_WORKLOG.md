# AGENT_WORKLOG.md — 工作日志

每轮工作、关键决策与验证结果追加于此（最新在下）。

## 2026-12-28 建站与首版（Muse）

- Jason 要求做粤语拼音发音教学：没怎么学过粤语的人看粤拼能拼读。
- 建成 8 课互动页（音节结构→声调→声母→韵母→韵尾→日常词→歌词迁移→
  误读总结），三色编码，练习含听音选粤拼/看粤拼选读音/声调听辨/
  拼读挑战/复习队列，速查表可搜索。
- **音频事故**：首版误用不支持粤语的内置 TTS（`--language yue`），
  171 条音频混入普通话/日语读音，Jason 实听指出。根因是交付前只验
  文件生成与时长、未逐条核对读音内容。
- 修复：全量改用 Edge TTS 香港语音 `zh-HK-HiuGaaiNeural` 重生成，
  逐条粤语 ASR 转写核对（131/171 直接通过，其余词组上下文+音高复核），
  旧音频删除、缓存版本升级。
- 练习交互修复（Jason 反馈点卡试听即判分）：全部选择题改两步操作
  （点卡试听选中→点「确定」判分），加「重置练习记录」入口。

## 2026-12-28 GitHub 仓库与 Pages（Muse）

- Jason 选择公开仓库 + 发布 Pages。建仓 `jasdkc/cantonese-jyutping-learning`，
  静态版进度改 `localStorage`，音频以 base64 分片嵌入文本文件推送。
- 提交 `79853b9` 首版上线（171 条音频），Pages 验证通过。

## 2026-12-28 内容完整性补齐（Muse）

- Jason 定规则：讲解提到的每个发音都要有例卡+音频，不能只举一两个。
- 全站审计补齐：声母 19+零声母、送气五对、懶音对照、韵母逐格、
  韵尾与声调逐项。提交 `eb26bbf`（174 条音频）。
- 边缘韵母 eu/em/ep/et/oet + 弱读 a 一度被删去提及（香港语音读不出
  口语读法），不符合完整性规则，继续补齐：官方 58 韵母口径，
  en/um/up 无例字音节明确说明。6 条暂用 espeak-ng 合成并标注。
  提交 `7845954`（180 条音频），Pages 验证上线。

## 2026-12-28 晚 三项实听反馈修复（Muse）

Jason 实听反馈：机械音糟糕；韵母只有整字读音、拆分推断麻烦；
懶音例子听不出区别。修复：

- 59 张韵母卡拆「韵母单独音/例字整字」双区，韵母音从整字录音切出
  （51 条 HiuGaai 切分、eu 从真人录音切、em/ep/et 从拼接整字切、
  a/oet/m/ng 整段），逐条查起始段无声母残留、共振峰与整字一致。
- 6 条 espeak 机械音全换：deu6 用 Lingua Libre 真人录音
  （CC BY-SA 4.0 署名）；lem2/gep6/pet6/oet6/a6 用同一香港语音
  音段拼接并标注。词组语境（掉轉頭等仍读读书音）、SSML 注音
  （服务端拒绝）、VITS 模型（无许可证且机械）路线实测失败后弃用。
- 懶音改 10 组标准 vs 懶音 A/B 对照 + 对比播放，逐对实测可区分
  （声学距离 + ASR 分别命中；n/l 三对 ASR 同转为已知局限，
  为不同字录音）。
- 全站 252 条音频，缓存版本升至 5。提交 `6f55a70`，
  2026-12-28 22:00 复查 Pages 新版上线、点播正常。
- 待 Jason 实听验收：韵母单独音切分、5 条拼接音、懶音对照区别。

## 2026-12-29 交接给 Antigravity（Muse）

- Jason 决定本项目开发交接给 Antigravity。
- 新增 `HANDOFF.md`（背景/状态/红线/待验收/回报格式）、
  `AGENTS.md`（仓库规则）、本日志；README 增加文档索引。
- 仓库其余内容此前已齐：源码 `src/`、构建产物 `assets/`、
  252 条音频分片、`scripts/generate-audio.py` + `audio-manifest.json`
  （含特殊条目保留逻辑与署名说明）。
- 未添加 LICENSE（等 Jason 决定）。Muse 内部版页面与本仓库不自动同步，
  交接后以仓库 + Pages 为准。

## 2026-12-29 协作开发模式协议建立（Muse）

- Jason 定下协作开发模式，适用于全部项目（大湾区
  GreaterBayAreaMetro、粤语学习 cantonese-jyutping-learning、
  粤语歌曲学习 cantonese-song-learning 等）：多个 Agent
  （Muse、Antigravity 等）协作同一仓库，每个 Agent 干完活
  留下记录，让下一个 Agent 随时知道已干什么、还需干什么。
- 本轮：`AGENTS.md` 增加「协作开发模式」一节（开工前读
  AGENTS/AGENT_WORKLOG/HANDOFF 并同步代码、先看待办、
  每轮追加工作日志含决策/验证/提交号/遗留待办、待办状态
  写明确、交接更新 HANDOFF、提交规范不强推）；本条为协议
  建立记录。三个仓库同步写入并推送。
- 验证：推送后回读远端 AGENTS.md 确认协议段落存在。
- 遗留/下一步：无新增待办；后续每个 Agent 按此协议留痕。

## 2026-12-29 接手审计与首轮问题修复（Antigravity）

- **接手与核查**：克隆仓库并通读 `AGENTS.md`/`HANDOFF.md`/`AGENT_WORKLOG.md`/`README.md` 及全部源码；静态核对 252 条音频（193 条词项 + 59 条 `final-*`）在 `items.ts`、`audio-manifest.json`、6 个 `assets/audio-data-*.js` 分片间 1:1 对齐且均为有效 MP3 头，20 个日常词逐音节拆解无缺失。
- **本轮改动与关键决策**：
  1. **课程与数据错漏**：第 5 课 `finalCards` 下方注释修正为与实际卡片一致的 `汁 zap1 / 侄 zat6 / 福 fuk1`；`hot3` 例字由「喝」纠为同音字「渴」（`items.ts` 与 `audio-manifest.json` 同步）；`gai3` 释义去除未入 `LAZY_GROUPS` 的懶音提示；`index.html` meta 描述更新为 252 条音频。
  2. **练习机制与防泄题**（Jason 拍板确认，规则同步写入 `AGENTS.md`/`HANDOFF.md`/`README.md`）：
     - 「听音选粤拼」提交前点选项只选中不放选项读音（防盲听同录音配对泄题），判分后开放各选项试听对比；
     - 「声调听辨」参考音避开与题干同声韵（考 `si` 播 `fu`、考 `fu` 播 `si`）；
     - 干扰项严格按 `kind` 隔离（单音节/词/歌词句各自同类型匹配，多字词与歌词按音节数接近度优先），修复第 6/7 课与综合练习跨类型混抽；
     - `ItemState` 增加显式 `needsReview` 字段（兼容旧 `localStorage`），修复答对后再标不熟进不了复习队列的问题，并修复拼读挑战牌堆兜底漏过滤 `lazyOnly` 的问题。
  3. **UI / 播放器 / 速查体验**：修复 `ToneChart` SVG 中 1/2、3/5 调号重叠；`ItemCard` 空格键 `preventDefault`；当前课号持久化到 `localStorage`；速查搜索增加 71 字繁简归一表支持简体检索；`index.html` 音频分片改为 `defer` 非阻塞加载，并由 `scripts/build.mjs` 自动写入 `app.css`/`app.js` 内容哈希及 `audio-data` 的 `?v=<AUDIO_VERSION>` 缓存参数；`player.tsx` 补全 `onError` 重试重设 `playbackRate` 与加载中提示。
  4. **音频脚本闭环**：`scripts/generate-audio.py` 新增 `--unpack` 与运行前自动从分片补齐 `audio-raw/`，新环境可直接跑 `--only` 加词；打包同步写出 `?v=<AUDIO_VERSION>` 与 `defer`。
- **验证结果**：
  - `bun run typecheck` 通过（0 错误）；
  - `bun run build` 通过（`assets/app.js` 271.0 KiB、`assets/app.css` 19.7 KiB，`index.html` 同步 `app.css?v=3b67e05e`、`app.js?v=50124b51`、`audio?v=5`）；
  - 自动化校验脚本验证 71 对繁简搜索、`index.html` 6 分片 `defer`+哈希、第 5 课注释、`isInReview` 7 组边界用例、252 条清单对齐全部通过。
  - 注：本机暂未安装 Python/ffmpeg/edge-tts，故 `generate-audio.py` 改动为静态审查，待后续安装 Python 环境后实跑 `--unpack` 复核。
- **遗留问题与下一步待办**：
  - **【未开始 / 暂缓：待专业粤语人士后续听测】**全站关键音频质量验收（59 条韵母单独音切分、5 条音段拼接音、10 组懶音对照，附带抽查 `hot3`/`sik3`），Jason 指示放后一步。
  - **【进行中】**推送 `main` 并等待 GitHub Pages 部署后在线实测新版标志与点播。

## 2026-12-29 线上 Pages 验证补记（Antigravity）

- **提交号**：`c11d0fd`（已推 `origin/main`，Pages 自动部署完成）。
- **线上实测（`https://jasdkc.github.io/cantonese-jyutping-learning/`）**：
  - 新版标志命中：meta 为「252 条预生成粤语音频」，`app.css?v=3b67e05e`、`app.js?v=50124b51`、`audio-data-1..6.js?v=5` 全部 HTTP 200；全程零控制台报错、零错误提示。
  - 第 1 课点播 `廣 gwong2` 正常；第 2 课声调曲线图 6 个调号坐标均错开无重叠；第 5 课韵尾卡与下方注释对齐（`汁 zap1 / 侄 zat6 / 福 fuk1`）；「听音选粤拼」提交前点选项不放音、判分后开放试听对比；「声调听辨」考 `si3` 时 6 个参考音自动切为 `fu` 组；速查表简体搜「饮茶 / 点解 / 多谢」均正常命中繁体词条。
- **当前待办状态**：
  - **【未开始 / 暂缓：待专业粤语人士后续听测】**全站关键音频质量验收（59 条韵母单独音切分、5 条拼接音、10 组懶音对照，附带抽查 `hot3`/`sik3`）。
  - **【未开始：待装 Python 环境后复核】**`scripts/generate-audio.py --unpack` 实跑验证（本机暂缺 Python/ffmpeg/edge-tts）。

## 2026-12-29 本机公共开发环境配置（Antigravity）

- **背景**：Jason 要求 Python / ffmpeg 装在本机公共位置，避免各服务装进自己工作区导致其他项目无法调用。只做环境，未改项目代码。
- **结果（均为当前用户级 PATH，所有项目/终端共用）**：
  - Python 3.12.10 → `C:\Tools\Python312`（含 pip 26.3.1），`C:\Tools\Python312` 与 `\Scripts` 已加入用户 PATH；
  - ffmpeg 8.0.1（Gyan full build，此前已由 winget 装在 `%LOCALAPPDATA%\Microsoft\WinGet\Packages`，但其 `Links` 目录不在 PATH）→ 已把 `%LOCALAPPDATA%\Microsoft\WinGet\Links` 加入用户 PATH，ffmpeg/ffprobe 全局可用；
  - `edge-tts` 7.4.3 已全局 pip 安装；bun（`%USERPROFILE%\.bun\bin`）也补进 PATH。
- **注意**：无管理员权限，故用用户级 PATH 而非系统级；已打开的终端/应用需重启才能识别新 PATH（新开的即可）。机器级 PATH 未改动。
- **验证**：`generate-audio.py --unpack` 写出 252 条 mp3，`ffprobe` 读取正常；随后 `--pack-only audio-raw` 重打包，`git status` 无任何差异（解包/打包字节级一致），上一轮对 `--unpack` 的静态审查项现已实跑通过。`audio-raw/` 已被 gitignore。
- **未做**：未实跑 edge-tts 联网合成（等有加词/修音频需求时再测）。

## 2026-12-29 韵母单独音升级为香港真人原生零声母录音（Antigravity）

- **背景**：Jason 反馈此前 59 条韵母单独音由整字录音硬切声母得到，听感偏生硬，要求调研外部现成资源或更优方案并调整顺带问题。
- **外部资源调研与选型结论**：
  - **`jyutnet/jyutnet-cantonese-syllables`（《粵音資料集叢》粵音音節錄音檔）**：土生香港真人男声（`kt`），5,358 条音节按粵拼归档，**CC BY 4.0**（只需署名「粵音資料集叢」，无 ShareAlike 或非商用限制）。最关键的是其录制规范系统覆盖了各韵母的**零声母原生音节**，直接命中我们 59 个韵母中的 **56 个（且声调与各例字卡完全一致）**，同时包含 `deu6`/`lem2`/`gep6`/`sik3` 等原生真人音节。
  - `CanCLID/jyutping.org` 音源来自粵典 `words.hk`，其协议为《非商业开放资料授权协议 1.0》（含非商用与禁止再授权条款），不适合直接合入无限制公开仓库；教学视频/商业站点（CantoneseClass101 等）有版权限制，均未采用。
- **本轮改动**：
  1. **56 条韵母单独音升级**：`final-*`（除 `a`/`et`/`oet` 外全部 56 条）替换为《粵音資料集叢》CC BY 4.0 真人原生零声母录音，彻底消除切分生硬与声母残留。
  2. **4 条特殊/误读单音升级为原生真人录音**：`deu6` 掉、`lem2` 舔、`gep6` 夾（替换原明显失真的 TTS 拼接音）及 `sik3` 錫（实听发现 Edge TTS 误读为口语 `sek3`，破坏第 2 课 `sik1/sik3/sik6` 入声三调对立），全部升级为同源《粵音資料集叢》真人录音并标「真人录音」。
  3. **剩余 3 条极罕见边缘韵母（`a`/`et`/`oet` 及其例字 `a6`/`pet6`/`oet6`）**：由同一真人发音人 `kt` 的原生音段可复现拼接（`an6` 前 120ms 纯短 `[ɐ]` 平滑淡出、`e6`/`pe6` + `aat6` 55ms `-t` 尾、`oe6` + `eot6` 90ms `-t` 尾），标注「真人音段拼接」，并与其余 56 条同声线同响度（-17 LUFS）。
  4. **`hot3` 重录**：按更正后的例字「渴」用 Edge TTS `zh-HK-HiuGaaiNeural` 重录（实听通过）。
  5. **可复现脚本与缓存升级**：`scripts/generate-audio.py` 新增 `--fetch-jyutnet` 完整集成拉取、响度归一与 3 条边缘音段拼接（告别黑盒切片）；`AUDIO_VERSION` 升至 `6`，252 条音频重打包为 7 个分片（1872 KiB），`index.html` 同步 `?v=6` + `defer`；全站 UI（韵母表/速查表/第 4 课注释）与 `AGENTS.md`/`HANDOFF.md`/`README.md` 同步更新 CC BY 4.0「粵音資料集叢」署名。
- **验证结果**：
  - **逐条听测**：56 条 `jyutnet` 零声母韵母、3 组边缘音段拼接（`a6/final-a`、`pet6/final-et`、`oet6/final-oet`）、`deu6/lem2/gep6/sik3` 及重录的 `hot3` 均经人耳听测核验（含从最终打包分片 `assets/audio-data-1..7.js` 反向解出的 20 条关键音频复听），音质清晰自然、无声母残留、响度一致。
  - **构建校验**：`bun run typecheck` 通过（0 错误），`bun run build` 通过（`assets/app.js` 271.5 KiB、`assets/app.css` 19.7 KiB，`index.html` 同步 `app.css?v=3b67e05e`、`app.js?v=9ba940af`、`audio-data-1..7.js?v=6`）；252 条分片与 `audio-manifest.json` 1:1 对齐。
- **遗留/待办**：
  - **【进行中】**推送 `main` 并在 GitHub Pages 在线核对新版标志与点播。
  - **【未开始 / 暂缓：待专业粤语人士后续听测】**全站关键音频最终听感验收（56 条真人韵母 + 3 条真人拼接韵母/例字 + 10 组懶音对照）。

## 2026-12-29 P0 学习体验三项升级（Antigravity）

- **背景**：Jason 要求跳出 debug 评估学习体验改进，并拍板先落地 P0 三项（任意粤拼拆读器 + 遮住汉字自测 + 全站一键连播对比与错题对比听）。
- **本轮改动**：
  1. **任意粤拼「拼读拆解器」（速查框升级）**（`src/components.tsx`、`src/App.tsx`）：新增 `parseAnyJyutpingToken` / `analyzeJyutpingQuery` / `JyutpingAnalyzer`。在速查框输入词库外任意合法粤拼（如 `gwaan1`、`fong3`）或空格分隔多音节句（如 `cing1 ceon1 bat1 bin3`），自动三色拆解为声母/韵母/声调；点三格分别播放声母例字、59 条真人纯韵母、6 调参考音，并提供「▶ 依次听：声母 → 韵母 → 声调」一键拼听（若该音节已在词库内则直接提供整音节示范按钮）；速查页同步预缓存声母例字与 6 调参考音。
  2. **「遮住汉字，先拼再看」自测模式**（`src/components.tsx`、`src/App.tsx`）：新增 `MaskProvider` / `useMask`，在课程目标栏提供轻量开关「遮住汉字自测 / 显示全部汉字」。**第 6 课（日常词拼读实战）默认开启遮汉字**，强迫先看三色粤拼自己拼读、点卡再揭晓汉字并放整词音；第 1–5 课与第 8 课可手动开启复习自测（`ItemCard` / `WordCard` / `FinalCard` 下区均支持，切课或开关重置卡片揭晓状态）。
  3. **全站「一键连播对比」+ 答错当场「对比听」**（`src/components.tsx`、`src/App.tsx`、`src/course/lessons.ts`、`src/quiz.tsx`）：
     - `ToneChart` 新增「▶ 1→6 顺听」「▶ 对比 3 vs 6（中平/低平）」「▶ 对比 2 vs 5（高升/低升）」；
     - 第 3/4/5 课全部 13 组 `contrast` 最小对立卡每对增加「▶ 连播对比」按钮（遮汉字模式下不泄汉字）；
     - 第 2/5 课 6 组多卡对比（`fu1..6`、`sik1/3/6`、`-p/-t/-k`、`-m/-n/-ng` 三联等）增加 `sequenceLabel` 一键连听；
     - `QuizSession` 三种题型答错后均新增「▶ 对比听：正确 ... → 你选的 ...」一键连播按钮（声调题自动配对同声韵的正确调与所选调）。
  4. **文档同步**：更新 `README.md` 与 `HANDOFF.md`。
- **验证结果**：
  - `bun run typecheck` 通过（0 错误）；
  - `bun run build` 通过（`assets/app.js` 281.7 KiB、`assets/app.css` 20.6 KiB，`index.html` 同步 `app.css?v=7a90cc37`、`app.js?v=b0af63c2`、`audio-data-1..7.js?v=6`）；
  - 自动化脚本通过 18 组粤拼拆解边界用例（含多音节、零声母、鼻音自成音节、无声调、边缘韵母、非法输入与纯韵母不重复）、6 组 `sequenceLabel` + 13 组 `contrast` 音频 ID 完整性与 `index.html` 校验。
- **遗留/下一步待办**：
  - **【进行中】**推送 `main` 并核对 GitHub Pages 线上新版（含 v6 真人韵母 + P0 三项功能）。
  - **【未开始】**P1 候选体验优化（第 3/4 课大表折叠减负 + 术语大白话 + `394052` 记调口诀 + 练习对症化与复习队列可见可专刷），等 Jason 确认推进。
  - **【未开始 / 暂缓：待专业粤语人士后续听测】**全站关键音频最终听感验收。

## 2026-12-29 v6 真人韵母与 P0 三项功能线上 Pages 验证补记（Antigravity）

- **提交号**：`7047312`（v6 真人零声母韵母）+ `5a368dd`（P0 学习体验三项升级），均已推送 `origin/main` 并部署上线。
- **线上实测（`https://jasdkc.github.io/cantonese-jyutping-learning/`）**：
  - 新版标志命中：`assets/app.js?v=b0af63c2`、`assets/app.css?v=7a90cc37`、`assets/audio-data-1..7.js?v=6` 全部 HTTP 200；全程零控制台报错、零页面报错、零错误提示。
  - **v6 音频与署名**：第 2 课 `sik3` 标「真人录音」，第 4 课 `deu6`/`lem2`/`gep6` 标「真人录音」、`pet6`/`oet6`/`a6` 标「真人音段拼接」，韵母表与速查页底部均带「《粵音資料集叢》CC BY 4.0」署名与链接，点播 `oe` 纯韵母无报错。
  - **P0 功能实测**：
    - 第 2 课声调图 3 个连听按钮（1→6 顺听 / 3 vs 6 / 2 vs 5）、`fu1..6` 顺听及第 4 课对比卡「▶ 连播对比」均正常渲染并可点播；
    - 第 6 课默认开启「遮住汉字自测」，20 张词卡先隐汉字，点第一张 `nei5 hou2` 正常揭晓「你好」并放音，点「显示全部汉字」后其余 19 张立即全部显字；
    - 「练习 → 听音选粤拼」答错后正常渲染「▶ 对比听：正确 ... → 你选的 ...」并可点播；
    - 「速查」输入词库外 `gwaan1` 与多音节 `cing1 ceon1 bat1 bin3` 均正常触发「粤拼拼读拆解」，三色拆解、音节切换与纯韵母点播正常。
- **当前待办状态**：
  - **【未开始】**P1 体验优化（第 3/4 课大表折叠减负 + 术语大白话 + `394052` 记调口诀 + 练习对症化与复习队列可见可专刷），等 Jason 拍板启动。
  - **【未开始 / 暂缓：待专业粤语人士后续听测】**全站关键音频最终听感验收。

## 2026-12-29 P1 学习体验优化（减负、记调口诀、纯韵母练习与错题专刷）（Antigravity）

- **背景**：Jason 拍板推进 P1，聚焦降低手机端卡片墙疲劳、补齐大白话口型与经典记调口诀、让练习系统与新增真人纯韵母/易混声调更对症。
- **本轮改动**：
  1. **新增 `ling4 零` 音频 & 第 2 课经典记调口诀 `3-9-4-0-5-2`**（`src/course/items.ts`、`src/course/lessons.ts`、`scripts/audio-manifest.json`、`src/course/audio.ts`）：用 Edge TTS `zh-HK-HiuGaaiNeural`（-10%）合成 `ling4 零` 并连同 `saam1 gau2 sei3 ling4 ng5 ji6` 整组听测核验通过；第 2 课新增「经典记调口诀：三九四零五二（3-9-4-0-5-2）」卡片组与一键连念；`AUDIO_VERSION` 升至 `7`，全站音频 253 条（7 分片，1877 KiB），`index.html` 同步 `253 条` 与 `?v=7`。
  2. **手机端减负（大表折叠）+ 术语大白话 + 双声线初见说明**（`src/components.tsx`、`src/course/lessons.ts`、`src/course/items.ts`、`src/App.tsx`）：
     - 新增 `CollapsibleBlock`，第 3 课「香港懶音 10 组对照卡」与「声母全表 20 项」、第 4 课「59 格韵母全表」改为默认折叠可展开（完整保留全部例卡，速查页仍默认全展开）；
     - 首次出现的五度标调 55/35、入声憋气动作、零声母、短 `a`/`oe`/`eo` 补齐大白话口型提示；
     - 第 4 课核心元音区与 `FinalsTable` 顶部增加双声线提示（上区真人男声纯韵母、下区女声例字整字属正常）。
  3. **练习对症化 & 复习队列透明可专刷**（`src/quiz.tsx`、`src/App.tsx`）：
     - 新增 **`final-listen`（听纯韵母辨音）** 题型（覆盖全 59 个韵母、按 `aa/a`→同韵腹异韵尾→易混圆唇/中元音分级抽干扰项，严格遵守提交前不放选项音防泄题、判分后开放对比试听与答错一键对比听），同时加入练习菜单与第 4 课课末小练习；
     - 第 2 课课末小练习纳入 `tone` 声调听辨；练习页「声调听辨专项」新增 **专攻 3/6 与 2/5（默认）/ 全六调 / 入声 1/3/6（35 个入声字）** 三档切换，入声答错对比听自动兜底 `si` 同调对比；
     - 练习页顶部新增「复习队列明细（可展开点听、显示错次、一键标已会）」及「专刷错题」入口（选择题直接专刷当前复习队列）。
  4. **文档同步**：更新 `AGENTS.md`、`HANDOFF.md`、`README.md`。
- **验证结果**：
  - **音频听测**：`saam1 gau2 sei3 ling4 ng5 ji6` 整组听测通过，`ling4` 4 调低降清晰自然；
  - **构建与单测**：`bun run typecheck` 通过（0 错误），`bun run build` 通过（`assets/app.js` 291.9 KiB `?v=7503bef0`、`assets/app.css` 20.7 KiB `?v=d343fadc`、`audio-data-1..7.js?v=7`）；自动化脚本验证 253 条清单/分片对齐、59 个 `FINAL_QUIZ_POOL` 与分级干扰项、`finalDiffScore`/`explainFinalDiff`、第 2/4 课 `quizModes`、3 处折叠块及 35 个入声题池全部通过。
- **遗留/待办**：
  - **【进行中】**推送 `main` 并在线核对 GitHub Pages 新版（`app.js?v=7503bef0`、`audio?v=7` 及 P1 各项功能）。
  - **【未开始】**P2 候选（本地跟读录音自听、PWA 主屏图标），等 Jason 按需确认。
  - **【未开始 / 暂缓：待专业粤语人士后续听测】**全站关键音频最终听感验收。

## 2026-12-29 P1 线上 Pages 验证补记（Antigravity）

- **提交号**：`144e8c2`（P1 全部改动 + `ling4 零` / `AUDIO_VERSION = 7` 共 253 条音频），已推送 `origin/main` 并部署上线。
- **线上实测（`https://jasdkc.github.io/cantonese-jyutping-learning/`）**：
  - 新版资产命中：`assets/app.js?v=7503bef0`、`assets/app.css?v=d343fadc`、`assets/audio-data-1..7.js?v=7` 全部 HTTP 200，meta 为「253 条预生成粤语音频」；全程零控制台报错、零页面报错、零错误提示。
  - 第 2 课：`3-9-4-0-5-2` 六字口诀与「▶ 连念 3-9-4-0-5-2」正常渲染，`零 ling4` 点播无报错，课末小练习首题为「声调听辨」。
  - 第 3 / 4 课：第 3 课懶音 10 组与声母全表、第 4 课 59 格韵母全表均默认折叠并可正常展开；第 4 课核心元音区与韵母表顶部双声线说明到位，课末小练习首题为「听纯韵母辨音」。
  - 练习页：「听纯韵母辨音」提交前选卡不放音防泄题、判分后展示例字并开放点听与「▶ 对比听」；「声调听辨专项」默认「专攻 3/6 与 2/5」（8 题）且可切换「全六调」「入声 1/3/6」（10 题）；复习队列显示 `不熟明细 ▼`（展开后含错次、点听、标已会 `✓`）及「专刷错题」可正常开刷。
- **当前待办状态**：
  - **【未开始】**P2 候选（本地跟读录音自听、PWA 主屏图标），等 Jason 按需拍板。
  - **【未开始 / 暂缓：待专业粤语人士后续听测】**全站关键音频最终听感验收。

## 2026-12-29 4 组 ng-/鼻音懶音对照升级为同源香港真人原生录音（v8）（Antigravity）

- **背景**：Jason 拍板把原本由女声 TTS 剪声母/变调派生的 4 组懶音对照（`ngo5/o5`、`ngaa4/aa4`、`ngau4/au4`、`ng5/m5`）双侧均升级为《粵音資料集叢》（CC BY 4.0）同源香港真人原生录音，彻底消灭全站所有剪声母/变调派生音。
- **本轮改动**：
  1. `scripts/generate-audio.py`：将 `ngo5/o5`、`ngaa4/aa4`、`ngau4/au4`、`ng5/m5` 共 8 条并入 `JYUTNET_DIRECT_SYLLABLES`（`--fetch-jyutnet` 合计生成 68 条真人原声 + 6 条同源拼接 = 74 条），彻底移除旧 `DERIVED` 剪切与 `m5` 黑盒派生逻辑，全站 253 条音频现已 100% 脚本可复现。
  2. `src/course/audio.ts`、`src/course/items.ts`、`src/App.tsx`、`scripts/audio-manifest.json`：`AUDIO_VERSION` 升至 `8`，8 条对应项同步标「真人录音」，底部署名与清单同步更新为 68 条《粵音資料集叢》真人原声。
  3. 文档同步：更新 `AGENTS.md`、`HANDOFF.md`（音频验收 TODO 降级收窄为「低优/可选抽检：6 条边缘拼接音 + 常规 TTS 偶发异读」）、`README.md`。
- **验证结果**：
  - **音频听测**：先对 4 组 `jyutnet` 原生录音做了 A/B 对比听测（`ngo5→o5`、`ngaa4→aa4`、`ngau4→au4`、`ng5→m5` 全部同声线且清晰可区分），重打包后再从最终 `assets/audio-data-1..7.js` 反向解出 8 条复听核验通过；
  - **构建与一致性**：`bun run typecheck` 通过（0 错误），`bun run build` 通过（`assets/app.js` 292.0 KiB `?v=c11a2dbd`、`assets/app.css` 20.7 KiB `?v=d343fadc`、`audio-data-1..7.js?v=8`，共 253 条 / 1919 KiB，清单与分片 1:1 对齐）。
- **遗留/待办**：
  - **【进行中】**推送 `main` 并在线核对 GitHub Pages 新版（`app.js?v=c11a2dbd`、`audio?v=8` 与 4 组懶音对照点播）。
  - **【低优 / 可选抽检】**6 条同源真人拼接边缘音（`a/et/oet` 及 `a6/pet6/oet6`）与常规 TTS 异读抽检。
  - **【未开始】**P2 候选（本地跟读录音自听、PWA 主屏图标），等 Jason 按需拍板。

## 2026-12-29 v8 懶音原生真人录音线上 Pages 验证补记（Antigravity）

- **提交号**：`c75b3f3`（`AUDIO_VERSION = 8`，68 条《粵音資料集叢》CC BY 4.0 真人原声 + 6 条同源拼接），已推送 `origin/main` 并部署上线。
- **线上实测（`https://jasdkc.github.io/cantonese-jyutping-learning/`）**：
  - 新版资产全部 HTTP 200：`assets/app.js?v=c11a2dbd`、`assets/app.css?v=d343fadc`、`assets/audio-data-1..7.js?v=8`；全程零控制台报错、零页面报错、零错误提示。
  - 速查页底部署名更新为「共 68 条采用《粵音資料集叢》」；香港懶音对照中「我 ngo5 → o5」「牙 ngaa4 → aa4」「五 ng5 → m5」对比播放正常；第 3 课 `ngo5`/`ngaa4`/`ng5` 均带「真人录音」标注且 `ngaa4` 点播正常。
- **当前待办状态**：
  - **【低优 / 可选抽检】**6 条同源真人拼接边缘音（`a/et/oet` 及 `a6/pet6/oet6`）与常规 TTS 偶发异读抽检（非阻塞）。
  - **【未开始】**P2 候选（本地跟读录音自听、PWA 主屏图标），等 Jason 按需拍板。

## 2026-12-30 与学唱页互相引流链接（Muse）

- **背景**：Jason 要求简易开发，把「粤拼」与「粤语歌曲学习」两个页面互相放链接引流。开工前已同步远端最新代码（`49050a2`）并读 AGENTS/AGENT_WORKLOG/HANDOFF。
- **本轮改动**（`src/App.tsx`）：顶栏慢速按钮旁加「🎵 学唱」链接；页面底部加引流卡「🎵 粤语歌曲学习 → 学完粤拼去跟唱：11 首粤语/台语歌，逐句粤拼 + 慢读 + 原唱跟唱」，均指向 https://jasdkc.github.io/cantonese-song-learning/ （同标签页打开，可返回）。重新构建 `assets/` 并同步 `index.html` 哈希。
- **验证结果**：`bun run typecheck` 通过；`bun run build` 通过（app.js 292.8 KiB、app.css 20.8 KiB，`app.js?v=272ec3b0`，audio v8 不变）；构建产物含 2 处学唱站链接。线上 Pages 验证见后续补记/回报。
- **提交号**：见本条所在提交。
- **遗留/待办**：无新增；P2 候选与边缘拼接音抽检状态不变（见上条）。

## 2026-12-30 P2 纯本地跟读自听录音与离线 PWA 主屏支持（Antigravity）

- **背景**：Jason 拍板推进 P2（本地跟读自听 + PWA 添加到主屏幕离线可用）。开工前已 `git pull --ff-only` 同步 Muse 提交的姊妹站互链（`c8dee28`），确保不覆盖他人改动。
- **本轮改动**：
  1. **纯本地跟读自听录音（`src/recorder.tsx`、`src/player.tsx`、`src/components.tsx`、`src/quiz.tsx`）**：
     - 新增 `ShadowRecorder`：调用浏览器原生 `MediaRecorder`（自动协商 `webm/opus`、`mp4`、`ogg` 以兼容 Android Chrome 与 iOS Safari），录音仅留在内存 Blob 绝不上传、最长 8 秒自动停并立即释放麦克风轨道、切题/卸载自动 revoke objectURL；无麦克风权限或非 HTTPS 时优雅提示不报错。
     - `src/player.tsx` 扩展 `stop()`、`playUrl()`（原速回放本人录音，不随慢速档变调）与 `playCompare()`（「标准音 → 我的录音」停顿 420ms 一键连播，统一走单 `<audio>` 无叠音）。
     - 接入 5 处核心开口练场景：拼读挑战 `Challenge`（揭示前仅可听自己不泄标准音、揭示后开放「▶ 对比：标准音 → 我的录音」）、第 7 课歌词卡 `LineCard`（同上防泄题）、第 1 课 `HeroSyllable`、第 6 课 `WordCard`（顶栏紧凑 `🎙` 按需展开，不撑高 20 张词卡）、速查「粤拼拼读拆解器」`JyutpingAnalyzer`。
  2. **离线 PWA 主屏应用（`manifest.webmanifest`、`assets/icon-*.png`、`sw.js`、`scripts/build.mjs`、`index.html`、`src/main.tsx`、`src/App.tsx`）**：
     - 生成 192 / 512 / maskable-512 三张圆角琥珀底白字「粤」PNG 图标与相对路径 `manifest.webmanifest`；`index.html` 补齐 `manifest`、`apple-touch-icon` 与明暗双色 `theme-color`。
     - `scripts/build.mjs` 每次构建自动生成带版本哈希与 `AUDIO_VERSION` 的 `sw.js`（缓存名 `jyutping-offline-v8-<hash>`），激活时自动清理旧离线缓存；严格校验 `scopePath` 仅拦截本应用目录，绝不干扰同域姊妹站 `/cantonese-song-learning/`；页面导航网络优先（在线永不卡旧版）、静态资源与 7 个音频分片缓存优先实现断网离线点读。
     - `src/main.tsx` 仅在 HTTPS/localhost 注册 `./sw.js`（兼容本地双击 `file://`）；`ReferenceView` 底部增加不打扰的主屏安装按钮/状态提示（`beforeinstallprompt` / `standalone` 检测）。
  3. **文档同步**：更新 `README.md` 与 `HANDOFF.md`。
- **验证结果**：
  - 图标目检通过（`icon-192.png`、`icon-maskable-512.png` 清晰居中、自适应安全区充足）；
  - `bun run typecheck` 通过（0 错误），`bun run build` 通过（`assets/app.js` 300.6 KiB `?v=99088ffa`、`assets/app.css` 20.8 KiB `?v=26370478`、`audio?v=8`、`sw.js` 缓存 `jyutping-offline-v8-5837c0a3`）；
  - 自动化校验通过：`manifest.webmanifest` 与 3 张 PNG 图标、`sw.js` 语法/scope 隔离/预缓存清单与 `index.html` 1:1 对齐，Muse 的 2 处姊妹站链接保留完好。
- **遗留/待办**：
  - **【进行中】**推送 `main` 并在线核对 GitHub Pages 新版（`app.js?v=99088ffa`、`manifest.webmanifest`、`sw.js` 注册、各处跟读录音 UI 与姊妹站链接）。
  - **【低优 / 可选抽检】**6 条同源真人拼接边缘音（`a/et/oet` 及 `a6/pet6/oet6`）与常规 TTS 偶发异读抽检（非阻塞）。

## 2026-12-30 P2 线上 Pages 验证补记（Antigravity）

- **提交号**：`28d9446`（纯本地跟读自听录音 + 离线 PWA 主屏与 `sw.js`），已推送 `origin/main` 并部署上线。
- **线上实测（`https://jasdkc.github.io/cantonese-jyutping-learning/`）**：
  - 新版资产全部 HTTP 200：`assets/app.js?v=99088ffa`、`assets/app.css?v=26370478`、`assets/audio-data-1..7.js?v=8`、`manifest.webmanifest`、`sw.js`（`CACHE_NAME = "jyutping-offline-v8-5837c0a3"`）、`assets/icon-192.png`；全程零控制台报错、零页面报错、零错误提示。
  - 姊妹站互链（顶栏「🎵 学唱」与页脚引流卡）保持完好。
  - 跟读录音入口 5 处全部实测到位：第 1 课 `廣 gwong2` 大卡（并点播正常）、第 6 课词卡紧凑 `🎙` 开关（默认折叠、遮汉字展开不泄标准音对比）、第 7 课全部 7 张歌词卡、练习→拼读挑战、速查→输 `gwaan1` 拆读卡。
  - 速查页底部 PWA 离线与主屏提示正常显示。
  - 注：自动化内置浏览器未接实机麦克风，实际开口录播与安卓 Chrome「添加到主屏幕」离线全屏体验待 Jason 手机实测。
- **当前待办状态**：
  - **【低优 / 可选抽检】**6 条同源真人拼接边缘音（`a/et/oet` 及 `a6/pet6/oet6`）与常规 TTS 偶发异读抽检（非阻塞）。
  - **【待 Jason 手机实测】**实机麦克风跟读对比录播 + 安卓/iOS「添加到主屏幕」断网离线点读。

## 2026-12-30 第 7 课「读歌词迁移」改为「日常句子拼读」（8 句常见日常粤语，v9）（Antigravity）

- **背景**：Jason 反馈第 7 课原本用几句歌词迁移显得奇怪，要求改用常见日常粤语句子。
- **本轮改动**：
  1. **8 句常见日常粤语整句**（`src/course/items.ts`、`scripts/audio-manifest.json`）：将原 7 句歌词（`line-1`..`line-7`）全部替换为 8 句渐进长度的地道日常粤语（均附场景标签与普通话释义，避开多音字/变调陷阱）：
     - `line-1` 好耐冇見（`hou2 noi6 mou5 gin3` · 好久不见 · 寒暄问候）
     - `line-2` 你食咗飯未（`nei5 sik6 zo2 faan6 mei6` · 你吃过饭了吗 · 日常关心）
     - `line-3` 今日天氣好好（`gam1 jat6 tin1 hei3 hou2 hou2` · 今天天气很好 · 闲聊天气）
     - `line-4` 我想去飲茶食點心（`ngo5 soeng2 heoi3 jam2 caa4 sik6 dim2 sam1` · 我想去喝早茶吃点心 · 茶楼饮茶）
     - `line-5` 請問地鐵站喺邊度（`cing2 man6 dei6 tit3 zaam6 hai2 bin1 dou6` · 请问地铁站在哪里 · 出行问路）
     - `line-6` 邊間茶餐廳最好食（`bin1 gaan1 caa4 caan1 teng1 zeoi3 hou2 sik6` · 哪家茶餐厅最好吃 · 找吃的）
     - `line-7` 得閒一齊去行街（`dak1 haan4 jat1 cai4 heoi3 haang4 gaai1` · 有空一起去逛街 · 约朋友）
     - `line-8` 多謝晒下次再見（`do1 ze6 saai3 haa6 ci3 zoi3 gin3` · 太谢谢了，下次再见 · 礼貌道别）
  2. **第 7 课与 `LineCard` 升级**（`src/course/lessons.ts`、`src/components.tsx`、`src/App.tsx`）：第 7 课更名为「日常句子拼读」，`LineCard` 顶部显示场景标签、揭示后同步展示繁体粤语 + 普通话释义；繁简搜索归一表补齐 6 个新繁体字（`見氣請間閒齊` 合计 77 对）。
  3. **音频重录与缓存升级**（`src/course/audio.ts`、`assets/audio-data-*.js`、`index.html`、`manifest.webmanifest`、`sw.js`）：用 Edge TTS `zh-HK-HiuGaaiNeural`（`-10%`）合成 8 句并裁剪静音，`AUDIO_VERSION` 升至 `9`（全站 254 条，7 分片，1907 KiB），`sw.js` 离线缓存同步升至 `jyutping-offline-v9-4c411494`；同步更新 `README.md` 与 `HANDOFF.md`。
- **验证结果**：
  - **逐句听测**：8 句整句音频均经逐字听测核验，每个字音节与声调（含 `行街 haang4 gaai1`、`喺 hai2`、`食咗飯未` 等）与标注粤拼 100% 一致；打包分片经 SHA-256 校验与听测原 MP3 字节级一致。
  - **构建与单测**：`bun run typecheck` 通过（0 错误），`bun run build` 通过（`assets/app.js` 301.1 KiB `?v=8597b7fd`、`assets/app.css` 20.8 KiB `?v=26370478`、`audio?v=9`、`sw.js` `jyutping-offline-v9-4c411494`）；254 条清单对齐、8 句字数与粤拼逐音节校验、77 对繁简映射、零旧歌词残留全部通过。
- **遗留/待办**：
  - **【进行中】**推送 `main` 并在线核对 GitHub Pages 第 7 课「日常句子拼读」与 v9 音频点播。
  - **【低优 / 可选抽检】**6 条同源真人拼接边缘音（`a/et/oet` 及 `a6/pet6/oet6`）与常规 TTS 偶发异读抽检（非阻塞）。
  - **【待 Jason 手机实测】**实机麦克风跟读对比录播 + 安卓/iOS「添加到主屏幕」断网离线点读。

## 2026-12-30 第 7 课日常句子（v9）线上 Pages 验证补记（Antigravity）

- **提交号**：`fcb4b0d`（第 7 课「日常句子拼读」8 句常见日常粤语 + `AUDIO_VERSION = 9`，共 254 条音频），已推送 `origin/main` 并部署上线。
- **线上实测（`https://jasdkc.github.io/cantonese-jyutping-learning/`）**：
  - 新版资产全部 HTTP 200：`assets/app.js?v=8597b7fd`、7 个 `assets/audio-data-1..7.js?v=9`、`sw.js`（`jyutping-offline-v9-4c411494`），meta 与速查离线提示均为「254 条」；全程零控制台报错、零页面报错、零错误提示。
  - 第 7 课标题为「第 7 课 · 日常句子拼读」，旧歌词名称彻底清除；8 张日常整句卡与 8 个场景标签完整渲染；实测揭示并点播「好耐冇見 / 好久不见」与「請問地鐵站喺邊度 / 请问地铁站在哪里」正常无报错。
  - 速查表简体搜「请问地铁」「好久不见」均准确命中新句子。
- **当前待办状态**：
  - **【低优 / 可选抽检】**6 条同源真人拼接边缘音（`a/et/oet` 及 `a6/pet6/oet6`）与常规 TTS 偶发异读抽检（非阻塞）。
  - **【待 Jason 手机实测】**实机麦克风跟读对比录播 + 安卓/iOS「添加到主屏幕」断网离线点读。
