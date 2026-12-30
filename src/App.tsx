import { useEffect, useMemo, useState } from "react";
import { LESSONS, type Block, type Lesson } from "./course/lessons";
import {
  ALL_ITEMS,
  FINAL_EXAMPLE,
  FINAL_GROUPS,
  INITIAL_ROWS,
  ITEM_BY_ID,
  LAZY_GROUPS,
  SYLLABLES,
  parseSyllable,
} from "./course/items";
import {
  CollapsibleBlock,
  EqBars,
  FinalCard,
  FinalsTable,
  HeroSyllable,
  InitialsTable,
  ItemCard,
  ItemCardById,
  Jp,
  JyutpingAnalyzer,
  LazyContrast,
  LineCard,
  MaskProvider,
  ToneChart,
  WordCard,
  analyzeJyutpingQuery,
  useMask,
} from "./components";
import {
  Challenge,
  FINAL_QUIZ_POOL,
  QuizSession,
  ResetPracticeRecords,
  type QuizMode,
} from "./quiz";
import { AudioProvider, usePlayer } from "./player";
import { ProgressProvider, isInReview, useProgress } from "./state";

type View = "course" | "practice" | "reference";

const LESSON_KEY = "cantonese-jyutping-learning:lesson:v1";

function loadLessonId(): string {
  const fallback = LESSONS[0]?.id ?? "l1";
  try {
    const saved = localStorage.getItem(LESSON_KEY);
    if (saved && LESSONS.some((l) => l.id === saved)) return saved;
  } catch {
    // ignore
  }
  return fallback;
}

// 繁简归一表（覆盖词库全部繁体字 + 常见查询用字），让简体检索可直接命中繁体例字与歌词
const TRAD = "詩試時錫婦媽蝦誇愛藍國計寶閃攝書孫歡風闊鄭鋸腳寫開學雞則龍廣東謝馬該飯飲點邊幾錢問題靚廳鐵細熱貴夾紛飛羈變萬雲曬講粵語聲韻調懶詞樂聽讀記練習乾見氣請間閒齊";
const SIMP = "诗试时锡妇妈虾夸爱蓝国计宝闪摄书孙欢风阔郑锯脚写开学鸡则龙广东谢马该饭饮点边几钱问题靓厅铁细热贵夹纷飞羁变万云晒讲粤语声韵调懒词乐听读记练习干见气请间闲齐";
const T2S = new Map([...TRAD].map((ch, i) => [ch, SIMP[i] ?? ch]));

function normalizeZh(s: string): string {
  let out = "";
  for (const ch of s.trim().toLowerCase()) out += T2S.get(ch) ?? ch;
  return out;
}

export function App() {
  return (
    <AudioProvider>
      <ProgressProvider>
        <Shell />
      </ProgressProvider>
    </AudioProvider>
  );
}

function Shell() {
  const [view, setView] = useState<View>("course");
  const [lessonId, setLessonId] = useState(loadLessonId);
  const { slow, toggleSlow, cacheProgress, audioLoading } = usePlayer();

  useEffect(() => {
    try {
      localStorage.setItem(LESSON_KEY, lessonId);
    } catch {
      // ignore
    }
  }, [lessonId]);

  const tabs: { id: View; label: string }[] = [
    { id: "course", label: "课程" },
    { id: "practice", label: "练习" },
    { id: "reference", label: "速查" },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/95 pt-safe backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-3 py-2">
          <nav className="flex flex-1 gap-1" aria-label="主导航">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={view === t.id}
                onClick={() => setView(t.id)}
                className={`flex-1 rounded-lg py-2 font-medium sm:flex-none sm:px-6 ${
                  view === t.id
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "bg-[var(--surface2)] text-[var(--dim)]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
          <button
            type="button"
            aria-pressed={slow}
            aria-label="切换慢速播放"
            onClick={toggleSlow}
            className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium ${
              slow
                ? "bg-[var(--accent-soft)] text-[var(--accent)] outline outline-1 outline-[var(--accent)]"
                : "bg-[var(--surface2)] text-[var(--dim)]"
            }`}
          >
            {slow ? "慢速中" : "慢速"}
          </button>
          <a
            href="https://jasdkc.github.io/cantonese-song-learning/"
            title="去「粤语歌曲学习」跟唱粤语歌，逐句粤拼+慢读"
            className="shrink-0 rounded-lg bg-[var(--surface2)] px-3 py-2 text-sm font-medium text-[var(--accent)]"
          >
            🎵 学唱
          </a>
        </div>
        {audioLoading ? (
          <div className="mx-auto max-w-3xl px-3 pb-1.5 text-xs text-[var(--dim)]" role="status">
            正在后台加载粤语音频数据…
          </div>
        ) : cacheProgress ? (
          <div className="mx-auto max-w-3xl px-3 pb-1.5 text-xs text-[var(--dim)]" role="status">
            正在缓存本课音频 {cacheProgress.done}/{cacheProgress.total}，缓存完点读更跟手…
          </div>
        ) : null}
      </header>

      <main className="mx-auto max-w-3xl px-3 pb-10">
        {view === "course" && (
          <CourseView lessonId={lessonId} onSelectLesson={setLessonId} />
        )}
        {view === "practice" && <PracticeView />}
        {view === "reference" && <ReferenceView />}
        <a
          href="https://jasdkc.github.io/cantonese-song-learning/"
          className="mt-8 block rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-center"
        >
          <span className="font-semibold text-[var(--accent)]">
            🎵 粤语歌曲学习 →
          </span>
          <span className="mt-0.5 block text-sm text-[var(--dim)]">
            学完粤拼去跟唱：11 首粤语/台语歌，逐句粤拼 + 慢读 + 原唱跟唱
          </span>
        </a>
      </main>
    </div>
  );
}

// ——— 课程 ———

function lessonAudioIds(lesson: Lesson): string[] {
  const ids = new Set<string>(lesson.quizPool);
  const add = (id?: string) => {
    if (id) ids.add(id);
  };
  for (const b of lesson.blocks) {
    if (b.type === "hero") add(b.itemId);
    if (b.type === "cards" || b.type === "words" || b.type === "lines")
      b.itemIds.forEach(add);
    if (b.type === "contrast") b.pairs.flat().forEach(add);
    if (b.type === "tips") b.items.forEach((t) => t.itemIds?.forEach(add));
    if (b.type === "tones")
      ["si1", "si2", "si3", "si4", "si5", "si6"].forEach(add);
    if (b.type === "initials") INITIAL_ROWS.forEach((r) => add(r.exampleId));
    if (b.type === "finals")
      FINAL_GROUPS.forEach((g) =>
        g.finals.forEach((f) => {
          add(f.exampleId);
          if (f.exampleId) add(`final-${f.final}`);
        }),
      );
    if (b.type === "finalCards")
      b.finals.forEach((f) => {
        add(FINAL_EXAMPLE[f]);
        add(`final-${f}`);
      });
    if (b.type === "lazy")
      LAZY_GROUPS.filter((g) => !b.groupIds || b.groupIds.includes(g.id)).forEach(
        (g) =>
          g.pairs.forEach((pair) => {
            add(pair.standardId);
            add(pair.lazyId);
          }),
      );
  }
  // 词的逐音节音频也缓存
  for (const id of [...ids]) {
    const item = ITEM_BY_ID[id];
    if (item && item.kind !== "syllable") item.jp.split(" ").forEach(add);
  }
  return [...ids].filter((id) => ITEM_BY_ID[id] || id.startsWith("final-"));
}

function CourseView({
  lessonId,
  onSelectLesson,
}: {
  lessonId: string;
  onSelectLesson: (id: string) => void;
}) {
  const [listOpen, setListOpen] = useState(false);
  const { lessonState, isKnown } = useProgress();
  const { preload } = usePlayer();
  const lesson = LESSONS.find((l) => l.id === lessonId) ?? (LESSONS[0] as Lesson);
  const lessonIndex = LESSONS.findIndex((l) => l.id === lesson.id);
  // 第 6 课（日常词拼读实战）默认遮住汉字，强迫先按粤拼拼读再点卡揭晓；其余课可手动切换自测
  const [hideHanzi, setHideHanzi] = useState(lesson.id === "l6");
  const [maskEpoch, setMaskEpoch] = useState(0);

  useEffect(() => {
    setHideHanzi(lesson.id === "l6");
    setMaskEpoch((n) => n + 1);
  }, [lesson.id]);

  useEffect(() => {
    preload(lessonAudioIds(lesson));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  const showMaskToggle = lesson.id !== "l7";

  return (
    <div>
      <div className="flex items-center gap-2 py-3">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold">
            第 {lessonIndex + 1} 课 · {lesson.title}
          </h1>
          <p className="truncate text-sm text-[var(--dim)]">{lesson.subtitle}</p>
        </div>
        <button
          type="button"
          aria-expanded={listOpen}
          onClick={() => setListOpen((o) => !o)}
          className="shrink-0 rounded-lg bg-[var(--surface2)] px-3 py-2 text-sm font-medium"
        >
          课程列表 {listOpen ? "▲" : "▼"}
        </button>
      </div>

      {listOpen && (
        <ol className="mb-4 overflow-hidden rounded-[var(--radius)] border border-[var(--border)]">
          {LESSONS.map((l, i) => {
            const st = lessonState.get(l.id);
            const knownInPool = l.quizPool.filter((id) => isKnown(id)).length;
            return (
              <li key={l.id} className={i > 0 ? "border-t border-[var(--border)]" : ""}>
                <button
                  type="button"
                  aria-current={l.id === lesson.id}
                  onClick={() => {
                    onSelectLesson(l.id);
                    setListOpen(false);
                    window.scrollTo({ top: 0 });
                  }}
                  className={`flex w-full items-center gap-3 px-3 py-3 text-left ${
                    l.id === lesson.id ? "bg-[var(--accent-soft)]" : "bg-[var(--surface)]"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold ${
                      st?.completed
                        ? "bg-[var(--green)] text-white"
                        : "bg-[var(--surface2)] text-[var(--dim)]"
                    }`}
                  >
                    {st?.completed ? "✓" : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{l.title}</span>
                    <span className="block truncate text-sm text-[var(--dim)]">{l.subtitle}</span>
                  </span>
                  <span className="shrink-0 text-sm text-[var(--dim)]">
                    {st?.completed
                      ? st.quizTotal > 0
                        ? `小练习 ${st.quizBest}/${st.quizTotal}`
                        : "已完成"
                      : `已会 ${knownInPool}/${l.quizPool.length}`}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mb-4 rounded-lg bg-[var(--accent-soft)] px-3 py-2.5 text-sm leading-relaxed">
        <p>
          <strong>本课目标：</strong>
          {lesson.goal}
        </p>
        {showMaskToggle && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--accent)]/20 pt-2">
            <span className="text-xs text-[var(--dim)]">
              {hideHanzi
                ? "已遮住汉字：先看粤拼自己拼，点卡片揭晓并听读音"
                : "复习时可遮住汉字，强迫自己看粤拼拼读"}
            </span>
            <button
              type="button"
              aria-pressed={hideHanzi}
              onClick={() => {
                setHideHanzi((h) => !h);
                setMaskEpoch((n) => n + 1);
              }}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium ${
                hideHanzi
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "bg-[var(--surface)] text-[var(--text)]"
              }`}
            >
              {hideHanzi ? "显示全部汉字" : "遮住汉字自测"}
            </button>
          </div>
        )}
      </div>

      <MaskProvider hideHanzi={hideHanzi} maskEpoch={maskEpoch}>
        <div className="space-y-5">
          {lesson.blocks.map((block, i) => (
            <BlockView key={i} block={block} />
          ))}
        </div>
      </MaskProvider>

      <section className="mt-8">
        <h2 className="mb-2 text-lg font-bold">课末小练习</h2>
        <LessonQuiz key={lesson.id} lesson={lesson} />
      </section>

      <div className="mt-6 flex gap-2">
        {lessonIndex > 0 && (
          <button
            type="button"
            onClick={() => {
              onSelectLesson((LESSONS[lessonIndex - 1] as Lesson).id);
              window.scrollTo({ top: 0 });
            }}
            className="flex-1 rounded-lg bg-[var(--surface2)] py-3 font-medium"
          >
            ← 上一课
          </button>
        )}
        {lessonIndex < LESSONS.length - 1 && (
          <button
            type="button"
            onClick={() => {
              onSelectLesson((LESSONS[lessonIndex + 1] as Lesson).id);
              window.scrollTo({ top: 0 });
            }}
            className="flex-1 rounded-lg bg-[var(--accent)] py-3 font-medium text-[var(--on-accent)]"
          >
            下一课 →
          </button>
        )}
      </div>
    </div>
  );
}

function LessonQuiz({ lesson }: { lesson: Lesson }) {
  const { completeLesson, lessonState } = useProgress();
  const st = lessonState.get(lesson.id);
  return (
    <>
      {st?.completed && (
        <p className="mb-2 text-sm text-[var(--green)]">
          {st.quizTotal > 0
            ? `✓ 已完成，最佳成绩 ${st.quizBest}/${st.quizTotal}。可以再练一轮刷新成绩。`
            : "✓ 已完成。可以再练一轮记录成绩。"}
        </p>
      )}
      <QuizSession
        poolIds={lesson.quizPool}
        count={5}
        modes={lesson.quizModes ?? ["listen-jp", "jp-listen"]}
        finishLabel="完成本课"
        onFinish={(score, total) => completeLesson(lesson.id, score, total)}
      />
    </>
  );
}

function BlockView({ block }: { block: Block }) {
  const { playSequence } = usePlayer();
  const { hideHanzi } = useMask();
  switch (block.type) {
    case "text":
      return (
        <section>
          {block.title && <h3 className="mb-1.5 font-bold">{block.title}</h3>}
          {block.body.map((p, i) => (
            <p key={i} className="mb-2 leading-relaxed text-[var(--text)]">
              {p}
            </p>
          ))}
        </section>
      );
    case "hero":
      return <HeroSyllable itemId={block.itemId} caption={block.caption} />;
    case "cards":
      return (
        <section>
          {(block.title || block.sequenceLabel) && (
            <div className="mb-2 flex items-center justify-between gap-2">
              {block.title && <h3 className="font-bold">{block.title}</h3>}
              {block.sequenceLabel && (
                <button
                  type="button"
                  onClick={() => playSequence(block.itemIds)}
                  className="shrink-0 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent)]"
                >
                  ▶ {block.sequenceLabel}
                </button>
              )}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {block.itemIds.map((id) => (
              <ItemCardById key={id} id={id} />
            ))}
          </div>
          {block.note && (
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{block.note}</p>
          )}
        </section>
      );
    case "contrast":
      return (
        <section>
          {block.title && <h3 className="mb-2 font-bold">{block.title}</h3>}
          <div className="space-y-2.5">
            {block.pairs.map(([a, b]) => {
              const ia = ITEM_BY_ID[a];
              const ib = ITEM_BY_ID[b];
              const pairLabel =
                ia && ib
                  ? hideHanzi
                    ? `${ia.jp} → ${ib.jp}`
                    : `${ia.hanzi} ${ia.jp} → ${ib.hanzi} ${ib.jp}`
                  : `${a} → ${b}`;
              return (
                <div key={`${a}-${b}`} className="space-y-1">
                  <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-2">
                    <ItemCardById id={a} />
                    <span className="self-center text-sm font-bold text-[var(--dim)]">vs</span>
                    <ItemCardById id={b} />
                  </div>
                  <button
                    type="button"
                    aria-label={`连播对比 ${pairLabel}`}
                    onClick={() => playSequence([a, b])}
                    className="w-full rounded-lg bg-[var(--surface2)] py-1.5 text-xs font-medium text-[var(--dim)]"
                  >
                    ▶ 连播对比：{pairLabel}
                  </button>
                </div>
              );
            })}
          </div>
          {block.note && (
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{block.note}</p>
          )}
        </section>
      );
    case "tones":
      return <ToneChart />;
    case "initials":
      return block.collapsible ? (
        <CollapsibleBlock summary={block.collapsible}>
          <InitialsTable />
        </CollapsibleBlock>
      ) : (
        <InitialsTable />
      );
    case "finals":
      return block.collapsible ? (
        <CollapsibleBlock summary={block.collapsible}>
          <FinalsTable nuclei={block.nuclei} />
        </CollapsibleBlock>
      ) : (
        <FinalsTable nuclei={block.nuclei} />
      );
    case "finalCards":
      return (
        <section>
          {block.title && <h3 className="mb-2 font-bold">{block.title}</h3>}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {block.finals.map((f) => (
              <FinalCard key={f} final={f} />
            ))}
          </div>
          {block.note && (
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{block.note}</p>
          )}
        </section>
      );
    case "lazy":
      return block.collapsible ? (
        <CollapsibleBlock summary={block.collapsible}>
          <LazyContrast groupIds={block.groupIds} />
        </CollapsibleBlock>
      ) : (
        <LazyContrast groupIds={block.groupIds} />
      );
    case "words":
      return (
        <section>
          {block.title && <h3 className="mb-2 font-bold">{block.title}</h3>}
          <div className="grid gap-2 sm:grid-cols-2">
            {block.itemIds.map((id) => {
              const item = ITEM_BY_ID[id];
              return item ? <WordCard key={id} item={item} /> : null;
            })}
          </div>
          {block.note && (
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{block.note}</p>
          )}
        </section>
      );
    case "lines":
      return (
        <div className="space-y-2">
          {block.itemIds.map((id) => {
            const item = ITEM_BY_ID[id];
            return item ? <LineCard key={id} item={item} /> : null;
          })}
        </div>
      );
    case "tips":
      return (
        <div className="space-y-2">
          {block.items.map((tip) => (
            <section
              key={tip.title}
              className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3.5"
            >
              <h3 className="font-bold">{tip.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{tip.body}</p>
              {tip.itemIds && tip.itemIds.length > 0 && (
                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {tip.itemIds.map((id) => (
                    <ItemCardById key={id} id={id} />
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      );
  }
}

// ——— 练习 ———

const TONE_FOCUS_POOL = ["si2", "si3", "si5", "si6", "fu2", "fu3", "fu5", "fu6"];
const TONE_ALL_POOL = [
  "si1", "si2", "si3", "si4", "si5", "si6",
  "fu1", "fu2", "fu3", "fu4", "fu5", "fu6",
];
const TONE_ENTERING_POOL = SYLLABLES.filter((i) =>
  /[ptk]$/.test(parseSyllable(i.jp).final),
).map((i) => i.id);
const ALL_POOL = ALL_ITEMS.filter((i) => i.kind !== "line" && !i.lazyOnly).map((i) => i.id);

type PracticeMode = QuizMode | "challenge" | "review-quiz";
type ToneFocus = "focus" | "all" | "entering";

function PracticeView() {
  const [mode, setMode] = useState<PracticeMode | null>(null);
  const [toneFocus, setToneFocus] = useState<ToneFocus>("focus");
  const [reviewOpen, setReviewOpen] = useState(false);
  const { itemState, mark } = useProgress();
  const { play, playingId, preload } = usePlayer();
  const known = [...itemState.values()].filter((s) => s.status === "known").length;

  const reviewItems = useMemo(() => {
    const out: { item: (typeof ALL_ITEMS)[number]; wrong: number }[] = [];
    for (const [id, st] of itemState) {
      const item = ITEM_BY_ID[id];
      if (!item || item.lazyOnly) continue;
      if (isInReview(st)) out.push({ item, wrong: st.wrong });
    }
    return out.sort((a, b) => b.wrong - a.wrong);
  }, [itemState]);

  useEffect(() => {
    if (mode === "final-listen") {
      preload(Object.keys(FINAL_EXAMPLE).map((f) => `final-${f}`));
    }
  }, [mode, preload]);

  const entries: { id: QuizMode | "challenge"; title: string; desc: string }[] = [
    { id: "listen-jp", title: "听音选粤拼", desc: "听题目读音，从四个粤拼里选对的（提交前不放选项读音防泄题，判分后可逐个试听对比）。" },
    { id: "jp-listen", title: "看粤拼选读音", desc: "先自己拼读，再逐个点四条读音试听改选，点『确定』才判对错。" },
    { id: "final-listen", title: "听纯韵母辨音", desc: "直接听香港真人零声母纯韵母，专练 aa/a、oe/eo/yu 和 -m/-n/-ng/-p/-t/-k 韵尾。" },
    { id: "tone", title: "声调听辨专项", desc: "支持专攻 3/6 与 2/5、全六调、入声 1/3/6 三档切换；参考音避开同声韵。" },
    { id: "challenge", title: "拼读挑战", desc: "只给粤拼自己读，自评会/不熟；不熟的进复习队列反复出现。" },
  ];

  const tonePool =
    toneFocus === "focus"
      ? TONE_FOCUS_POOL
      : toneFocus === "entering"
        ? TONE_ENTERING_POOL
        : TONE_ALL_POOL;
  const toneCount = toneFocus === "focus" ? 8 : 10;

  return (
    <div className="py-3">
      {mode === null ? (
        <div className="space-y-3">
          <section className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm">
                已标记已会 <strong>{known}</strong> 个 · 复习队列{" "}
                <strong className={reviewItems.length > 0 ? "text-[var(--red)]" : ""}>
                  {reviewItems.length}
                </strong>{" "}
                个
              </span>
              {reviewItems.length > 0 && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    aria-expanded={reviewOpen}
                    onClick={() => setReviewOpen((o) => !o)}
                    className="rounded-lg bg-[var(--surface2)] px-2.5 py-1 text-xs font-medium"
                  >
                    不熟明细 {reviewOpen ? "▲" : "▼"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("review-quiz")}
                    className="rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-[var(--on-accent)]"
                  >
                    专刷错题
                  </button>
                </div>
              )}
            </div>
            {reviewItems.length === 0 ? (
              <p className="mt-1 text-xs text-[var(--dim)]">
                答错或手动标不熟的会进复习队列，届时可在这里逐个点听或一键专刷。
              </p>
            ) : reviewOpen ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-2.5">
                {reviewItems.map(({ item, wrong }) => (
                  <div
                    key={item.id}
                    className="inline-flex items-center overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface2)]"
                  >
                    <button
                      type="button"
                      aria-label={`听不熟条目 ${item.hanzi} ${item.jp}`}
                      onClick={() => play(item.id)}
                      className="flex items-center gap-1.5 px-2.5 py-1 text-sm"
                    >
                      <span className="font-semibold">{item.hanzi}</span>
                      <Jp jp={item.jp} className="text-xs font-bold" />
                      {wrong > 0 && (
                        <span className="text-xs text-[var(--red)]">错{wrong}</span>
                      )}
                      {playingId === item.id ? <EqBars /> : <span className="text-xs">🔊</span>}
                    </button>
                    <button
                      type="button"
                      title="标记已会，移出复习队列"
                      aria-label={`将 ${item.hanzi} 标为已会`}
                      onClick={() => mark(item.id, "known")}
                      className="border-l border-[var(--border)] px-2 py-1 text-xs font-medium text-[var(--green)]"
                    >
                      ✓
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          <div className="space-y-2">
            {entries.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => setMode(e.id)}
                className="w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 text-left"
              >
                <span className="text-lg font-bold">{e.title}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-[var(--dim)]">{e.desc}</span>
              </button>
            ))}
          </div>
          <div className="pt-2">
            <ResetPracticeRecords />
            <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
              只清答题成绩与复习队列，不清已会标记。之前被误判的记录可以在这里手动清掉。
            </p>
          </div>
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setMode(null)}
            className="mb-3 rounded-lg bg-[var(--surface2)] px-3 py-2 text-sm font-medium"
          >
            ← 练习菜单
          </button>
          <h2 className="mb-2 text-lg font-bold">
            {mode === "review-quiz"
              ? `专刷错题与不熟项（${reviewItems.length} 个）`
              : entries.find((e) => e.id === mode)?.title}
          </h2>
          {mode === "tone" && (
            <div className="mb-3 flex gap-1" role="tablist" aria-label="声调练习范围">
              {(
                [
                  ["focus", "专攻 3/6 与 2/5"],
                  ["all", "全六调"],
                  ["entering", "入声 1/3/6"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={toneFocus === id}
                  onClick={() => setToneFocus(id)}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-medium ${
                    toneFocus === id
                      ? "bg-[var(--accent)] text-[var(--on-accent)]"
                      : "bg-[var(--surface2)] text-[var(--dim)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {mode === "challenge" ? (
            <Challenge />
          ) : mode === "review-quiz" ? (
            reviewItems.length > 0 ? (
              <QuizSession
                key="review-quiz"
                poolIds={reviewItems.map((r) => r.item.id)}
                count={Math.min(10, reviewItems.length)}
                modes={["listen-jp", "jp-listen"]}
              />
            ) : (
              <p className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-[var(--dim)]">
                复习队列已经空了！
              </p>
            )
          ) : mode === "tone" ? (
            <QuizSession
              key={`tone-${toneFocus}`}
              poolIds={tonePool}
              count={toneCount}
              modes={["tone"]}
            />
          ) : mode === "final-listen" ? (
            <QuizSession
              key="final-listen"
              poolIds={FINAL_QUIZ_POOL}
              count={10}
              modes={["final-listen"]}
            />
          ) : (
            <QuizSession
              key={mode}
              poolIds={ALL_POOL}
              count={10}
              modes={[mode]}
            />
          )}
        </>
      )}
    </div>
  );
}

// ——— 速查 ———

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function usePwaInstall() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() => {
    if (typeof window === "undefined") return false;
    const nav = navigator as Navigator & { standalone?: boolean };
    return (
      window.matchMedia?.("(display-mode: standalone)").matches ||
      nav.standalone === true
    );
  });

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!promptEvent) return;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === "accepted") setInstalled(true);
    setPromptEvent(null);
  };

  return { canInstall: Boolean(promptEvent) && !installed, installed, install };
}

function ReferenceView() {
  const [query, setQuery] = useState("");
  const [section, setSection] = useState<"initials" | "finals" | "tones">("initials");
  const { reset } = useProgress();
  const [confirmReset, setConfirmReset] = useState(false);
  const pwa = usePwaInstall();

  const { preload } = usePlayer();
  useEffect(() => {
    // 速查表点读跟手：预缓存声母例字 + 6 调参考 + 韵母单独音 + 例字 + 懶音对照
    preload([
      ...INITIAL_ROWS.map((r) => r.exampleId),
      "si1", "si2", "si3", "si4", "si5", "si6",
      ...Object.entries(FINAL_EXAMPLE).flatMap(([f, id]) => [`final-${f}`, id]),
      ...LAZY_GROUPS.flatMap((g) =>
        g.pairs.flatMap((pair) => [pair.standardId, pair.lazyId]),
      ),
    ]);
  }, [preload]);

  const exactFinal = FINAL_EXAMPLE[query.trim().toLowerCase()]
    ? query.trim().toLowerCase()
    : null;
  const analyzed = useMemo(() => analyzeJyutpingQuery(query), [query]);
  const results = useMemo(() => {
    const q = normalizeZh(query);
    if (!q) return [];
    return ALL_ITEMS.filter(
      (i) =>
        i.jp.toLowerCase().includes(q) ||
        normalizeZh(i.hanzi).includes(q) ||
        normalizeZh(i.gloss).includes(q),
    ).slice(0, 30);
  }, [query]);

  return (
    <div className="py-3">
      <label className="block">
        <span className="sr-only">搜索例字或输入任意粤拼拆读</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜汉字 / 释义，或输任意粤拼拆读，如 gwaan1、cing1 ceon1"
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5"
        />
      </label>

      {query.trim() ? (
        analyzed || exactFinal || results.length ? (
          <div className="mt-3 space-y-3">
            {analyzed && <JyutpingAnalyzer syllables={analyzed} />}
            {(exactFinal || results.length > 0) && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {exactFinal && <FinalCard final={exactFinal} />}
                {results.map((item) =>
                  item.kind === "word" ? (
                    <div key={item.id} className="col-span-2 sm:col-span-1">
                      <WordCard item={item} />
                    </div>
                  ) : (
                    <ItemCard key={item.id} item={item} />
                  ),
                )}
              </div>
            )}
          </div>
        ) : (
          <p className="mt-4 text-sm text-[var(--dim)]">
            课程词库里没找到「{query}」。可以直接输入任意合法粤拼（如 gwaan1、fong3、cing1 ceon1）拆解拼读，或搜声母、韵母、释义关键词。
          </p>
        )
      ) : (
        <>
          <div className="mt-3 flex gap-1" role="tablist" aria-label="速查表">
            {(
              [
                ["initials", "声母表"],
                ["finals", "韵母表"],
                ["tones", "声调表"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={section === id}
                onClick={() => setSection(id)}
                className={`flex-1 rounded-lg py-2 font-medium ${
                  section === id
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "bg-[var(--surface2)] text-[var(--dim)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-4">
            {section === "initials" && (
              <>
                <InitialsTable />
                <h3 className="mb-1 mt-6 text-lg font-bold">香港懶音对照</h3>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dim)]">
                  左边标准音（教学以此为准），右边香港口语懶音（听懂即可），
                  点「对比播放」依次听两遍。
                </p>
                <LazyContrast />
              </>
            )}
            {section === "finals" && <FinalsTable />}
            {section === "tones" && <ToneChart />}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[var(--dim)]">
            声母、韵母、声调表按香港语言学学会粤语拼音方案（Jyutping）核对；常规例字/词/整句为预生成香港粤语音频，56 个韵母单独音、掉/舔/夾/錫及 ng-/鼻音四组懶音对照共 68 条采用
            <a href="https://github.com/jyutnet/jyutnet-cantonese-syllables" target="_blank" rel="noreferrer" className="underline">《粵音資料集叢》</a>
            香港真人原生录音（CC BY 4.0，署名「粵音資料集叢」）；a、et、oet 及坺 pet6、oet6、a6 由同一真人发音人音段拼接，卡片上注明。
          </p>
          <div className="mt-8 border-t border-[var(--border)] pt-4">
            <div className="mb-4 rounded-lg bg-[var(--surface)] p-3 border border-[var(--border)]">
              {pwa.installed ? (
                <p className="text-xs leading-relaxed text-[var(--green)]">
                  ✓ 已安装为主屏应用，全部 254 条粤语音频支持离线点读。
                </p>
              ) : pwa.canInstall ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs leading-relaxed text-[var(--dim)]">
                    安装到手机主屏幕，无地址栏全屏学、断网也能点读 254 条音频。
                  </span>
                  <button
                    type="button"
                    onClick={() => void pwa.install()}
                    className="shrink-0 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--on-accent)]"
                  >
                    📲 安装到主屏幕
                  </button>
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-[var(--dim)]">
                  📲 离线与主屏：手机浏览器菜单选「添加到主屏幕」，即可全屏使用并离线点读全部 254 条粤语音频。
                </p>
              )}
            </div>
            <div className="mb-4">
              <ResetPracticeRecords />
              <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
                只清答题成绩与复习队列，不清已会标记和课程完成状态。
              </p>
            </div>
            {confirmReset ? (
              <div className="flex items-center gap-2">
                <span className="flex-1 text-sm">确定清空全部进度？</span>
                <button
                  type="button"
                  onClick={() => {
                    reset();
                    setConfirmReset(false);
                  }}
                  className="rounded-lg bg-[var(--red)] px-4 py-2 font-medium text-white"
                >
                  清空
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg bg-[var(--surface2)] px-4 py-2 font-medium"
                >
                  取消
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-sm text-[var(--dim)] underline"
              >
                重置学习进度
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
