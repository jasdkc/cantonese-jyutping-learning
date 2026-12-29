// 常驻播放器：页面内只有一个 <audio>，所有点读都走它。
// - 录音数据已随页面加载（assets/audio-data-*.js 的 base64），点读时在
//   点击手势内同步解码成 Blob 播放，不绕异步，避免手机浏览器拦截
// - 当前课音频后台预解码缓存（objectURL），顶栏显示缓存进度
// - 播放失败重新解码重试一次，再失败明确提示，绝不静默无声
// - 正常 / 慢速（playbackRate）全局切换
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AUDIO_VERSION, decodeAudio, hasAudio } from "./course/audio";

// 音频版本升级时清掉旧版本可能留下的 Cache Storage 条目，避免继续播旧录音。
function clearStaleAudioCache() {
  try {
    const key = "jyutping-audio-version";
    if (localStorage.getItem(key) === String(AUDIO_VERSION)) return;
    localStorage.setItem(key, String(AUDIO_VERSION));
    if ("caches" in window) {
      void caches.keys().then((names) =>
        Promise.all(
          names
            .filter((n) => n.includes("audio"))
            .map((n) => caches.delete(n)),
        ),
      );
    }
  } catch {
    // localStorage/Cache Storage 不可用时忽略
  }
}

interface PlayerCtx {
  play: (itemId: string) => void;
  /** 依次播放多条（懶音对比播放：标准音 -> 懶音），手动点播会取消队列 */
  playSequence: (itemIds: string[]) => void;
  playingId: string | null;
  slow: boolean;
  toggleSlow: () => void;
  preload: (itemIds: string[]) => void;
  cacheProgress: { done: number; total: number } | null;
  audioLoading: boolean;
}

const Ctx = createContext<PlayerCtx | null>(null);

export function usePlayer(): PlayerCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePlayer outside AudioProvider");
  return ctx;
}

export function AudioProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef(new Map<string, string>()); // itemId -> objectURL
  const retryRef = useRef<string | null>(null);
  const preloadGenRef = useRef(0);
  const queueRef = useRef<string[]>([]);
  const queueTimer = useRef<number | undefined>(undefined);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const playingIdRef = useRef<string | null>(null);
  const [slow, setSlow] = useState(false);
  const slowRef = useRef(false);
  const [toast, setToast] = useState<string | null>(null);
  const [cacheProgress, setCacheProgress] = useState<{ done: number; total: number } | null>(null);
  const [audioLoading, setAudioLoading] = useState(() => document.readyState !== "complete");
  const audioLoadingRef = useRef(document.readyState !== "complete");
  const pendingPreloadRef = useRef<string[] | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const setPlaying = useCallback((id: string | null) => {
    playingIdRef.current = id;
    setPlayingId(id);
  }, []);

  useEffect(() => {
    clearStaleAudioCache();
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  /** 取一条录音的 objectURL：优先缓存，未缓存则同步解码并入缓存 */
  const ensureUrl = useCallback((itemId: string): string | null => {
    const cached = cacheRef.current.get(itemId);
    if (cached) return cached;
    const blob = decodeAudio(itemId);
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    cacheRef.current.set(itemId, url);
    return url;
  }, []);

  const playInternal = useCallback(
    (itemId: string) => {
      const audio = audioRef.current;
      const url = ensureUrl(itemId);
      if (!url || !audio) {
        showToast(
          audioLoadingRef.current
            ? "音频正在加载中，请稍后再点"
            : "这条读音缺失，请刷新页面再试",
        );
        return;
      }
      retryRef.current = null;
      audio.src = url;
      audio.playbackRate = slowRef.current ? 0.65 : 1;
      setPlaying(itemId);
      audio.play().catch(() => {
        // 失败重试一次（丢弃可能坏掉的缓存，重新解码）
        if (retryRef.current !== itemId) {
          retryRef.current = itemId;
          const stale = cacheRef.current.get(itemId);
          if (stale) URL.revokeObjectURL(stale);
          cacheRef.current.delete(itemId);
          const fresh = ensureUrl(itemId);
          if (!fresh) {
            setPlaying(null);
            showToast("播放失败，请刷新页面再试");
            return;
          }
          audio.src = fresh;
          audio.playbackRate = slowRef.current ? 0.65 : 1;
          audio.play().catch(() => {
            setPlaying(null);
            showToast("播放失败，请刷新页面再试");
          });
        }
      });
    },
    [ensureUrl, showToast, setPlaying],
  );

  const play = useCallback(
    (itemId: string) => {
      queueRef.current = [];
      window.clearTimeout(queueTimer.current);
      playInternal(itemId);
    },
    [playInternal],
  );

  const playSequence = useCallback(
    (itemIds: string[]) => {
      const [first, ...rest] = itemIds;
      if (!first) return;
      queueRef.current = rest;
      window.clearTimeout(queueTimer.current);
      playInternal(first);
    },
    [playInternal],
  );

  const preload = useCallback(
    (itemIds: string[]) => {
      pendingPreloadRef.current = itemIds;
      const gen = ++preloadGenRef.current;
      const todo = [...new Set(itemIds)].filter(
        (id) => hasAudio(id) && !cacheRef.current.has(id),
      );
      if (todo.length === 0) {
        setCacheProgress(null);
        return;
      }
      let done = 0;
      setCacheProgress({ done: 0, total: todo.length });
      void (async () => {
        for (const id of todo) {
          if (preloadGenRef.current !== gen) return; // 已切课，放弃旧队列
          ensureUrl(id);
          done += 1;
          setCacheProgress(done >= todo.length ? null : { done, total: todo.length });
          // 让出主线程，进度条能刷新、页面不卡
          await new Promise((r) => setTimeout(r, 0));
        }
      })();
    },
    [ensureUrl],
  );

  // 非阻塞音频分片（defer）加载完成后补跑当前课预缓存
  useEffect(() => {
    if (!audioLoadingRef.current) return;
    const onReady = () => {
      audioLoadingRef.current = false;
      setAudioLoading(false);
      if (pendingPreloadRef.current) preload(pendingPreloadRef.current);
    };
    if (document.readyState === "complete") {
      onReady();
      return;
    }
    window.addEventListener("load", onReady, { once: true });
    return () => window.removeEventListener("load", onReady);
  }, [preload]);

  const toggleSlow = useCallback(() => {
    setSlow((s) => {
      slowRef.current = !s;
      if (audioRef.current) audioRef.current.playbackRate = !s ? 0.65 : 1;
      return !s;
    });
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onEnded = () => {
      const next = queueRef.current.shift();
      if (next) {
        queueTimer.current = window.setTimeout(() => playInternal(next), 420);
      } else {
        setPlaying(null);
      }
    };
    const onError = () => {
      // src 加载错误：若还没重试过，重新解码重试
      const id = playingIdRef.current;
      if (id && retryRef.current !== id && hasAudio(id)) {
        retryRef.current = id;
        const stale = cacheRef.current.get(id);
        if (stale) URL.revokeObjectURL(stale);
        cacheRef.current.delete(id);
        const fresh = ensureUrl(id);
        if (!fresh) return;
        audio.src = fresh;
        audio.playbackRate = slowRef.current ? 0.65 : 1;
        audio.play().catch(() => {
          setPlaying(null);
          showToast("播放失败，请刷新页面再试");
        });
      }
    };
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);
    return () => {
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
  }, [ensureUrl, showToast, playInternal, setPlaying]);

  return (
    <Ctx.Provider value={{ play, playSequence, playingId, slow, toggleSlow, preload, cacheProgress, audioLoading }}>
      {children}
      <audio ref={audioRef} preload="auto" className="hidden" />
      {toast && (
        <div
          role="alert"
          className="fixed inset-x-4 bottom-safe-offset-4 z-50 mx-auto max-w-md rounded-xl bg-[var(--red)] px-4 py-3 text-center text-sm font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </Ctx.Provider>
  );
}
