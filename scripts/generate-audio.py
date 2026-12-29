#!/usr/bin/env python3
"""重新生成粤语录音，并打包成 assets/audio-data-*.js 数据分片。

录音是预生成数据，不走设备端 speechSynthesis（无粤语语音包时会回退普通话）。
音源构成：
1. 常规例字/日常词/歌词句：Microsoft Edge TTS 香港粤语具名语音
   `zh-HK-HiuGaaiNeural`，语速 -10%。
2. 56 条韵母单独音（final-<韵母>）以及 deu6 掉 / lem2 舔 / gep6 夾 / sik3 錫：
   采用《粵音資料集叢》（jyutnet/jyutnet-cantonese-syllables，CC BY 4.0，
   署名「粵音資料集叢」）土生香港真人原生零声母/音节录音（非整字硬切）。
3. 3 条 2018 新增/极罕见边缘韵母（a/et/oet 及其例字 a6/pet6/oet6）：
   由同一位《粵音資料集叢》香港真人发音人 kt 的原生录音可复现拼接
   （a6/final-a 取 an6 前 120ms 短 [ɐ] 平滑淡出；final-et 取 e6 + aat6 55ms -t 尾；
   pet6 取 pe6 + aat6 55ms -t 尾；oet6/final-oet 取 oe6 + eot6 90ms -t 尾），
   卡片标注「真人音段拼接」。
4. 懶音派生：o5/aa4/au4 由标准音剪掉 ng 声母自动派生，m5 由 m4 变调派生。

用法：
    pip install edge-tts          # 一次性安装合成工具（需联网）
    python3 scripts/generate-audio.py --unpack     # 从仓库分片解出 audio-raw/*.mp3
    python3 scripts/generate-audio.py --fetch-jyutnet  # 拉取/重生成全部 59 条韵母 + 真人特殊条目并打包
    python3 scripts/generate-audio.py              # 重生成可合成条目 + 打包
    python3 scripts/generate-audio.py --only hot3  # 只重录指定条目后打包（自动补齐其余 mp3）
    python3 scripts/generate-audio.py --pack-only audio-raw  # 不合成，只把已有 mp3 打包

条目清单在 scripts/audio-manifest.json（id -> 合成文本/来源说明），与
src/course/items.ts 的登记及 59 条韵母单独音一一对应；加词时两边都要加。
中间产物 mp3 放在 audio-raw/（不入库）；入库的只有打包后的
base64 文本分片 assets/audio-data-*.js，脚本会自动更新 index.html 里的分片引用。
装有 ffmpeg 时会自动裁首尾静音与响度归一（--no-trim 可关）。
"""
import argparse
import base64
import concurrent.futures
import json
import math
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import urllib.request
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST_PATH = ROOT / "scripts" / "audio-manifest.json"
AUDIO_TS_PATH = ROOT / "src" / "course" / "audio.ts"
ASSETS = ROOT / "assets"
INDEX_HTML = ROOT / "index.html"
SHARD_TARGET_BYTES = 300_000  # 每分片约 300KB 文本
VOICE = "zh-HK-HiuGaaiNeural"
RATE = "-10%"
JYUTNET_RAW = "https://raw.githubusercontent.com/jyutnet/jyutnet-cantonese-syllables/master"

# 懶音派生：由标准音剪掉 ng 鼻音段得到
DERIVED = {"o5": ("ngo5", 0.145), "aa4": ("ngaa4", 0.09), "au4": ("ngau4", 0.09)}

# 《粵音資料集叢》真人原生录音直接对应的单音节（CC BY 4.0，署名「粵音資料集叢」）
JYUTNET_DIRECT_SYLLABLES = {
    "deu6": "sound/kt/eu/6/deu6.opus",
    "lem2": "sound/kt/em/2/lem2.opus",
    "gep6": "sound/kt/ep/6/gep6.opus",
    "sik3": "sound/kt/ik/3/sik3.opus",
}
# 由《粵音資料集叢》kt 同一真人发音人音段可复现拼接的 3 个罕见边缘韵母及其例字
JYUTNET_SPLICED_IDS = {"a6", "final-a", "pet6", "final-et", "oet6", "final-oet"}
# 无法用 Edge TTS 直接合成的条目集合
SPECIAL_IDS = set(JYUTNET_DIRECT_SYLLABLES) | JYUTNET_SPLICED_IDS | {"m5"}
SHARD_ENTRY_RE = re.compile(r'^\s*"([^"]+)":\s*"([A-Za-z0-9+/=]+)",?\s*$')
KT_FINAL_RE = re.compile(r"kt/([a-z]+)/([1-6])/([a-z]+[1-6])")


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
    让新环境可以直接跑 --only 加词或保留特殊条目而不报错。"""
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


def _fetch_opus(rel_path: str, cache_dir: Path) -> Path:
    dest = cache_dir / rel_path.replace("/", "_")
    if dest.exists() and dest.stat().st_size > 0:
        return dest
    req = urllib.request.Request(
        f"{JYUTNET_RAW}/{rel_path}",
        headers={"User-Agent": "cantonese-jyutping-learning"},
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        dest.write_bytes(resp.read())
    return dest


def _convert_kt_to_mp3(src: Path, out: Path, trim: bool = True) -> None:
    """将《粵音資料集叢》原生录音或拼接 wav 转为 24kHz 单声道 mp3，
    只裁深静音并响度归一到 -17 LUFS（与 HiuGaaiNeural 持平），保留自然起音与收尾。"""
    filters = []
    if trim:
        filters.append(
            "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,"
            "areverse,"
            "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,"
            "areverse"
        )
    filters.append("loudnorm=I=-17:TP=-1.5:LRA=11")
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(src),
         "-ar", "24000", "-ac", "1", "-af", ",".join(filters),
         "-codec:a", "libmp3lame", "-q:a", "4", str(out)],
        check=True,
    )


def _read_pcm24k(src: Path) -> list[float]:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        wav_path = Path(tf.name)
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(src),
             "-ar", "24000", "-ac", "1", "-f", "wav", str(wav_path)],
            check=True,
        )
        with wave.open(str(wav_path), "rb") as wf:
            raw = wf.readframes(wf.getnframes())
        return [s / 32768.0 for s in struct.unpack(f"<{len(raw)//2}h", raw)]
    finally:
        wav_path.unlink(missing_ok=True)


def _write_wav24k(path: Path, samples: list[float]) -> None:
    clamped = [max(-1.0, min(1.0, s)) for s in samples]
    raw = struct.pack(f"<{len(clamped)}h", *(int(s * 32767) for s in clamped))
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(24000)
        wf.writeframes(raw)


def _find_speech(samples: list[float]) -> tuple[int, int]:
    win, step = 240, 120
    prof = [
        math.sqrt(sum(x * x for x in samples[i:i + win]) / win)
        for i in range(0, max(1, len(samples) - win), step)
    ]
    mx = max(prof)
    pk = prof.index(mx)
    s = pk
    while s > 0 and prof[s - 1] > mx * 0.04:
        s -= 1
    e = pk
    while e < len(prof) - 1 and prof[e + 1] > mx * 0.04:
        e += 1
    return s * step, min(len(samples), (e + 1) * step + win)


def _crossfade(a: list[float], b: list[float], n_cf: int) -> list[float]:
    n_cf = min(n_cf, len(a), len(b))
    out = list(a[:-n_cf])
    for i in range(n_cf):
        w = 0.5 * (1 - math.cos(math.pi * i / n_cf))
        out.append(a[len(a) - n_cf + i] * (1 - w) + b[i] * w)
    out.extend(b[n_cf:])
    return out


def _fade_edges(samples: list[float], fade_in: int = 120, fade_out: int = 240) -> list[float]:
    s = list(samples)
    for i in range(min(fade_in, len(s))):
        s[i] *= 0.5 * (1 - math.cos(math.pi * i / fade_in))
    for i in range(min(fade_out, len(s))):
        idx = len(s) - 1 - i
        s[idx] *= 0.5 * (1 - math.cos(math.pi * i / fade_out))
    return s


def fetch_jyutnet_entries(mp3_dir: Path, manifest: dict) -> int:
    """从《粵音資料集叢》（CC BY 4.0）拉取 56 条原生零声母韵母、
    deu6/lem2/gep6/sik3 真人音节，并可复现拼接 a6/pet6/oet6 及其韵母音。"""
    if not shutil.which("ffmpeg"):
        raise SystemExit("处理《粵音資料集叢》音频需要 ffmpeg")
    mp3_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="jyutnet_kt_") as td:
        cache = Path(td)
        direct_jobs: list[tuple[str, str]] = list(JYUTNET_DIRECT_SYLLABLES.items())
        for item_id, desc in manifest.items():
            if item_id.startswith("final-") and item_id not in JYUTNET_SPLICED_IDS:
                m = KT_FINAL_RE.search(desc)
                if not m:
                    raise SystemExit(f"{item_id} 在 audio-manifest.json 中缺少 kt 路径标注：{desc}")
                fin, tone, syl = m.groups()
                direct_jobs.append((item_id, f"sound/kt/{fin}/{tone}/{syl}.opus"))

        helper_paths = {
            "an6": "sound/kt/an/6/an6.opus",
            "e6": "sound/kt/e/6/e6.opus",
            "pe6": "sound/kt/e/6/pe6.opus",
            "aat6": "sound/kt/aat/6/aat6.opus",
            "oe6": "sound/kt/oe/6/oe6.opus",
            "eot6": "sound/kt/eot/6/eot6.opus",
        }
        all_rel = sorted({rel for _, rel in direct_jobs} | set(helper_paths.values()))
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
            list(pool.map(lambda rel: _fetch_opus(rel, cache), all_rel))

        # 1. 转换全部 60 条原生零声母/真人音节（56 final-* + deu6/lem2/gep6/sik3）
        for item_id, rel in direct_jobs:
            src = _fetch_opus(rel, cache)
            _convert_kt_to_mp3(src, mp3_dir / f"{item_id}.mp3", trim=True)

        # 2. 可复现构建 3 个罕见边缘韵母及其例字（同源真人发音人 kt）
        pcm_an6 = _read_pcm24k(_fetch_opus(helper_paths["an6"], cache))
        s_an, _ = _find_speech(pcm_an6)
        a6_seg = _fade_edges(pcm_an6[max(0, s_an - 120):s_an + int(0.120 * 24000)], fade_in=120, fade_out=1200)

        pcm_e6 = _read_pcm24k(_fetch_opus(helper_paths["e6"], cache))
        s_e, _ = _find_speech(pcm_e6)
        pcm_pe6 = _read_pcm24k(_fetch_opus(helper_paths["pe6"], cache))
        s_pe, _ = _find_speech(pcm_pe6)
        pcm_aat6 = _read_pcm24k(_fetch_opus(helper_paths["aat6"], cache))
        s_aat, e_aat = _find_speech(pcm_aat6)
        t_tail = pcm_aat6[max(s_aat, e_aat - int(0.055 * 24000)):min(len(pcm_aat6), e_aat + 360)]
        et_seg = _fade_edges(_crossfade(pcm_e6[max(0, s_e - 120):s_e + int(0.185 * 24000)], t_tail, 480))
        pet6_seg = _fade_edges(_crossfade(pcm_pe6[max(0, s_pe - 240):s_pe + int(0.240 * 24000)], t_tail, 480))

        pcm_oe6 = _read_pcm24k(_fetch_opus(helper_paths["oe6"], cache))
        s_oe, _ = _find_speech(pcm_oe6)
        pcm_eot6 = _read_pcm24k(_fetch_opus(helper_paths["eot6"], cache))
        s_eot, e_eot = _find_speech(pcm_eot6)
        oet_tail = pcm_eot6[max(s_eot, e_eot - int(0.090 * 24000)):min(len(pcm_eot6), e_eot + 360)]
        oet6_seg = _fade_edges(_crossfade(pcm_oe6[max(0, s_oe - 120):s_oe + int(0.185 * 24000)], oet_tail, 720))

        spliced_map = {
            "a6": a6_seg,
            "final-a": a6_seg,
            "final-et": et_seg,
            "pet6": pet6_seg,
            "oet6": oet6_seg,
            "final-oet": oet6_seg,
        }
        for item_id, samples in spliced_map.items():
            wav_tmp = cache / f"{item_id}.wav"
            _write_wav24k(wav_tmp, samples)
            _convert_kt_to_mp3(wav_tmp, mp3_dir / f"{item_id}.mp3", trim=False)

        return len(direct_jobs) + len(spliced_map)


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
            f"// 常规条目：{VOICE}（{RATE}）；韵母单独音及真人特殊条目：粵音資料集叢 CC BY 4.0；本分片 {len(lines)} 条。\n"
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
    parser.add_argument("--fetch-jyutnet", action="store_true",
                        help="从《粵音資料集叢》（CC BY 4.0）拉取/重建全部 59 条韵母与真人特殊条目，并打包")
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

        if args.fetch_jyutnet:
            updated = fetch_jyutnet_entries(mp3_dir, manifest)
            print(f"已从《粵音資料集叢》（CC BY 4.0）生成/更新 {updated} 条真人与边缘韵母音频")
            if not args.only:
                written = pack(mp3_dir, manifest)
                total = sum(p.stat().st_size for p in written)
                print(f"打包完成：{len(manifest)} 条 -> {len(written)} 个分片，共 {total/1024:.0f} KiB")
                return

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
                        f"{item_id} 是真人录音/真人音段拼接/变调派生条目，无法用 Edge TTS 直接合成；"
                        "请运行 --fetch-jyutnet 拉取重建，或保留仓库已有音频后重试。")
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
