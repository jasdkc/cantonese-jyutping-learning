#!/usr/bin/env python3
"""重新生成粤语录音，并打包成 assets/audio-data-*.js 数据分片。

录音是预生成数据，不走设备端 speechSynthesis（无粤语语音包时会回退普通话）。
主体合成引擎：Microsoft Edge TTS，香港粤语具名语音 zh-HK-HiuGaaiNeural，语速 -10%。

以下条目无法用该引擎直接合成，mp3 已随仓库以 base64 分片提交；全量重生成时
脚本会保留 audio-raw/ 里已有的这些 mp3（缺失则报错说明，不会用错音冒充）：
- deu6 掉：真人录音（Lingua Libre 录音者 Justinrleung，CC BY-SA 4.0，
  文件 LL-Q9186 (yue)-Justinrleung-掉.wav，裁剪 + 响度归一化）。
- lem2 舔 / gep6 夾 / pet6 坺 / oet6 / a6：同一 HiuGaai 语音的音段拼接
  （ɛ 元音取自謝 ze6 / 寫 se2，声母与韵尾取自同语音例字；oet6 为 œ 降调）。
  Edge 三个香港语音词组语境实测仍读读书音（掉 diu6、舔 tim2、夾 gaap3），
  SSML 注音被服务端拒绝，故不用合成整字。卡片标注「音段拼接」。
- final-<韵母> 59 条韵母单独音：从例字整字录音切出韵母段（元音起始点切分，
  头部短淡入，保留声调与韵尾）；eu 从 deu6 真人录音切，em/ep/et 从拼接版
  整字切，a/oet/m/ng 整段即韵母。
- m5 五（懶音）：由 m4 唔分段变调派生（音高改上升）。

懶音派生（脚本自动处理）：o5 由 ngo5 切掉 ng 声母，aa4 由 ngaa4、au4 由
ngau4 同理切掉 ng 声母——懶音的本质就是声母脱落。

用法：
    pip install edge-tts          # 一次性安装合成工具（需联网）
    python3 scripts/generate-audio.py --unpack     # 从仓库分片解出 audio-raw/*.mp3（新环境先解包，或运行 --only 时自动解包缺失条目）
    python3 scripts/generate-audio.py              # 重生成可合成条目 + 打包
    python3 scripts/generate-audio.py --only si1 gwong2   # 只重录指定条目后打包
    python3 scripts/generate-audio.py --pack-only audio-raw  # 不合成，只把已有 mp3 打包

条目清单在 scripts/audio-manifest.json（id -> 合成文本/来源说明），与
src/course/items.ts 的登记及 59 条韵母单独音一一对应；加词时两边都要加。
中间产物 mp3 放在 audio-raw/（不入库）；入库的只有打包后的
base64 文本分片 assets/audio-data-*.js，脚本会自动更新 index.html 里的分片引用。
装有 ffmpeg 时会自动裁掉首尾静音（--no-trim 可关）。
"""
import argparse
import base64
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST_PATH = ROOT / "scripts" / "audio-manifest.json"
AUDIO_TS_PATH = ROOT / "src" / "course" / "audio.ts"
ASSETS = ROOT / "assets"
INDEX_HTML = ROOT / "index.html"
SHARD_TARGET_BYTES = 300_000  # 每分片约 300KB 文本
VOICE = "zh-HK-HiuGaaiNeural"
RATE = "-10%"
# o5（我，香港口语懶音读法）无法直接合成：合成「我」只会得到标准音 ngo5。
# 懶音的本质就是 ng- 声母脱落，所以 o5 由 ngo5 同一条录音剪掉 ng 鼻音段
# （裁剪后 ngo5 的前 0.145s）得到，元音与 5 调音高保持不变。
DERIVED = {"o5": ("ngo5", 0.145), "aa4": ("ngaa4", 0.09), "au4": ("ngau4", 0.09)}
# 无法直接合成、mp3 随仓库提交的条目（真人录音/音段拼接/韵母切分/变调派生，见上）
SPECIAL_IDS = {"deu6", "lem2", "gep6", "pet6", "oet6", "a6", "m5"}
SHARD_ENTRY_RE = re.compile(r'^\s*"([^"]+)":\s*"([A-Za-z0-9+/=]+)",?\s*$')


def load_manifest() -> dict:
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))


def read_audio_version() -> str:
    if AUDIO_TS_PATH.exists():
        m = re.search(r"AUDIO_VERSION\s*=\s*(\d+)", AUDIO_TS_PATH.read_text(encoding="utf-8"))
        if m:
            return m.group(1)
    return "1"


def unpack(mp3_dir: Path, overwrite: bool = False) -> int:
    """从仓库已提交的 assets/audio-data-*.js 解包 mp3 到 mp3_dir，
    让新环境可以直接跑 --only 加词或保留特殊/切分条目而不报错。"""
    mp3_dir.mkdir(parents=True, exist_ok=True)
    count = 0
    for shard in sorted(ASSETS.glob("audio-data-*.js")):
        for line in shard.read_text(encoding="utf-8").splitlines():
            m = SHARD_ENTRY_RE.match(line)
            if not m:
                continue
            item_id, b64 = m.group(1), m.group(2)
            out = mp3_dir / f"{item_id}.mp3"
            if overwrite or not out.exists() or out.stat().st_size == 0:
                out.write_bytes(base64.b64decode(b64))
                count += 1
    return count


def synthesize(text: str, out: Path) -> None:
    cmd = [
        sys.executable, "-m", "edge_tts",
        "--voice", VOICE, f"--rate={RATE}",
        "--text", text, "--write-media", str(out),
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0 or not out.exists() or out.stat().st_size == 0:
        raise RuntimeError(
            f"合成失败（{text}）：{result.stderr.strip()[-500:]}\n"
            "请确认已 pip install edge-tts 且网络可达微软语音服务。"
        )


def trim_silence(path: Path) -> None:
    """用 ffmpeg 裁首尾静音；没有 ffmpeg 就保留原文件。"""
    if not shutil.which("ffmpeg"):
        return
    tmp = path.with_suffix(".trim.mp3")
    filt = (
        "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,"
        "areverse,"
        "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,"
        "areverse"
    )
    result = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(path), "-af", filt,
         "-codec:a", "libmp3lame", "-q:a", "4", str(tmp)],
        capture_output=True, text=True,
    )
    if result.returncode == 0 and tmp.exists() and tmp.stat().st_size > 0:
        tmp.replace(path)
    else:
        tmp.unlink(missing_ok=True)


def pack(mp3_dir: Path, manifest: dict) -> list[Path]:
    """把 mp3_dir/<id>.mp3 逐条 base64 编码，分片写成 assets/audio-data-N.js，
    并同步 index.html 中标记区间的 <script> 引用。"""
    missing = [i for i in manifest if not (mp3_dir / f"{i}.mp3").exists()]
    if missing:
        raise SystemExit(f"缺少 {len(missing)} 条 mp3（先生成）：{missing[:10]}")

    shards: list[list[str]] = [[]]
    shard_bytes = 0
    for item_id in manifest:
        encoded = base64.b64encode((mp3_dir / f"{item_id}.mp3").read_bytes()).decode()
        line = f'  "{item_id}": "{encoded}",'
        if shard_bytes + len(line) > SHARD_TARGET_BYTES and shards[-1]:
            shards.append([])
            shard_bytes = 0
        shards[-1].append(line)
        shard_bytes += len(line) + 1

    ASSETS.mkdir(exist_ok=True)
    for stale in ASSETS.glob("audio-data-*.js"):
        stale.unlink()
    written = []
    for n, lines in enumerate(shards, start=1):
        path = ASSETS / f"audio-data-{n}.js"
        path.write_text(
            "// 预生成香港粤语音频数据（base64 mp3），由 scripts/generate-audio.py 生成，勿手改。\n"
            f"// 语音 {VOICE}，语速 {RATE}；本分片 {len(lines)} 条。\n"
            "Object.assign(window.__JYUTPING_AUDIO__ ??= {}, {\n"
            + "\n".join(lines)
            + "\n});\n",
            encoding="utf-8",
        )
        written.append(path)

    # 同步 index.html 的分片引用（标记区间内整段替换）
    html = INDEX_HTML.read_text(encoding="utf-8")
    start_marker = "<!-- audio-data:start -->"
    end_marker = "<!-- audio-data:end -->"
    if start_marker not in html or end_marker not in html:
        raise SystemExit("index.html 缺少 audio-data 标记，无法同步分片引用")
    audio_ver = read_audio_version()
    scripts = "\n".join(
        f'    <script src="./assets/{p.name}?v={audio_ver}" defer></script>' for p in written
    )
    head, rest = html.split(start_marker, 1)
    _, tail = rest.split(end_marker, 1)
    INDEX_HTML.write_text(
        f"{head}{start_marker}\n{scripts}\n    {end_marker}{tail}",
        encoding="utf-8",
    )
    return written


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--only", nargs="+", metavar="ID", help="只重录指定条目")
    parser.add_argument("--pack-only", metavar="DIR",
                        help="不合成，只把该目录里的 <id>.mp3 打包")
    parser.add_argument("--unpack", nargs="?", const="audio-raw", metavar="DIR",
                        help="从 assets/audio-data-*.js 解包 mp3 到指定目录（默认 audio-raw）后退出")
    parser.add_argument("--force", action="store_true", help="配合 --unpack 强制覆盖已有 mp3")
    parser.add_argument("--no-trim", action="store_true", help="不裁首尾静音")
    args = parser.parse_args()

    if args.unpack:
        out_dir = Path(args.unpack)
        if not out_dir.is_absolute():
            out_dir = ROOT / out_dir
        n = unpack(out_dir, overwrite=args.force)
        print(f"解包完成：写入 {n} 条 mp3 到 {out_dir}")
        return

    manifest = load_manifest()
    if args.pack_only:
        mp3_dir = Path(args.pack_only)
    else:
        mp3_dir = ROOT / "audio-raw"
        # 自动从仓库现有分片补齐 audio-raw 里缺失的 mp3（特别是特殊条目和 --only 外的条目）
        seeded = unpack(mp3_dir, overwrite=False)
        if seeded:
            print(f"已从现有分片补齐 {seeded} 条 mp3 到 {mp3_dir}")
        todo = args.only or list(manifest)
        unknown = [i for i in todo if i not in manifest]
        if unknown:
            raise SystemExit(f"清单里没有这些 id：{unknown}")
        for n, item_id in enumerate(todo, start=1):
            out = mp3_dir / f"{item_id}.mp3"
            if item_id in DERIVED:
                src_id, cut = DERIVED[item_id]
                src = mp3_dir / f"{src_id}.mp3"
                if not src.exists():
                    synthesize(manifest[src_id], src)
                    if not args.no_trim:
                        trim_silence(src)
                if not shutil.which("ffmpeg"):
                    raise SystemExit(f"派生 {item_id} 需要 ffmpeg")
                result = subprocess.run(
                    ["ffmpeg", "-y", "-v", "error", "-i", str(src),
                     "-af", f"atrim=start={cut},asetpts=PTS-STARTPTS,"
                            "afade=t=in:st=0:d=0.012,adelay=50:all=1",
                     "-codec:a", "libmp3lame", "-q:a", "4", str(out)],
                    capture_output=True, text=True)
                if result.returncode != 0 or not out.exists():
                    raise RuntimeError(f"派生 {item_id} 失败：{result.stderr[-300:]}")
            elif item_id in SPECIAL_IDS or item_id.startswith("final-"):
                if not out.exists() or out.stat().st_size == 0:
                    raise SystemExit(
                        f"{item_id} 是真人录音/音段拼接/韵母切分条目，无法直接合成；"
                        "请保留仓库已提交的音频数据，或把 mp3 放到 audio-raw/ 后重试。"
                        "来源说明见脚本顶部与 README。")
            else:
                synthesize(manifest[item_id], out)
                if not args.no_trim:
                    trim_silence(out)
            print(f"[{n}/{len(todo)}] {item_id} {manifest[item_id]}")

    written = pack(mp3_dir, manifest)
    total = sum(p.stat().st_size for p in written)
    print(f"打包完成：{len(manifest)} 条 -> {len(written)} 个分片，共 {total/1024:.0f} KiB")


if __name__ == "__main__":
    main()
