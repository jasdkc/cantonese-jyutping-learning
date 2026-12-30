import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  FINAL_EXAMPLE,
  FINAL_GROUPS,
  INITIALS,
  INITIAL_ROWS,
  ITEM_BY_ID,
  LAZY_GROUPS,
  TONES,
  parseSyllable,
  type Item,
  type LazyPair,
} from "./course/items";
import { usePlayer } from "./player";
import { ShadowRecorder } from "./recorder";
import { useProgress } from "./state";

/** 课程内「遮住汉字，先拼再看」上下文：开启后卡片默认隐藏汉字与释义，点卡片再揭晓并播读音 */
interface MaskCtx {
  hideHanzi: boolean;
  maskEpoch: number;
}
const MaskContext = createContext<MaskCtx>({ hideHanzi: false, maskEpoch: 0 });

export function MaskProvider({
  hideHanzi,
  maskEpoch,
  children,
}: {
  hideHanzi: boolean;
  maskEpoch: number;
  children: ReactNode;
}) {
  return (
    <MaskContext.Provider value={{ hideHanzi, maskEpoch }}>
      {children}
    </MaskContext.Provider>
  );
}

export function useMask(): MaskCtx {
  return useContext(MaskContext);
}

/** 课内大表折叠容器：保留全部例卡完整性，同时避免手机端连滑十几屏 */
export function CollapsibleBlock({
  summary,
  defaultOpen = false,
  children,
}: {
  summary: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-3 text-left text-sm font-semibold"
      >
        <span>{open ? `收起：${summary}` : `展开：${summary}`}</span>
        <span className="shrink-0 text-xs text-[var(--dim)]">{open ? "▲" : "▼"}</span>
      </button>
      {open && <div className="border-t border-[var(--border)] p-3">{children}</div>}
    </section>
  );
}

/** 粤拼三色渲染：声母蓝 / 韵母绿 / 声调红 */
export function Jp({ jp, className = "" }: { jp: string; className?: string }) {
  return (
    <span className={`jp ${className}`}>
      {jp.split(" ").map((syl, i) => {
        const p = parseSyllable(syl);
        return (
          <span key={i}>
            {i > 0 && " "}
            {p.initial && <span style={{ color: "var(--c-initial)" }}>{p.initial}</span>}
            <span style={{ color: "var(--c-final)" }}>{p.final}</span>
            <span style={{ color: "var(--c-tone)" }}>{p.tone}</span>
          </span>
        );
      })}
    </span>
  );
}

export function EqBars() {
  return (
    <span className="inline-flex h-3.5 items-end gap-[2px]" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="eq-bar w-[3px] rounded-sm bg-[var(--accent)]"
          style={{ height: "100%", animationDelay: `${i * 0.18}s` }}
        />
      ))}
    </span>
  );
}

function KnownButton({ itemId }: { itemId: string }) {
  const { isKnown, mark } = useProgress();
  const known = isKnown(itemId);
  return (
    <button
      type="button"
      aria-label={known ? "取消已会标记" : "标记已会"}
      aria-pressed={known}
      onClick={(e) => {
        e.stopPropagation();
        mark(itemId, known ? "learning" : "known");
      }}
      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
        known
          ? "bg-[var(--green)] text-white"
          : "bg-[var(--surface2)] text-[var(--dim)]"
      }`}
    >
      {known ? "✓ 已会" : "已会"}
    </button>
  );
}

/** 例字卡：整块点击听读音；开启遮汉字模式时先只看粤拼，点击揭晓汉字并放音 */
export function ItemCard({ item, big = false }: { item: Item; big?: boolean }) {
  const { play, playingId } = usePlayer();
  const { hideHanzi, maskEpoch } = useMask();
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    setRevealed(false);
  }, [hideHanzi, maskEpoch]);

  const masked = hideHanzi && !revealed;
  const playing = playingId === item.id;
  const trigger = () => {
    if (masked) setRevealed(true);
    play(item.id);
  };
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={masked ? `揭晓并听 ${item.jp} 的读音` : `听 ${item.hanzi} ${item.jp} 的读音`}
      onClick={trigger}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          trigger();
        }
      }}
      className={`relative cursor-pointer rounded-[var(--radius)] border bg-[var(--surface)] p-3 text-left transition-colors ${
        playing ? "border-[var(--accent)]" : "border-[var(--border)]"
      }`}
    >
      {masked ? (
        <>
          <div className="flex items-start justify-between gap-2">
            <Jp jp={item.jp} className={big ? "text-3xl font-bold" : "text-2xl font-bold"} />
            <KnownButton itemId={item.id} />
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-[var(--accent)]">
            {playing ? <EqBars /> : "👁️"} 先自己拼，点卡揭晓并听音
          </div>
        </>
      ) : (
        <>
          <div className="flex items-start justify-between gap-2">
            <span className={big ? "text-4xl font-semibold" : "text-3xl font-semibold"}>
              {item.hanzi}
            </span>
            <KnownButton itemId={item.id} />
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <Jp jp={item.jp} className={big ? "text-xl font-bold" : "text-lg font-bold"} />
            {playing ? <EqBars /> : <span className="text-sm text-[var(--dim)]">🔊</span>}
          </div>
          <div className="mt-0.5 text-sm text-[var(--dim)]">
            {item.gloss}
            {item.voiceNote && (
              <span className="ml-1.5 rounded bg-[var(--surface2)] px-1.5 py-0.5 text-xs">
                {item.voiceNote}
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function ItemCardById({ id, big }: { id: string; big?: boolean }) {
  const item = ITEM_BY_ID[id];
  if (!item) return null;
  return <ItemCard item={item} big={big} />;
}

/** 第 1 课大拆解卡 */
export function HeroSyllable({ itemId, caption }: { itemId: string; caption: string }) {
  const item = ITEM_BY_ID[itemId];
  const { play, playingId } = usePlayer();
  if (!item) return null;
  const p = parseSyllable(item.jp);
  const parts = [
    { text: p.initial || "—", label: "声母", color: "var(--c-initial)", soft: "var(--blue-soft)" },
    { text: p.final, label: "韵母", color: "var(--c-final)", soft: "var(--green-soft)" },
    { text: String(p.tone), label: "声调", color: "var(--c-tone)", soft: "var(--red-soft)" },
  ];
  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <button
        type="button"
        aria-label={`听 ${item.hanzi} ${item.jp} 的读音`}
        onClick={() => play(item.id)}
        className="flex w-full items-center justify-center gap-4 py-2"
      >
        <span className="text-6xl font-semibold">{item.hanzi}</span>
        <span className="text-left">
          <Jp jp={item.jp} className="text-4xl font-bold" />
          <span className="mt-1 flex items-center gap-2 text-sm text-[var(--dim)]">
            {playingId === item.id ? <EqBars /> : "🔊"} 点这里听读音 · {item.gloss}
          </span>
        </span>
      </button>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {parts.map((part) => (
          <div
            key={part.label}
            className="rounded-lg px-3 py-2 text-center"
            style={{ background: part.soft }}
          >
            <div className="jp text-2xl font-bold" style={{ color: part.color }}>
              {part.text}
            </div>
            <div className="text-xs text-[var(--dim)]">{part.label}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">{caption}</p>
      <ShadowRecorder standardId={item.id} resetKey={`hero-${item.id}`} />
    </div>
  );
}

/** 词卡：逐音节拆解，点音节听单音，点整词听整词；开启遮汉字模式时先只看粤拼拼读 */
export function WordCard({ item }: { item: Item }) {
  const { play, playingId } = usePlayer();
  const { hideHanzi, maskEpoch } = useMask();
  const [revealed, setRevealed] = useState(false);
  const [recOpen, setRecOpen] = useState(false);
  useEffect(() => {
    setRevealed(false);
  }, [hideHanzi, maskEpoch]);

  const masked = hideHanzi && !revealed;
  const syllables = item.jp.split(" ");
  const chars = [...item.hanzi];
  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3">
      <div className="flex items-start justify-between gap-2">
        {masked ? (
          <div className="min-w-0">
            <Jp jp={item.jp} className="text-2xl font-bold leading-snug" />
          </div>
        ) : (
          <button
            type="button"
            aria-label={`听整词 ${item.hanzi} ${item.jp}`}
            onClick={() => play(item.id)}
            className="flex flex-wrap items-baseline gap-2.5 text-left"
          >
            <span className="text-3xl font-semibold">{item.hanzi}</span>
            <Jp jp={item.jp} className="text-lg font-bold" />
            {playingId === item.id ? <EqBars /> : <span className="text-sm">🔊</span>}
          </button>
        )}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-expanded={recOpen}
            aria-label={recOpen ? "收起跟读录音" : "打开跟读录音"}
            onClick={() => setRecOpen((o) => !o)}
            className={`rounded-full px-2 py-1 text-xs font-medium ${
              recOpen
                ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                : "bg-[var(--surface2)] text-[var(--dim)]"
            }`}
          >
            🎙
          </button>
          <KnownButton itemId={item.id} />
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {syllables.map((syl, i) => {
          const hasAudio = Boolean(ITEM_BY_ID[syl]);
          return (
            <button
              key={i}
              type="button"
              disabled={!hasAudio}
              aria-label={
                hasAudio
                  ? masked
                    ? `听音节 ${syl}`
                    : `听音节 ${chars[i] ?? ""} ${syl}`
                  : `音节 ${syl}`
              }
              onClick={() => play(syl)}
              className={`rounded-lg px-2.5 py-1.5 text-sm ${
                playingId === syl
                  ? "bg-[var(--accent-soft)] outline outline-1 outline-[var(--accent)]"
                  : "bg-[var(--surface2)]"
              }`}
            >
              {!masked && <span className="mr-1.5 font-medium">{chars[i] ?? ""}</span>}
              <Jp jp={syl} className="font-bold" />
            </button>
          );
        })}
      </div>
      {masked ? (
        <button
          type="button"
          onClick={() => {
            setRevealed(true);
            play(item.id);
          }}
          className="mt-2.5 w-full rounded-lg bg-[var(--accent-soft)] py-2 text-sm font-medium text-[var(--accent)]"
        >
          我拼完了，揭晓汉字并听整词 🔊
        </button>
      ) : (
        <div className="mt-1.5 text-sm text-[var(--dim)]">{item.gloss}</div>
      )}
      {recOpen && (
        <ShadowRecorder
          standardId={item.id}
          resetKey={`word-${item.id}`}
          showCompare={!masked}
          compact
        />
      )}
    </div>
  );
}

/** 日常整句卡：先只看粤拼自己读，再揭示繁体汉字、普通话释义与朗读，自评 */
export function LineCard({ item }: { item: Item }) {
  const { play, playingId } = usePlayer();
  const { isKnown, mark } = useProgress();
  const [revealed, setRevealed] = useState(false);
  const known = isKnown(item.id);
  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
      {item.scene && <div className="text-xs text-[var(--dim)]">{item.scene}</div>}
      <Jp jp={item.jp} className="mt-1 block text-xl font-bold leading-relaxed" />
      {!revealed ? (
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="mt-3 w-full rounded-lg bg-[var(--accent)] py-2.5 font-medium text-[var(--on-accent)]"
        >
          我读完了，揭示汉字与释义
        </button>
      ) : (
        <>
          <button
            type="button"
            aria-label={`听这句朗读 ${item.hanzi}`}
            onClick={() => play(item.id)}
            className="mt-2 flex w-full items-center gap-2.5 text-left"
          >
            <span className="text-2xl font-semibold leading-snug">{item.hanzi}</span>
            {playingId === item.id ? <EqBars /> : <span>🔊</span>}
          </button>
          <p className="mt-1 text-sm text-[var(--dim)]">{item.gloss}</p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              aria-pressed={known}
              onClick={() => mark(item.id, "known")}
              className={`flex-1 rounded-lg py-2 font-medium ${
                known
                  ? "bg-[var(--green)] text-white"
                  : "bg-[var(--green-soft)] text-[var(--green)]"
              }`}
            >
              ✓ 读对了
            </button>
            <button
              type="button"
              onClick={() => mark(item.id, "learning")}
              className="flex-1 rounded-lg bg-[var(--red-soft)] py-2 font-medium text-[var(--red)]"
            >
              不熟，进复习队列
            </button>
          </div>
        </>
      )}
      <ShadowRecorder
        standardId={item.id}
        resetKey={`line-${item.id}`}
        showCompare={revealed}
      />
    </div>
  );
}

/** 声调曲线 + 一键连听 + 六调卡 */
export function ToneChart() {
  const { play, playSequence, playingId } = usePlayer();
  const W = 320;
  const H = 120;
  const x = (v: number) => 24 + v * (W - 60);
  const y = (v: number) => H - 14 - ((v - 1) / 4) * (H - 28);
  const colors = ["#c93a3a", "#e07b2a", "#b97a0e", "#2f6fed", "#7a4fd0", "#0c7a55"];
  // 1/2 同终点 y=5，3/5 同终点 y=3，错开标签位置避免重叠
  const labelOffset: Record<number, [number, number]> = {
    1: [6, 1],
    2: [18, 7],
    3: [6, 1],
    4: [6, 4],
    5: [18, 7],
    6: [6, 4],
  };
  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="六个声调的音高曲线图">
        {[1, 2, 3, 4, 5].map((v) => (
          <g key={v}>
            <line x1={24} x2={x(1)} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeDasharray="3 4" />
            <text x={12} y={y(v) + 4} fontSize="10" fill="var(--dim)">{v}</text>
          </g>
        ))}
        {TONES.map((t, i) => {
          const pts = t.points.map(([px, py]) => `${x(px)},${y(py)}`).join(" ");
          const [lx = 0, ly = 0] = t.points[t.points.length - 1] ?? [];
          const [dx, dy] = labelOffset[t.tone] ?? [6, 4];
          return (
            <g key={t.tone}>
              <polyline points={pts} fill="none" stroke={colors[i]} strokeWidth="2.5" strokeLinecap="round" />
              <text x={x(lx) + dx} y={y(ly) + dy} fontSize="12" fontWeight="700" fill={colors[i]}>
                {t.tone}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => playSequence(["si1", "si2", "si3", "si4", "si5", "si6"])}
          className="rounded-lg bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent)]"
        >
          ▶ 1→6 顺听
        </button>
        <button
          type="button"
          onClick={() => playSequence(["si3", "si6"])}
          className="rounded-lg bg-[var(--surface2)] px-3 py-1.5 text-xs font-medium"
        >
          ▶ 对比 3 vs 6（中平/低平）
        </button>
        <button
          type="button"
          onClick={() => playSequence(["si2", "si5"])}
          className="rounded-lg bg-[var(--surface2)] px-3 py-1.5 text-xs font-medium"
        >
          ▶ 对比 2 vs 5（高升/低升）
        </button>
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {TONES.map((t, i) => {
          const item = ITEM_BY_ID[t.exampleId];
          if (!item) return null;
          return (
            <button
              key={t.tone}
              type="button"
              aria-label={`听 ${t.tone} 调 ${item.hanzi} ${item.jp}`}
              onClick={() => play(item.id)}
              className={`rounded-lg border p-2.5 text-left ${
                playingId === item.id ? "border-[var(--accent)]" : "border-[var(--border)]"
              }`}
            >
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-bold" style={{ color: colors[i] }}>{t.tone}</span>
                <span className="text-xl font-semibold">{item.hanzi}</span>
                <Jp jp={item.jp} className="font-bold" />
                {playingId === item.id && <EqBars />}
              </div>
              <div className="mt-0.5 text-xs text-[var(--dim)]">
                {t.name} · {t.contour} · {item.gloss}
              </div>
              <div className="mt-1 text-xs leading-relaxed text-[var(--dim)]">{t.tip}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** 声母全表（分组） */
export function InitialsTable() {
  const { play, playingId } = usePlayer();
  const groups = [...new Set(INITIAL_ROWS.map((r) => r.group))];
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <div key={g}>
          <h4 className="mb-1.5 text-sm font-semibold text-[var(--dim)]">{g}</h4>
          <div className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)]">
            {INITIAL_ROWS.filter((r) => r.group === g).map((r, i) => {
              const item = ITEM_BY_ID[r.exampleId];
              return (
                <button
                  key={r.label}
                  type="button"
                  aria-label={`听声母 ${r.label} 例字 ${item?.hanzi ?? ""}`}
                  onClick={() => item && play(item.id)}
                  className={`flex w-full items-center gap-3 bg-[var(--surface)] px-3 py-2.5 text-left ${
                    i > 0 ? "border-t border-[var(--border)]" : ""
                  }`}
                >
                  <span className="jp w-14 shrink-0 text-xl font-bold" style={{ color: "var(--c-initial)" }}>
                    {r.label}
                  </span>
                  {item && (
                    <span className="shrink-0">
                      <span className="text-xl font-semibold">{item.hanzi}</span>{" "}
                      <Jp jp={item.jp} className="font-bold" />
                      <span className="block max-w-[7rem] text-xs leading-snug text-[var(--dim)]">
                        {item.gloss}
                      </span>
                    </span>
                  )}
                  <span className="min-w-0 flex-1 text-sm leading-snug text-[var(--dim)]">{r.tip}</span>
                  {item && playingId === item.id ? <EqBars /> : <span className="shrink-0 text-sm">🔊</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * 韵母卡：两个大点击区——上区只播韵母本身（56 个为《粵音資料集叢》
 * 香港真人原生零声母录音，a/et/oet 为同源真人音段拼接，带例字声调），
 * 下区播例字整字。不用自己从整字里拆分推断韵母读音。
 */
export function FinalCard({ final }: { final: string }) {
  const { play, playingId } = usePlayer();
  const { hideHanzi, maskEpoch } = useMask();
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    setRevealed(false);
  }, [hideHanzi, maskEpoch]);

  const masked = hideHanzi && !revealed;
  const exampleId = FINAL_EXAMPLE[final];
  const item = exampleId ? ITEM_BY_ID[exampleId] : undefined;
  const finalAudioId = `final-${final}`;
  const tone = item ? parseSyllable(item.jp).tone : null;
  return (
    <div className="overflow-hidden rounded-lg border border-[var(--border)]">
      <button
        type="button"
        aria-label={`听韵母 ${final} 单独音`}
        onClick={() => play(finalAudioId)}
        className={`flex w-full flex-col items-center px-2 py-2.5 ${
          playingId === finalAudioId
            ? "bg-[var(--accent-soft)]"
            : "bg-[var(--green-soft)]"
        }`}
      >
        <span className="jp text-2xl font-bold leading-none" style={{ color: "var(--c-final)" }}>
          {final}
        </span>
        <span className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[var(--dim)]">
          {playingId === finalAudioId ? <EqBars /> : "🔊"} 韵母单独音
          {tone ? `（${tone} 调）` : ""}
        </span>
      </button>
      {item && (
        <button
          type="button"
          aria-label={
            masked
              ? `揭晓并听 ${item.jp} 整字读音`
              : `听例字 ${item.hanzi} ${item.jp} 整字读音`
          }
          onClick={() => {
            if (masked) setRevealed(true);
            play(item.id);
          }}
          className={`flex w-full flex-col items-center border-t border-[var(--border)] px-2 py-2 ${
            playingId === item.id ? "bg-[var(--accent-soft)]" : "bg-[var(--surface)]"
          }`}
        >
          {masked ? (
            <>
              <span className="flex items-baseline gap-1.5 text-lg leading-snug">
                <Jp jp={item.jp} className="text-base font-bold" />
                {playingId === item.id ? <EqBars /> : <span className="text-xs">🔊</span>}
              </span>
              <span className="text-xs leading-snug text-[var(--accent)]">
                点听整字并揭晓
              </span>
            </>
          ) : (
            <>
              <span className="flex items-baseline gap-1.5 text-lg leading-snug">
                <span className="font-semibold">{item.hanzi}</span>
                <Jp jp={item.jp} className="text-base font-bold" />
                {playingId === item.id ? <EqBars /> : <span className="text-xs">🔊</span>}
              </span>
              <span className="text-xs leading-snug text-[var(--dim)]">
                例字整字 · {item.gloss}
                {item.voiceNote && `（${item.voiceNote}）`}
              </span>
            </>
          )}
        </button>
      )}
    </div>
  );
}

/** 韵母全表（按韵腹分组），每格上区听韵母单独音、下区听例字整字 */
export function FinalsTable({ nuclei }: { nuclei?: string[] }) {
  const groups = nuclei
    ? FINAL_GROUPS.filter((g) => nuclei.includes(g.nucleus))
    : FINAL_GROUPS;
  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-[var(--surface2)] px-3 py-2 text-xs leading-relaxed text-[var(--dim)]">
        声线提示：每张卡上区是《粵音資料集叢》香港真人男声纯韵母，下区是女声例字整字（掉/舔/夾/坺/oet6/a6 同用真人男声），两者声线不同属正常。
      </p>
      {groups.map((g) => (
        <div key={g.nucleus} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3">
          <h4 className="font-semibold">{g.label}（{g.finals.length} 个）</h4>
          <p className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">{g.tip}</p>
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {g.finals.map((f) => (
              <FinalCard key={f.final} final={f.final} />
            ))}
          </div>
        </div>
      ))}
      <p className="text-xs leading-relaxed text-[var(--dim)]">
        每张卡上半区是韵母单独音（其中 56 个为《粵音資料集叢》香港真人原生零声母录音，
        非整字硬切，带例字声调标注在卡上；a、et、oet 由同一真人发音人音段拼接），
        下半区是例字整字读音。官方口径共 58 个韵母（1993 年 56 个，2018 年新增 a
        与 oet）；其中 en 只有韵母格、没有例字音节，m、ng 为鼻音自成音节、官方单列。
        本表列有例字的 57 个韵母加 m、ng 共 59 格；en、um、up 没有对应音节，不列卡。
        掉 deu6、舔 lem2、夾 gep6、錫 sik3 采用《粵音資料集叢》（CC BY 4.0）真人录音；
        坺 pet6、oet6、a6 由同一真人发音人音段拼接，卡片上注明。
      </p>
    </div>
  );
}

/** 一组懶音对照：左标准音、右懶音，另有对比播放依次播两遍 */
function LazyPairCard({ pair }: { pair: LazyPair }) {
  const { play, playSequence, playingId } = usePlayer();
  const std = ITEM_BY_ID[pair.standardId];
  const lazy = ITEM_BY_ID[pair.lazyId];
  if (!std || !lazy) return null;
  const side = (
    item: Item,
    text: string,
    label: string,
    sub: string,
    soft: string,
  ) => (
    <button
      type="button"
      aria-label={`听${label} ${text} ${item.jp}`}
      onClick={() => play(item.id)}
      className="flex flex-col items-center px-2 py-3"
      style={{ background: playingId === item.id ? "var(--accent-soft)" : soft }}
    >
      <span className="text-xs font-semibold text-[var(--dim)]">{label}</span>
      <span className="mt-1 text-2xl font-semibold leading-none">{text}</span>
      <span className="mt-1.5 flex items-center gap-1.5">
        <Jp jp={item.jp} className="text-lg font-bold" />
        {playingId === item.id ? <EqBars /> : <span className="text-xs">🔊</span>}
      </span>
      <span className="mt-0.5 text-xs text-[var(--dim)]">{sub}</span>
    </button>
  );
  return (
    <div className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]">
      <div className="grid grid-cols-2 divide-x divide-[var(--border)]">
        {side(std, pair.standardText ?? std.hanzi, "标准音", "教学以此为准", "var(--green-soft)")}
        {side(lazy, pair.lazyText, "香港懶音", "听懂即可", "var(--surface2)")}
      </div>
      <button
        type="button"
        aria-label={`对比播放 ${pair.note}：先标准音后懶音`}
        onClick={() => playSequence([std.id, lazy.id])}
        className="w-full border-t border-[var(--border)] bg-[var(--surface)] py-2.5 text-sm font-medium"
      >
        ▶ 对比播放：标准音 → 懶音（{pair.note}）
      </button>
    </div>
  );
}

/** 懶音对照全组（可按 groupIds 只显示其中几组） */
export function LazyContrast({ groupIds }: { groupIds?: string[] }) {
  const groups = groupIds
    ? LAZY_GROUPS.filter((g) => groupIds.includes(g.id))
    : LAZY_GROUPS;
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <section key={g.id}>
          <h4 className="font-semibold">{g.title}</h4>
          <p className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">{g.desc}</p>
          <div className="mt-2 space-y-2">
            {g.pairs.map((pair) => (
              <LazyPairCard key={pair.note} pair={pair} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

// —— 任意粤拼拼读拆解器（速查增强：词库外任意合法粤拼也能按声母/韵母/声调拆解点听）——

export interface AnalyzedSyllable {
  raw: string;
  initial: string; // "" 表示零声母
  final: string;
  tone: number | null;
}

const INITIAL_ROW_BY_CODE = Object.fromEntries(
  INITIAL_ROWS.map((r) => [r.initial, r]),
);

/** 解析单个粤拼 token（可带或不带 1–6 声调），仅当声母+韵母合法且有对应音频时返回结果 */
export function parseAnyJyutpingToken(rawToken: string): AnalyzedSyllable | null {
  const token = rawToken.trim().toLowerCase();
  if (!/^[a-z]+[1-6]?$/.test(token)) return null;
  const last = token.slice(-1);
  const tone = last >= "1" && last <= "6" ? Number(last) : null;
  const body = tone !== null ? token.slice(0, -1) : token;
  if (!body) return null;

  // 鼻音自成音节：m / ng
  if (body === "m" || body === "ng") {
    return { raw: token, initial: "", final: body, tone };
  }
  // 优先匹配合法声母 + 合法韵母（INITIALS 已按最长优先排列）
  for (const ini of INITIALS) {
    if (body.startsWith(ini) && body.length > ini.length) {
      const fin = body.slice(ini.length);
      if (FINAL_EXAMPLE[fin]) {
        return { raw: token, initial: ini, final: fin, tone };
      }
    }
  }
  // 零声母 + 合法韵母
  if (FINAL_EXAMPLE[body]) {
    return { raw: token, initial: "", final: body, tone };
  }
  return null;
}

/** 解析速查框输入：若整体为 1~20 个合法粤拼音节，返回拆解结果（单个无调纯韵母交由 FinalCard 展示不重复） */
export function analyzeJyutpingQuery(query: string): AnalyzedSyllable[] | null {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/[\s,，、]+/)
    .filter(Boolean);
  if (tokens.length === 0 || tokens.length > 20) return null;
  const parsed: AnalyzedSyllable[] = [];
  for (const t of tokens) {
    const p = parseAnyJyutpingToken(t);
    if (!p) return null;
    parsed.push(p);
  }
  // 单个不带声母、不带声调的纯韵母（如 "oeng"）下面已有 FinalCard，避免重复
  if (parsed.length === 1 && parsed[0] && parsed[0].initial === "" && parsed[0].tone === null) {
    return null;
  }
  return parsed;
}

/** 任意粤拼拼读拆解卡：复用全站 19 声母例字 + 59 真人纯韵母 + 6 声调例字 */
export function JyutpingAnalyzer({ syllables }: { syllables: AnalyzedSyllable[] }) {
  const { play, playSequence, playingId } = usePlayer();
  const [activeIdx, setActiveIdx] = useState(0);
  const key = syllables.map((s) => s.raw).join(" ");
  useEffect(() => {
    setActiveIdx(0);
  }, [key]);

  const cur = syllables[Math.min(activeIdx, syllables.length - 1)] as AnalyzedSyllable;
  const exactItem = cur.tone !== null ? ITEM_BY_ID[cur.raw] : undefined;
  const initRow = INITIAL_ROW_BY_CODE[cur.initial];
  const initExample = initRow ? ITEM_BY_ID[initRow.exampleId] : undefined;
  const finalAudioId = `final-${cur.final}`;
  const finalExId = FINAL_EXAMPLE[cur.final];
  const finalExample = finalExId ? ITEM_BY_ID[finalExId] : undefined;
  const finalTone = finalExample ? parseSyllable(finalExample.jp).tone : null;
  const toneRow = cur.tone !== null ? TONES.find((t) => t.tone === cur.tone) : undefined;
  const toneExample = toneRow ? ITEM_BY_ID[toneRow.exampleId] : undefined;

  const seqIds = [
    ...(initExample ? [initExample.id] : []),
    finalAudioId,
    ...(toneExample ? [toneExample.id] : []),
  ];

  return (
    <section className="rounded-[var(--radius)] border border-[var(--accent)]/40 bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">粤拼拼读拆解</h3>
        <span className="text-xs text-[var(--dim)]">点各部分拼读参考音</span>
      </div>

      {syllables.length > 1 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5" role="tablist" aria-label="拆解音节切换">
          {syllables.map((s, i) => (
            <button
              key={`${s.raw}-${i}`}
              type="button"
              role="tab"
              aria-selected={i === activeIdx}
              onClick={() => setActiveIdx(i)}
              className={`rounded-lg px-2.5 py-1.5 text-base font-bold ${
                i === activeIdx
                  ? "bg-[var(--accent-soft)] outline outline-2 outline-[var(--accent)]"
                  : "bg-[var(--surface2)]"
              }`}
            >
              <span className="jp">
                {s.initial && <span style={{ color: "var(--c-initial)" }}>{s.initial}</span>}
                <span style={{ color: "var(--c-final)" }}>{s.final}</span>
                {s.tone !== null && <span style={{ color: "var(--c-tone)" }}>{s.tone}</span>}
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="jp text-3xl font-bold">
          {cur.initial && <span style={{ color: "var(--c-initial)" }}>{cur.initial}</span>}
          <span style={{ color: "var(--c-final)" }}>{cur.final}</span>
          {cur.tone !== null && <span style={{ color: "var(--c-tone)" }}>{cur.tone}</span>}
        </div>
        {exactItem ? (
          <button
            type="button"
            onClick={() => play(exactItem.id)}
            className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-medium text-[var(--on-accent)]"
          >
            {playingId === exactItem.id ? <EqBars /> : "🔊"} 整音节：{exactItem.hanzi}（{exactItem.gloss}）
          </button>
        ) : (
          <button
            type="button"
            onClick={() => playSequence(seqIds)}
            className="rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-sm font-medium text-[var(--accent)]"
          >
            ▶ 依次听：声母 → 韵母{toneExample ? " → 声调" : ""}
          </button>
        )}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => initExample && play(initExample.id)}
          className={`rounded-lg px-2 py-2.5 text-center ${
            initExample && playingId === initExample.id
              ? "outline outline-2 outline-[var(--accent)]"
              : ""
          }`}
          style={{ background: "var(--blue-soft)" }}
        >
          <div className="jp text-xl font-bold" style={{ color: "var(--c-initial)" }}>
            {cur.initial || "零"}
          </div>
          <div className="mt-0.5 text-xs text-[var(--dim)]">
            {cur.initial ? "声母" : "零声母"}
          </div>
          {initExample && (
            <div className="mt-1 flex items-center justify-center gap-1 text-xs font-medium">
              {playingId === initExample.id ? <EqBars /> : "🔊"} 例 {initExample.hanzi}
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={() => play(finalAudioId)}
          className={`rounded-lg px-2 py-2.5 text-center ${
            playingId === finalAudioId
              ? "outline outline-2 outline-[var(--accent)]"
              : ""
          }`}
          style={{ background: "var(--green-soft)" }}
        >
          <div className="jp text-xl font-bold" style={{ color: "var(--c-final)" }}>
            {cur.final}
          </div>
          <div className="mt-0.5 text-xs text-[var(--dim)]">
            韵母{finalTone ? `（${finalTone} 调）` : ""}
          </div>
          <div className="mt-1 flex items-center justify-center gap-1 text-xs font-medium">
            {playingId === finalAudioId ? <EqBars /> : "🔊"} 纯韵母
          </div>
        </button>

        {toneRow && toneExample ? (
          <button
            type="button"
            onClick={() => play(toneExample.id)}
            className={`rounded-lg px-2 py-2.5 text-center ${
              playingId === toneExample.id
                ? "outline outline-2 outline-[var(--accent)]"
                : ""
            }`}
            style={{ background: "var(--red-soft)" }}
          >
            <div className="jp text-xl font-bold" style={{ color: "var(--c-tone)" }}>
              {toneRow.tone}
            </div>
            <div className="mt-0.5 text-xs text-[var(--dim)]">{toneRow.contour}</div>
            <div className="mt-1 flex items-center justify-center gap-1 text-xs font-medium">
              {playingId === toneExample.id ? <EqBars /> : "🔊"} 调 {toneExample.hanzi}
            </div>
          </button>
        ) : (
          <div
            className="flex flex-col items-center justify-center rounded-lg px-2 py-2.5 text-center"
            style={{ background: "var(--red-soft)" }}
          >
            <div className="jp text-xl font-bold text-[var(--dim)]">—</div>
            <div className="mt-0.5 text-xs text-[var(--dim)]">未标声调</div>
            <div className="mt-1 text-xs text-[var(--dim)]">加 1–6 可听</div>
          </div>
        )}
      </div>

      {initRow && (
        <p className="mt-2.5 text-xs leading-relaxed text-[var(--dim)]">
          <strong>声母提示：</strong>
          {initRow.tip}
          {!exactItem && " · 词库暂无此整字录音，点上面三格可听对应部件自己拼读。"}
        </p>
      )}
      <ShadowRecorder
        standardId={exactItem?.id ?? null}
        resetKey={`ana-${cur.raw}`}
        compact
      />
    </section>
  );
}
