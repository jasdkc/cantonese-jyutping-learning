// 纯本地跟读自听录音组件：
// - 使用浏览器原生 MediaRecorder，录音只留在内存 Blob（URL.createObjectURL），绝不上传、不写盘
// - 录完立刻释放麦克风轨道；切换卡片或卸载时自动撤销 objectURL
// - 支持「标准音 → 我的录音」一键连播对比，方便自查声调、圆唇与韵尾
import { useCallback, useEffect, useRef, useState } from "react";
import { EqBars } from "./components";
import { usePlayer } from "./player";

const MAX_RECORD_MS = 8000;

export function pickRecorderMime(): string | undefined {
  if (
    typeof MediaRecorder === "undefined" ||
    typeof MediaRecorder.isTypeSupported !== "function"
  ) {
    return undefined;
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  return candidates.find((m) => MediaRecorder.isTypeSupported(m));
}

export function isRecordingSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== "undefined"
  );
}

export function ShadowRecorder({
  standardId,
  resetKey,
  showCompare = true,
  compact = false,
}: {
  /** 标准示范音频 id；无对应整音节示范时传 null/undefined，仅提供「听我的录音」 */
  standardId?: string | null;
  /** 切题/切词时变更此 key，自动停止录音并清理旧 Blob */
  resetKey: string;
  /** 遮汉字/未揭示答案阶段传 false，避免提前播放标准音泄题 */
  showCompare?: boolean;
  compact?: boolean;
}) {
  const { playUrl, playCompare, stop, playingId } = usePlayer();
  const [supported] = useState(isRecordingSupported);
  const [recording, setRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [durationSec, setDurationSec] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number>(0);
  const tickRef = useRef<number | undefined>(undefined);
  const autoStopRef = useRef<number | undefined>(undefined);
  const blobUrlRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  const tag = `__rec_${resetKey}`;

  const releaseMic = useCallback(() => {
    window.clearInterval(tickRef.current);
    window.clearTimeout(autoStopRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    recorderRef.current = null;
  }, []);

  const clearBlob = useCallback(() => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    setBlobUrl(null);
    setDurationSec(null);
  }, []);

  const stopRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      try {
        rec.stop();
      } catch {
        releaseMic();
        setRecording(false);
      }
    } else {
      releaseMic();
      setRecording(false);
    }
  }, [releaseMic]);

  // 切换条目时重置录音状态
  useEffect(() => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.onstop = null;
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    releaseMic();
    clearBlob();
    setRecording(false);
    setElapsedMs(0);
    setError(null);
  }, [resetKey, releaseMic, clearBlob]);

  // 卸载时释放麦克风与 Blob
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.onstop = null;
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      releaseMic();
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [releaseMic]);

  const startRecording = async () => {
    if (!supported || recording) return;
    setError(null);
    stop(); // 先停掉正在播放的示范音，防止串进麦克风
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      chunksRef.current = [];
      const mimeType = pickRecorderMime();
      const rec = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      recorderRef.current = rec;
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      setRecording(true);

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const dur = Math.max(0.2, (Date.now() - startedAtRef.current) / 1000);
        const type = rec.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        chunksRef.current = [];
        releaseMic();
        if (!mountedRef.current) return;
        setRecording(false);
        if (blob.size === 0) {
          setError("录音为空，请靠近麦克风重试");
          return;
        }
        if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
        const url = URL.createObjectURL(blob);
        blobUrlRef.current = url;
        setBlobUrl(url);
        setDurationSec(dur);
      };
      rec.onerror = () => {
        releaseMic();
        if (!mountedRef.current) return;
        setRecording(false);
        setError("录音中断，请重试");
      };

      rec.start();
      tickRef.current = window.setInterval(() => {
        setElapsedMs(Date.now() - startedAtRef.current);
      }, 100);
      autoStopRef.current = window.setTimeout(() => {
        stopRecording();
      }, MAX_RECORD_MS);
    } catch (err) {
      releaseMic();
      setRecording(false);
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setError("未获得麦克风权限，请在浏览器地址栏允许麦克风后再试");
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setError("未检测到可用麦克风设备");
      } else {
        setError("无法开启麦克风，请确认处于 HTTPS 页面且麦克风未被占用");
      }
    }
  };

  if (!supported) {
    if (compact) return null;
    return (
      <p className="mt-2 text-xs text-[var(--dim)]">
        当前浏览器不支持本地麦克风跟读（需 HTTPS 页面）。
      </p>
    );
  }

  const canCompare = Boolean(standardId && showCompare && blobUrl);
  const playingRec = playingId === tag;

  return (
    <div className={compact ? "mt-2" : "mt-3 border-t border-[var(--border)] pt-2.5"}>
      {recording ? (
        <button
          type="button"
          onClick={stopRecording}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--red)] py-2 text-sm font-medium text-white"
        >
          <span>⏹ 停止录音</span>
          <span className="jp text-xs opacity-90">
            {(elapsedMs / 1000).toFixed(1)}s / {MAX_RECORD_MS / 1000}s
          </span>
        </button>
      ) : blobUrl ? (
        <div className="flex flex-wrap gap-1.5">
          {canCompare && standardId ? (
            <button
              type="button"
              onClick={() => playCompare(standardId, blobUrl, tag)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-[var(--accent)]"
            >
              {playingRec || playingId === standardId ? <EqBars /> : "▶"} 对比：标准音 → 我的录音
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => playUrl(blobUrl, tag)}
            className={`flex items-center justify-center gap-1.5 rounded-lg bg-[var(--surface2)] px-3 py-2 text-xs font-medium ${
              canCompare ? "" : "flex-1"
            }`}
          >
            {playingRec ? <EqBars /> : "🔊"}{" "}
            {canCompare ? "只听自己" : "听我的录音"}
            {durationSec ? `（${durationSec.toFixed(1)}s）` : ""}
          </button>
          <button
            type="button"
            aria-label="重新跟读录音"
            onClick={() => void startRecording()}
            className="rounded-lg bg-[var(--surface2)] px-3 py-2 text-xs font-medium text-[var(--dim)]"
          >
            🎙 重录
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => void startRecording()}
          className="w-full rounded-lg bg-[var(--surface2)] py-2 text-xs font-medium text-[var(--dim)]"
        >
          🎙 {compact ? "跟读自听（纯本地）" : "跟读录音自听（纯本地内存，不上传）"}
        </button>
      )}
      {error && (
        <p role="alert" className="mt-1.5 text-xs text-[var(--red)]">
          {error}
        </p>
      )}
    </div>
  );
}
