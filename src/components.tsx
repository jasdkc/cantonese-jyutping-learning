import { useState } from "react";
import {
  FINAL_EXAMPLE,
  FINAL_GROUPS,
  INITIAL_ROWS,
  ITEM_BY_ID,
  LAZY_GROUPS,
  TONES,
  parseSyllable,
  type Item,
  type LazyPair,
} from "./course/items";
import { usePlayer } from "./player";
import { useProgress } from "./state";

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

/** 例字卡：整块点击听读音 */
export function ItemCard({ item, big = false }: { item: Item; big?: boolean }) {
  const { play, playingId } = usePlayer();
  const playing = playingId === item.id;
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`听 ${item.hanzi} ${item.jp} 的读音`}
      onClick={() => play(item.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          play(item.id);
        }
      }}
      className={`relative cursor-pointer rounded-[var(--radius)] border bg-[var(--surface)] p-3 text-left transition-colors ${
        playing ? "border-[var(--accent)]" : "border-[var(--border)]"
      }`}
    >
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
    </div>
  );
}

/** 词卡：逐音节拆解，点音节听单音，点整词听整词 */
export function WordCard({ item }: { item: Item }) {
  const { play, playingId } = usePlayer();
  const syllables = item.jp.split(" ");
  const chars = [...item.hanzi];
  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          aria-label={`听整词 ${item.hanzi} ${item.jp}`}
          onClick={() => play(item.id)}
          className="flex items-baseline gap-2.5 text-left"
        >
          <span className="text-3xl font-semibold">{item.hanzi}</span>
          <Jp jp={item.jp} className="text-lg font-bold" />
          {playingId === item.id ? <EqBars /> : <span className="text-sm">🔊</span>}
        </button>
        <KnownButton itemId={item.id} />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {syllables.map((syl, i) => {
          const hasAudio = Boolean(ITEM_BY_ID[syl]);
          return (
            <button
              key={i}
              type="button"
              disabled={!hasAudio}
              aria-label={hasAudio ? `听音节 ${chars[i] ?? ""} ${syl}` : `音节 ${syl}`}
              onClick={() => play(syl)}
              className={`rounded-lg px-2.5 py-1.5 text-sm ${
                playingId === syl
                  ? "bg-[var(--accent-soft)] outline outline-1 outline-[var(--accent)]"
                  : "bg-[var(--surface2)]"
              }`}
            >
              <span className="mr-1.5 font-medium">{chars[i] ?? ""}</span>
              <Jp jp={syl} className="font-bold" />
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 text-sm text-[var(--dim)]">{item.gloss}</div>
    </div>
  );
}

/** 歌词句：先只看粤拼自己读，再揭示汉字 + 音频，自评 */
export function LineCard({ item }: { item: Item }) {
  const { play, playingId } = usePlayer();
  const { isKnown, mark } = useProgress();
  const [revealed, setRevealed] = useState(false);
  const known = isKnown(item.id);
  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="text-xs text-[var(--dim)]">{item.song}</div>
      <Jp jp={item.jp} className="mt-1 block text-xl font-bold leading-relaxed" />
      {!revealed ? (
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="mt-3 w-full rounded-lg bg-[var(--accent)] py-2.5 font-medium text-[var(--on-accent)]"
        >
          我读完了，揭示汉字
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
    </div>
  );
}

/** 声调曲线 + 六调卡 */
export function ToneChart() {
  const { play, playingId } = usePlayer();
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
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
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
          aria-label={`听例字 ${item.hanzi} ${item.jp} 整字读音`}
          onClick={() => play(item.id)}
          className={`flex w-full flex-col items-center border-t border-[var(--border)] px-2 py-2 ${
            playingId === item.id ? "bg-[var(--accent-soft)]" : "bg-[var(--surface)]"
          }`}
        >
          <span className="flex items-baseline gap-1.5 text-lg leading-snug">
            <span className="font-semibold">{item.hanzi}</span>
            <Jp jp={item.jp} className="text-base font-bold" />
            {playingId === item.id ? <EqBars /> : <span className="text-xs">🔊</span>}
          </span>
          <span className="text-xs leading-snug text-[var(--dim)]">
            例字整字 · {item.gloss}
            {item.voiceNote && `（${item.voiceNote}）`}
          </span>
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
