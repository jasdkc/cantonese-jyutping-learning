import { useState } from "react";
import {
  FINAL_GROUPS,
  INITIAL_ROWS,
  ITEM_BY_ID,
  TONES,
  parseSyllable,
  type Item,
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
        if (e.key === "Enter" || e.key === " ") play(item.id);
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
        {item.altVoice && (
          <span className="ml-1.5 rounded bg-[var(--surface2)] px-1.5 py-0.5 text-xs">
            合成音源不同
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
  const x = (v: number) => 24 + v * (W - 48);
  const y = (v: number) => H - 14 - ((v - 1) / 4) * (H - 28);
  const colors = ["#c93a3a", "#e07b2a", "#b97a0e", "#2f6fed", "#7a4fd0", "#0c7a55"];
  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="六个声调的音高曲线图">
        {[1, 2, 3, 4, 5].map((v) => (
          <g key={v}>
            <line x1={24} x2={W - 24} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeDasharray="3 4" />
            <text x={12} y={y(v) + 4} fontSize="10" fill="var(--dim)">{v}</text>
          </g>
        ))}
        {TONES.map((t, i) => {
          const pts = t.points.map(([px, py]) => `${x(px)},${y(py)}`).join(" ");
          const [lx = 0, ly = 0] = t.points[t.points.length - 1] ?? [];
          return (
            <g key={t.tone}>
              <polyline points={pts} fill="none" stroke={colors[i]} strokeWidth="2.5" strokeLinecap="round" />
              <text x={x(lx) + 6} y={y(ly) + 4} fontSize="12" fontWeight="700" fill={colors[i]}>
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

/** 韵母全表（按韵腹分组） */
export function FinalsTable({ nuclei }: { nuclei?: string[] }) {
  const { play, playingId } = usePlayer();
  const groups = nuclei
    ? FINAL_GROUPS.filter((g) => nuclei.includes(g.nucleus))
    : FINAL_GROUPS;
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <div key={g.nucleus} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3">
          <h4 className="font-semibold">{g.label}（{g.finals.length} 个）</h4>
          <p className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">{g.tip}</p>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {g.finals.map((f) => {
              const item = f.exampleId ? ITEM_BY_ID[f.exampleId] : undefined;
              return (
                <button
                  key={f.final}
                  type="button"
                  disabled={!item}
                  aria-label={item ? `听韵母 ${f.final} 例字 ${item.hanzi} ${item.jp}` : `韵母 ${f.final}`}
                  onClick={() => item && play(item.id)}
                  className={`rounded-lg px-2 py-2 text-center ${
                    item && playingId === item.id
                      ? "bg-[var(--accent-soft)] outline outline-1 outline-[var(--accent)]"
                      : "bg-[var(--surface2)]"
                  }`}
                >
                  <span className="jp block text-base font-bold" style={{ color: "var(--c-final)" }}>
                    {f.final}
                  </span>
                  {item && (
                    <>
                      <span className="block text-base">
                        {item.hanzi} <Jp jp={item.jp} className="text-sm font-bold" />
                      </span>
                      <span className="block text-xs leading-snug text-[var(--dim)]">
                        {item.gloss}
                        {item.altVoice && "（合成音源不同）"}
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p className="text-xs leading-relaxed text-[var(--dim)]">
        官方口径共 58 个韵母（1993 年 56 个，2018 年新增 a 与 oet）；其中 en
        只有韵母格、没有例字音节，m、ng 为鼻音自成音节、官方单列。本表列有例字的
        57 个韵母加 m、ng 共 59 格，逐格可点听；en、um、up 没有对应音节，不列卡。
        标「合成音源不同」的六格（eu、em、ep、et、oet、a）音频由合成器按粤拼生成。
      </p>
    </div>
  );
}
