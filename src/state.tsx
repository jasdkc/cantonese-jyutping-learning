// 学习进度（静态版）：已会标记 / 答题成绩 / 复习队列 / 课程完成全部存
// 浏览器 localStorage，无服务端。语义与原服务端版一致：
// - 答错回到复习队列，答对不自动改已会状态
// - 重置练习记录只清答题成绩与复习队列，保留已会标记与课程完成
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface ItemState {
  itemId: string;
  status: "learning" | "known";
  correct: number;
  wrong: number;
  /** 是否在复习队列：答错或手动标不熟时置 true，标已会时置 false */
  needsReview?: boolean;
}

/** 某条目当前是否应在复习队列（兼容旧版无 needsReview 字段的 localStorage） */
export function isInReview(st: ItemState): boolean {
  if (st.status === "known") return false;
  if (typeof st.needsReview === "boolean") return st.needsReview;
  return st.wrong > 0 || (st.correct === 0 && st.wrong === 0);
}

export interface LessonState {
  lessonId: string;
  completed: boolean;
  quizBest: number;
  quizTotal: number;
}

interface StoredProgress {
  items: ItemState[];
  lessons: LessonState[];
}

const STORAGE_KEY = "cantonese-jyutping-learning:progress:v1";
const EMPTY: StoredProgress = { items: [], lessons: [] };

function loadProgress(): StoredProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    const items = (Array.isArray(parsed.items) ? parsed.items : []).filter(
      (i): i is ItemState =>
        typeof i?.itemId === "string" &&
        (i.status === "learning" || i.status === "known") &&
        Number.isFinite(i.correct) &&
        Number.isFinite(i.wrong) &&
        (i.needsReview === undefined || typeof i.needsReview === "boolean"),
    );
    const lessons = (Array.isArray(parsed.lessons) ? parsed.lessons : []).filter(
      (l): l is LessonState =>
        typeof l?.lessonId === "string" &&
        typeof l.completed === "boolean" &&
        Number.isFinite(l.quizBest) &&
        Number.isFinite(l.quizTotal),
    );
    return { items, lessons };
  } catch {
    return EMPTY;
  }
}

interface ProgressCtx {
  itemState: Map<string, ItemState>;
  lessonState: Map<string, LessonState>;
  isKnown: (itemId: string) => boolean;
  mark: (itemId: string, status: "learning" | "known") => void;
  recordAnswer: (itemId: string, correct: boolean) => void;
  completeLesson: (lessonId: string, score: number, total: number) => void;
  resetPractice: () => void;
  reset: () => void;
  loading: boolean;
}

const Ctx = createContext<ProgressCtx | null>(null);

export function useProgress(): ProgressCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useProgress outside ProgressProvider");
  return ctx;
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<StoredProgress>(loadProgress);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // localStorage 不可用（隐私模式/配额）时退化为仅内存，功能不受影响
    }
  }, [progress]);

  // 多标签页打开时同步进度
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setProgress(loadProgress());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const mark = useCallback((itemId: string, status: "learning" | "known") => {
    setProgress((p) => {
      const needsReview = status === "learning";
      const existing = p.items.find((i) => i.itemId === itemId);
      const items = existing
        ? p.items.map((i) => (i.itemId === itemId ? { ...i, status, needsReview } : i))
        : [...p.items, { itemId, status, correct: 0, wrong: 0, needsReview }];
      return { ...p, items };
    });
  }, []);

  const recordAnswer = useCallback((itemId: string, correct: boolean) => {
    setProgress((p) => {
      const existing = p.items.find((i) => i.itemId === itemId);
      const items = existing
        ? p.items.map((i) =>
            i.itemId === itemId
              ? {
                  ...i,
                  correct: i.correct + (correct ? 1 : 0),
                  wrong: i.wrong + (correct ? 0 : 1),
                  // 答错回到复习队列；答对不自动改已会状态，避免误判
                  status: correct ? i.status : ("learning" as const),
                  needsReview: correct ? i.needsReview : true,
                }
              : i,
          )
        : [
            ...p.items,
            {
              itemId,
              status: "learning" as const,
              correct: correct ? 1 : 0,
              wrong: correct ? 0 : 1,
              needsReview: !correct,
            },
          ];
      return { ...p, items };
    });
  }, []);

  const completeLesson = useCallback(
    (lessonId: string, score: number, total: number) => {
      setProgress((p) => {
        const existing = p.lessons.find((l) => l.lessonId === lessonId);
        const best = Math.max(existing?.quizBest ?? 0, score);
        const lessons = existing
          ? p.lessons.map((l) =>
              l.lessonId === lessonId
                ? { ...l, completed: true, quizBest: best, quizTotal: total }
                : l,
            )
          : [...p.lessons, { lessonId, completed: true, quizBest: best, quizTotal: total }];
        return { ...p, lessons };
      });
    },
    [],
  );

  const resetPractice = useCallback(() => {
    setProgress((p) => ({
      // 复习队列 = 非已会条目，整条删掉；已会保留只清计数
      items: p.items
        .filter((i) => i.status === "known")
        .map((i) => ({ ...i, correct: 0, wrong: 0, needsReview: false })),
      // 课程完成状态保留，只清课后小练习成绩
      lessons: p.lessons.map((l) => ({ ...l, quizBest: 0, quizTotal: 0 })),
    }));
  }, []);

  const reset = useCallback(() => setProgress(EMPTY), []);

  const itemState = useMemo(
    () => new Map(progress.items.map((i) => [i.itemId, i])),
    [progress.items],
  );
  const lessonState = useMemo(
    () => new Map(progress.lessons.map((l) => [l.lessonId, l])),
    [progress.lessons],
  );

  const value: ProgressCtx = {
    itemState,
    lessonState,
    isKnown: (id) => itemState.get(id)?.status === "known",
    mark,
    recordAnswer,
    completeLesson,
    resetPractice,
    reset,
    loading: false,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
