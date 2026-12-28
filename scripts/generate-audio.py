#!/usr/bin/env python3
"""重新生成全部粤语录音，并打包成 assets/audio-data-*.js 数据分片。

录音是预生成数据，不走设备端 speechSynthesis（无粤语语音包时会回退普通话）。
合成引擎：Microsoft Edge TTS，香港粤语具名语音 zh-HK-HiuGaaiNeural，语速 -10%。
例外：6 条口语/边缘韵母（deu6、lem2、gep6、pet6、oet6、a6）香港语音读不出其
口语读法，改用 espeak-ng 的 yue-Latn-jyutping 语音按粤拼直接合成（清单里这 6 条
的值就是粤拼输入），需本机装有 espeak-ng 与 ffmpeg；卡片上标注「合成音源不同」。

用法：
    pip install edge-tts          # 一次性安装合成工具（需联网）
    python3 scripts/generate-audio.py              # 全量重生成 + 打包
    python3 scripts/generate-audio.py --only si1 gwong2   # 只重录指定条目后打包
    python3 scripts/generate-audio.py --pack-only audio-raw  # 不合成，只把已有 mp3 打包

条目清单在 scripts/audio-manifest.json（id -> 合成文本/汉字），与
src/course/items.ts 的登记一一对应；加词时两边都要加。
中间产物 mp3 放在 audio-raw/（已 gitignore，不入库）；入库的只有打包后的
base64 文本分片 assets/audio-data-*.js，脚本会自动更新 index.html 里的分片引用。
装有 ffmpeg 时会自动裁掉首尾静音（--no-trim 可关）。
"""
import argparse
import base64
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST_PATH = ROOT / "scripts" / "audio-manifest.json"
ASSETS = ROOT / "assets"
INDEX_HTML = ROOT / "index.html"
SHARD_TARGET_BYTES = 300_000  # 每分片约 300KB 文本
VOICE = "zh-HK-HiuGaaiNeural"
RATE = "-10%"
# o5（我，香港口语懶音读法）无法直接合成：合成「我」只会得到标准音 ngo5。
# 懶音的本质就是 ng- 声母脱落，所以 o5 由 ngo5 同一条录音剪掉 ng 鼻音段
# （裁剪后 ngo5 的前 0.145s）得到，元音与 5 调音高保持不变。
DERIVED = {"o5": ("ngo5", 0.145)}
# 口语/边缘韵母：espeak-ng 按粤拼合成（Edge 香港语音读不出，见上）
ESPEAK_IDS = {"deu6", "lem2", "gep6", "pet6", "oet6", "a6"}


def load_manifest() -> dict:
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))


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


def synthesize_espeak(jyutping: str, out: Path) -> None:
    """espeak-ng yue-Latn-jyutping 按粤拼合成，响度对齐其余录音后转 mp3。"""
    if not shutil.which("espeak-ng") or not shutil.which("ffmpeg"):
        raise SystemExit("合成边缘韵母需要 espeak-ng 与 ffmpeg")
    wav = out.with_suffix(".espeak.wav")
    result = subprocess.run(
        ["espeak-ng", "-v", "yue-Latn-jyutping", "-s", "115",
         "-w", str(wav), jyutping],
        capture_output=True, text=True)
    if result.returncode != 0 or not wav.exists():
        raise RuntimeError(f"espeak-ng 合成失败（{jyutping}）：{result.stderr.strip()[-300:]}")
    result = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(wav),
         "-af", "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,"
                "areverse,"
                "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,"
                "areverse,loudnorm=I=-21:TP=-2",
         "-ar", "24000", "-codec:a", "libmp3lame", "-b:a", "64k", str(out)],
        capture_output=True, text=True)
    wav.unlink(missing_ok=True)
    if result.returncode != 0 or not out.exists() or out.stat().st_size == 0:
        raise RuntimeError(f"espeak 音频转换失败（{jyutping}）：{result.stderr.strip()[-300:]}")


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
    scripts = "\n".join(
        f'    <script src="./assets/{p.name}"></script>' for p in written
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
    parser.add_argument("--no-trim", action="store_true", help="不裁首尾静音")
    args = parser.parse_args()

    manifest = load_manifest()
    if args.pack_only:
        mp3_dir = Path(args.pack_only)
    else:
        mp3_dir = ROOT / "audio-raw"
        mp3_dir.mkdir(exist_ok=True)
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
                    raise SystemExit("派生 o5 需要 ffmpeg")
                result = subprocess.run(
                    ["ffmpeg", "-y", "-v", "error", "-i", str(src),
                     "-af", f"atrim=start={cut},asetpts=PTS-STARTPTS,"
                            "afade=t=in:st=0:d=0.012,adelay=50:all=1",
                     "-codec:a", "libmp3lame", "-q:a", "4", str(out)],
                    capture_output=True, text=True)
                if result.returncode != 0 or not out.exists():
                    raise RuntimeError(f"派生 {item_id} 失败：{result.stderr[-300:]}")
            elif item_id in ESPEAK_IDS:
                synthesize_espeak(manifest[item_id], out)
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
