import { useMemo, useRef, useState } from "react";
import {
  FINAL_EXAMPLE,
  FINAL_GROUPS,
  ITEM_BY_ID,
  LINES,
  SYLLABLES,
  TONES,
  WORDS,
  parseSyllable,
  type Item,
} from "./course/items";
import { EqBars, Jp } from "./components";
import { usePlayer } from "./player";
import { ShadowRecorder } from "./recorder";
import { isInReview, useProgress } from "./state";

export type QuizMode = "listen-jp" | "jp-listen" | "tone" | "final-listen";

/** 纯韵母辨音题池：59 个韵母各自对应的例字条目 id */
export const FINAL_QUIZ_POOL: string[] = Object.values(FINAL_EXAMPLE);

const FINAL_GROUP_BY_FINAL = Object.fromEntries(
  FINAL_GROUPS.flatMap((g) => g.finals.map((f) => [f.final, g])),
);

const ASPIRATION: Record<string, string> = {
  b: "p", p: "b", d: "t", t: "d", g: "k", k: "g", z: "c", c: "z", gw: "kw", kw: "gw",
};
const CODAS = ["m", "n", "ng", "p", "t", "k"];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

/** 两个音节的差异类型（干扰项教学意义 + 答错解释共用） */
export function diffKind(a: string, b: string): string {
  const pa = parseSyllable(a);
  const pb = parseSyllable(b);
  if (pa.initial === pb.initial && pa.final === pb.final) return "tone";
  if (
    pa.initial === pb.initial &&
    ((pa.final.startsWith("aa") && pb.final === pa.final.slice(1)) ||
      (pb.final.startsWith("aa") && pa.final === pb.final.slice(1)))
  )
    return "aa-a";
  if (pa.initial === pb.initial) {
    const strip = (f: string) => {
      for (const c of ["ng", "m", "n", "p", "t", "k"]) {
        if (f.endsWith(c) && f.length > c.length) return [f.slice(0, -c.length), c];
      }
      return [f, ""];
    };
    const [fa = "", ca = ""] = strip(pa.final);
    const [fb = "", cb = ""] = strip(pb.final);
    if (fa === fb && ca !== cb && CODAS.includes(ca) && CODAS.includes(cb)) return "coda";
  }
  if (pa.final === pb.final && ASPIRATION[pa.initial] === pb.initial) return "aspiration";
  if (pa.final === pb.final) return "initial";
  if (pa.initial === pb.initial) return "final";
  return "other";
}

export function explainDiff(correct: Item, chosen: Item): string {
  if (correct.kind !== "syllable" || chosen.kind !== "syllable") {
    return `正确答案是 ${correct.hanzi} ${correct.jp}（${correct.gloss}）。`;
  }
  const kind = diffKind(correct.jp, chosen.jp);
  const pc = parseSyllable(correct.jp);
  const ph = parseSyllable(chosen.jp);
  switch (kind) {
    case "tone": {
      const tc = TONES.find((t) => t.tone === pc.tone);
      const th = TONES.find((t) => t.tone === ph.tone);
      return `声母韵母都对，声调错了：${correct.jp} 是 ${pc.tone} 调（${tc?.contour}），你选的 ${chosen.jp} 是 ${ph.tone} 调（${th?.contour}）。`;
    }
    case "aa-a":
      return `aa/a 长短之别：${correct.jp} 的韵母是 ${pc.final}，你选的 ${chosen.jp} 是 ${ph.final}。aa 嘴张大拖长，a 短促收住，是两个不同的韵母。`;
    case "coda":
      return `韵尾之别：${correct.jp} 收 -${pc.final.replace(/^[aeiouy]+/, "") || pc.final}，你选的 ${chosen.jp} 韵尾不同。-m 双唇闭合、-n 舌尖抵齿龈、-ng 舌根抬起；-p/-t/-k 是对应的入声短促收尾。`;
    case "aspiration":
      return `送气之别：${correct.jp} 的声母 ${pc.initial || "零声母"} 与你选的 ${ph.initial} 只差送气。用纸巾放在嘴前验：送气的那个会吹动纸巾。`;
    case "initial":
      return `声母不同：${correct.jp} 是 ${pc.initial || "零声母"} 开头，你选的 ${chosen.jp} 是 ${ph.initial || "零声母"} 开头。`;
    case "final":
      return `韵母不同：${correct.jp} 的韵母是 ${pc.final}，你选的 ${chosen.jp} 是 ${ph.final}。`;
    default:
      return `正确答案是 ${correct.hanzi} ${correct.jp}（${correct.gloss}），你选的是 ${chosen.hanzi} ${chosen.jp}。`;
  }
}

/** 找教学性干扰项：严格同类型（单字对单字、词对词、句对句），优先只差一个特征或音节数接近 */
function distractors(target: Item, pool: Item[], n: number): Item[] {
  const rank: Record<string, number> = {
    tone: 0, "aa-a": 1, coda: 2, aspiration: 3, initial: 4, final: 5, other: 6,
  };
  const targetSyls = target.jp.split(" ").length;
  const candidates = pool.filter(
    (i) => i.id !== target.id && i.kind === target.kind && !i.lazyOnly,
  );
  const scored = candidates.map((i) => ({
    item: i,
    score:
      target.kind === "syllable"
        ? (rank[diffKind(target.jp, i.jp)] ?? 6)
        : Math.abs(i.jp.split(" ").length - targetSyls),
  }));
  const byScore = new Map<number, Item[]>();
  for (const s of scored) {
    const list = byScore.get(s.score) ?? [];
    list.push(s.item);
    byScore.set(s.score, list);
  }
  const out: Item[] = [];
  for (const score of [...byScore.keys()].sort((a, b) => a - b)) {
    if (out.length >= n) break;
    out.push(...shuffle(byScore.get(score) ?? []));
  }
  return out.slice(0, n);
}

/** 两个纯韵母之间的差异类型（用于纯韵母辨音干扰项排序与错题解释） */
function splitFinalCoda(f: string): [string, string] {
  for (const c of ["ng", "m", "n", "p", "t", "k"]) {
    if (f.endsWith(c) && f.length > c.length) return [f.slice(0, -c.length), c];
  }
  return [f, ""];
}

const CONFUSABLE_NUCLEI = new Set(["oe", "eo", "yu", "e", "o"]);

export function finalDiffScore(fa: string, fb: string): number {
  if ((fa.startsWith("aa") && fb === fa.slice(1)) || (fb.startsWith("aa") && fa === fb.slice(1))) {
    return 0; // aa / a 长短对立（最高教学价值）
  }
  const [na, ca] = splitFinalCoda(fa);
  const [nb, cb] = splitFinalCoda(fb);
  if (na === nb && ca !== cb) return 1; // 同韵腹、不同韵尾
  const ga = FINAL_GROUP_BY_FINAL[fa]?.nucleus ?? na;
  const gb = FINAL_GROUP_BY_FINAL[fb]?.nucleus ?? nb;
  if (ga === gb) return 1;
  if (CONFUSABLE_NUCLEI.has(ga) && CONFUSABLE_NUCLEI.has(gb)) return 2; // oe/eo/yu/e/o 易混圆唇与中元音
  if (ca && ca === cb) return 3; // 同韵尾、不同韵腹
  return 4;
}

export function explainFinalDiff(correct: Item, chosen: Item): string {
  const fc = parseSyllable(correct.jp).final;
  const fh = parseSyllable(chosen.jp).final;
  const score = finalDiffScore(fc, fh);
  if (score === 0) {
    return `aa/a 长短之别：正确韵母是 ${fc}（例字 ${correct.hanzi} ${correct.jp}），你选的是 ${fh}。aa 嘴张大拖长，a 短促放松。`;
  }
  const [nc, cc] = splitFinalCoda(fc);
  const [nh, ch] = splitFinalCoda(fh);
  if (nc === nh && cc !== ch) {
    return `韵尾不同：正确韵母 ${fc} 收 ${cc ? `-${cc}` : "开尾"}（例字 ${correct.hanzi} ${correct.jp}），你选的 ${fh} 收 ${ch ? `-${ch}` : "开尾"}。-m/-p 双唇闭合、-n/-t 舌尖抵齿龈、-ng/-k 舌根抬起。`;
  }
  const grpTip = FINAL_GROUP_BY_FINAL[fc]?.tip;
  return `正确韵母是 ${fc}（例字 ${correct.hanzi} ${correct.jp}），你选的是 ${fh}（例字 ${chosen.hanzi} ${chosen.jp}）。${grpTip ? grpTip : ""}`;
}

function finalDistractors(target: Item, n: number): Item[] {
  const tf = parseSyllable(target.jp).final;
  const candidates = FINAL_QUIZ_POOL.map((id) => ITEM_BY_ID[id]).filter(
    (i): i is Item => i !== undefined && parseSyllable(i.jp).final !== tf,
  );
  const byScore = new Map<number, Item[]>();
  for (const item of candidates) {
    const sc = finalDiffScore(tf, parseSyllable(item.jp).final);
    const list = byScore.get(sc) ?? [];
    list.push(item);
    byScore.set(sc, list);
  }
  const out: Item[] = [];
  for (const sc of [...byScore.keys()].sort((a, b) => a - b)) {
    if (out.length >= n) break;
    out.push(...shuffle(byScore.get(sc) ?? []));
  }
  return out.slice(0, n);
}

interface Question {
  target: Item;
  options: Item[];
  mode: QuizMode;
}

function buildQuestions(poolIds: string[], count: number, modes: QuizMode[]): Question[] {
  const pool = poolIds
    .map((id) => ITEM_BY_ID[id])
    .filter((i): i is Item => Boolean(i));
  // 同类型干扰项池：单音节/日常词/歌词句各自有完整候选，不会跨类型混抽
  const distractorPool = [
    ...new Map([...pool, ...SYLLABLES, ...WORDS, ...LINES].map((i) => [i.id, i])).values(),
  ];
  const targets = shuffle(pool).slice(0, Math.min(count, pool.length));
  return targets.map((target, idx) => {
    let mode = modes[idx % modes.length] as QuizMode;
    if (mode === "tone") return { target, options: [], mode };
    if (mode === "final-listen") {
      const f = target.kind === "syllable" ? parseSyllable(target.jp).final : "";
      const repId = f ? FINAL_EXAMPLE[f] : undefined;
      const rep = repId ? ITEM_BY_ID[repId] : undefined;
      if (rep) {
        const opts = shuffle([rep, ...finalDistractors(rep, 3)]);
        return { target: rep, options: opts, mode };
      }
      mode = "listen-jp";
    }
    const opts = shuffle([target, ...distractors(target, distractorPool, 3)]);
    return { target, options: opts, mode };
  });
}

export function QuizSession({
  poolIds,
  count = 5,
  modes,
  onFinish,
  finishLabel = "完成",
}: {
  poolIds: string[];
  count?: number;
  modes: QuizMode[];
  onFinish?: (score: number, total: number) => void;
  finishLabel?: string;
}) {
  const { play, playSequence, playingId } = usePlayer();
  const { recordAnswer } = useProgress();
  const [round, setRound] = useState(0);
  const poolKey = poolIds.join(",");
  const modesKey = modes.join(",");
  const questions = useMemo(
    () => buildQuestions(poolIds, count, modes),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [round, poolKey, count, modesKey],
  );
  const [index, setIndex] = useState(0);
  // selected 只是「试听后暂选」；submitted 才是判分。两者必须分开：
  // 点选项卡片只试听+高亮，点「确定」才判对错、记录成绩。
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [started, setStarted] = useState(false);
  const submittedRef = useRef(false);

  const q = questions[index];
  if (!q) return <p className="text-sm text-[var(--dim)]">题池为空。</p>;

  const answered = submitted;
  const correctId = q.mode === "tone" ? String(parseSyllable(q.target.jp).tone) : q.target.id;
  const isCorrect = submitted && selected === correctId;
  // 声调听辨参考音避开与题干同声韵（考 si 用 fu 作参考，考 fu 等用 si 作参考），防同录音配对
  const toneRefBase = q.target.id.replace(/[1-6]$/, "") === "si" ? "fu" : "si";
  const toneRefId = (tone: number) => `${toneRefBase}${tone}`;
  const audioIdFor = (item: Item, mode: QuizMode) =>
    mode === "final-listen" ? `final-${parseSyllable(item.jp).final}` : item.id;
  const targetAudioId = audioIdFor(q.target, q.mode);

  const start = () => {
    setStarted(true);
    if (q.mode !== "jp-listen") play(targetAudioId);
  };

  /** 点选项卡片：
   *  - 提交前只选中，绝不判分、不记录；「听音选粤拼」与「听纯韵母辨音」提交前不放选项读音防泄题，
   *    「看粤拼选读音」与「声调听辨（异声韵参考音）」可先试听改选。
   *  - 判分后所有模式点选项卡片均可试听对比，但不再改变选中与判分结果。 */
  const preview = (id: string, audioId: string, playBeforeSubmit = true) => {
    if (!submittedRef.current) {
      setSelected(id);
      if (playBeforeSubmit) play(audioId);
    } else {
      play(audioId);
    }
  };

  /** 点「确定」才判分，且每题只记录一次。 */
  const confirm = () => {
    if (submittedRef.current || selected === null) return;
    submittedRef.current = true;
    setSubmitted(true);
    const ok = selected === correctId;
    if (ok) setScore((s) => s + 1);
    recordAnswer(q.target.id, ok);
  };

  const next = () => {
    if (index + 1 >= questions.length) {
      setDone(true);
      onFinish?.(score, questions.length);
    } else {
      const nq = questions[index + 1] as Question;
      setIndex(index + 1);
      setSelected(null);
      setSubmitted(false);
      submittedRef.current = false;
      if (nq.mode !== "jp-listen") play(audioIdFor(nq.target, nq.mode));
    }
  };

  const restart = () => {
    setRound((r) => r + 1);
    setIndex(0);
    setSelected(null);
    setSubmitted(false);
    submittedRef.current = false;
    setScore(0);
    setDone(false);
    setStarted(false);
  };

  if (!started) {
    return (
      <button
        type="button"
        onClick={start}
        className="w-full rounded-lg bg-[var(--accent)] py-3 font-medium text-[var(--on-accent)]"
      >
        开始练习（{questions.length} 题）
      </button>
    );
  }

  if (done) {
    return (
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 text-center">
        <div className="text-3xl font-bold">
          {score} / {questions.length}
        </div>
        <p className="mt-1 text-sm text-[var(--dim)]">
          {score === questions.length
            ? "全对，拼读已经成系统了。"
            : score >= questions.length * 0.6
              ? "不错，错题已进复习队列，拼读挑战里会再遇到。"
              : "错题已进复习队列。回看对应课程再练一轮。"}
        </p>
        <button
          type="button"
          onClick={restart}
          className="mt-3 rounded-lg bg-[var(--surface2)] px-5 py-2.5 font-medium"
        >
          再来一轮
        </button>
      </div>
    );
  }

  const chosenItem = q.options.find((o) => o.id === selected);

  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex items-center justify-between text-sm text-[var(--dim)]">
        <span>
          第 {index + 1} / {questions.length} 题 · 得分 {score}
        </span>
        <span>
          {q.mode === "listen-jp" && "听音选粤拼"}
          {q.mode === "jp-listen" && "看粤拼选读音"}
          {q.mode === "tone" && "声调听辨"}
          {q.mode === "final-listen" && "听纯韵母辨音"}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface2)]">
        <div
          className="h-full bg-[var(--accent)] transition-all"
          style={{ width: `${((index + (answered ? 1 : 0)) / questions.length) * 100}%` }}
        />
      </div>

      <p className="mt-3 text-center text-sm text-[var(--dim)]">
        {q.mode === "listen-jp" && "听上方题目读音，点选对应粤拼；点『确定』判对错，判分后可点各选项听读音对比"}
        {q.mode === "final-listen" && "听上方香港真人纯韵母读音，点选对应韵母；点『确定』判对错，判分后可点各选项听对比"}
        {q.mode === "jp-listen" && "点卡片试听读音，可反复试听改选；点『确定』才判对错"}
        {q.mode === "tone" && "听上方题目读音，可点下方声调听参考音对比并选中；点『确定』才判对错"}
      </p>

      {q.mode === "listen-jp" && (
        <div className="mt-3 text-center">
          <p className="mb-2 font-medium">听读音，选粤拼</p>
          <button
            type="button"
            aria-label="重播题目读音"
            onClick={() => play(q.target.id)}
            className="rounded-full bg-[var(--accent-soft)] px-6 py-3 text-lg font-medium"
          >
            {playingId === q.target.id ? <EqBars /> : "🔊"} 重播题目读音
          </button>
        </div>
      )}
      {q.mode === "final-listen" && (
        <div className="mt-3 text-center">
          <p className="mb-2 font-medium">听纯韵母读音，选出对应韵母</p>
          <button
            type="button"
            aria-label="重播纯韵母读音"
            onClick={() => play(targetAudioId)}
            className="rounded-full bg-[var(--green-soft)] px-6 py-3 text-lg font-medium"
          >
            {playingId === targetAudioId ? <EqBars /> : "🔊"} 重播纯韵母读音
          </button>
        </div>
      )}
      {q.mode === "tone" && (
        <div className="mt-3 text-center">
          <p className="mb-2 font-medium">听读音，这是几调？</p>
          <button
            type="button"
            aria-label="重播题目读音"
            onClick={() => play(q.target.id)}
            className="rounded-full bg-[var(--accent-soft)] px-6 py-3 text-lg font-medium"
          >
            {playingId === q.target.id ? <EqBars /> : "🔊"} 重播题目读音
          </button>
        </div>
      )}
      {q.mode === "jp-listen" && (
        <div className="mt-3 text-center">
          <Jp jp={q.target.jp} className="text-4xl font-bold" />
          <p className="mt-1 text-sm text-[var(--dim)]">
            先自己拼读，再逐个点下面的读音试听，选出匹配的
          </p>
        </div>
      )}

      {q.mode === "tone" ? (
        <div className="mt-4 grid grid-cols-3 gap-2">
          {TONES.map((t) => {
            const id = String(t.tone);
            const refId = toneRefId(t.tone);
            const refItem = ITEM_BY_ID[refId];
            const state = !answered
              ? id === selected
                ? "bg-[var(--accent-soft)] outline outline-2 outline-[var(--accent)]"
                : "bg-[var(--surface2)]"
              : id === correctId
                ? "bg-[var(--green)] text-white"
                : id === selected
                  ? "bg-[var(--red)] text-white"
                  : "bg-[var(--surface2)] opacity-50";
            return (
              <button
                key={t.tone}
                type="button"
                aria-pressed={!answered && id === selected}
                aria-label={
                  answered
                    ? `试听 ${t.tone} 调 ${t.name} 参考音 ${refItem?.hanzi ?? ""} ${refId}`
                    : `听 ${t.tone} 调参考音 ${refItem?.hanzi ?? ""} ${refId} 并选中 ${t.tone} 调`
                }
                onClick={() => preview(id, refId, true)}
                className={`rounded-lg py-3 ${state}`}
              >
                <span className="text-2xl font-bold">{t.tone}</span>
                <span className="block text-xs">{t.name} · {t.contour}</span>
                <span className="mt-0.5 block text-xs">
                  {playingId === refId ? <EqBars /> : "🔊"} 参考 {refItem?.hanzi ?? ""}
                  {!answered && id === selected ? " · 已选" : ""}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {q.options.map((opt, i) => {
            const optFinal = q.mode === "final-listen" ? parseSyllable(opt.jp).final : "";
            const optAudioId = audioIdFor(opt, q.mode);
            const hideBeforeSubmit = q.mode === "listen-jp" || q.mode === "final-listen";
            const state = !answered
              ? opt.id === selected
                ? "bg-[var(--accent-soft)] outline outline-2 outline-[var(--accent)]"
                : "bg-[var(--surface2)]"
              : opt.id === q.target.id
                ? "bg-[var(--green-soft)] outline outline-2 outline-[var(--green)]"
                : opt.id === selected
                  ? "bg-[var(--red-soft)] outline outline-2 outline-[var(--red)]"
                  : "bg-[var(--surface2)] opacity-50";
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={!answered && opt.id === selected}
                aria-label={
                  answered
                    ? q.mode === "final-listen"
                      ? `试听韵母 ${optFinal} 单独音`
                      : q.mode === "listen-jp"
                        ? `试听粤拼 ${opt.jp} 的读音`
                        : `试听读音 ${"ABCD"[i]}`
                    : q.mode === "final-listen"
                      ? `选中韵母 ${optFinal}`
                      : q.mode === "listen-jp"
                        ? `选中粤拼 ${opt.jp}`
                        : `试听并选中读音 ${"ABCD"[i]}`
                }
                onClick={() => preview(opt.id, optAudioId, !hideBeforeSubmit)}
                className={`rounded-lg px-3 py-3.5 text-center ${state}`}
              >
                {q.mode === "final-listen" ? (
                  <span className="inline-flex items-center justify-center gap-1.5">
                    <span className="jp text-2xl font-bold" style={{ color: "var(--c-final)" }}>
                      {optFinal}
                    </span>
                    {answered && (playingId === optAudioId ? <EqBars /> : <span className="text-xs">🔊</span>)}
                  </span>
                ) : q.mode === "listen-jp" ? (
                  <span className="inline-flex items-center justify-center gap-1.5">
                    <Jp jp={opt.jp} className="text-xl font-bold" />
                    {answered && (playingId === opt.id ? <EqBars /> : <span className="text-xs">🔊</span>)}
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2 text-lg font-medium">
                    {playingId === opt.id ? <EqBars /> : "🔊"} 读音 {"ABCD"[i]}
                    {answered && (
                      <span className="text-base">
                        {opt.hanzi} <Jp jp={opt.jp} className="font-bold" />
                      </span>
                    )}
                  </span>
                )}
                {answered && q.mode === "final-listen" && (
                  <span className="mt-0.5 block text-xs text-[var(--dim)]">
                    例 {opt.hanzi} <Jp jp={opt.jp} className="font-bold" /> · {opt.gloss}
                  </span>
                )}
                {answered && q.mode === "listen-jp" && (
                  <span className="mt-0.5 block text-sm text-[var(--dim)]">
                    {opt.hanzi} · {opt.gloss}
                  </span>
                )}
                {!answered && opt.id === selected && (
                  <span className="mt-0.5 block text-xs font-medium text-[var(--accent)]">
                    {hideBeforeSubmit ? "已选中，点『确定』判对错" : "已选中，可继续试听改选"}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {!answered && (
        <button
          type="button"
          disabled={selected === null}
          onClick={confirm}
          className={`mt-4 w-full rounded-lg py-3 font-medium ${
            selected === null
              ? "cursor-not-allowed bg-[var(--surface2)] text-[var(--dim)] opacity-60"
              : "bg-[var(--accent)] text-[var(--on-accent)]"
          }`}
        >
          确定
        </button>
      )}

      {answered && (
        <div
          role="status"
          className={`mt-4 rounded-lg p-3 text-sm leading-relaxed ${
            isCorrect ? "bg-[var(--green-soft)]" : "bg-[var(--red-soft)]"
          }`}
        >
          {isCorrect ? (
            q.mode === "final-listen" ? (
              <span>
                ✓ 答对了：韵母{" "}
                <strong className="jp" style={{ color: "var(--c-final)" }}>
                  {parseSyllable(q.target.jp).final}
                </strong>
                （例字 {q.target.hanzi} <Jp jp={q.target.jp} className="font-bold" /> · {q.target.gloss}）
              </span>
            ) : (
              <span>
                ✓ 答对了：{q.target.hanzi} <Jp jp={q.target.jp} className="font-bold" />（
                {q.target.gloss}）
              </span>
            )
          ) : q.mode === "tone" ? (
            <span>
              ✗ 这是 {correctId} 调：{q.target.hanzi}{" "}
              <Jp jp={q.target.jp} className="font-bold" />。
              {TONES.find((t) => t.tone === Number(correctId))?.tip}
            </span>
          ) : q.mode === "final-listen" && chosenItem ? (
            <span>✗ {explainFinalDiff(q.target, chosenItem)}</span>
          ) : chosenItem ? (
            <span>✗ {explainDiff(q.target, chosenItem)}</span>
          ) : null}
          {!isCorrect && (() => {
            if (q.mode === "final-listen" && chosenItem) {
              const tf = parseSyllable(q.target.jp).final;
              const cf = parseSyllable(chosenItem.jp).final;
              return (
                <button
                  type="button"
                  onClick={() => playSequence([`final-${tf}`, `final-${cf}`])}
                  className="mt-2.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-2 text-sm font-medium"
                >
                  ▶ 对比听：正确 {tf} → 你选的 {cf}
                </button>
              );
            }
            if (q.mode === "tone" && selected) {
              const sameBaseId = `${q.target.id.replace(/[1-6]$/, "")}${selected}`;
              if (ITEM_BY_ID[sameBaseId] && sameBaseId !== q.target.id) {
                return (
                  <button
                    type="button"
                    onClick={() => playSequence([q.target.id, sameBaseId])}
                    className="mt-2.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-2 text-sm font-medium"
                  >
                    ▶ 对比听：正确 {q.target.jp} → 你选的 {sameBaseId}
                  </button>
                );
              }
              const refCorrect = `si${correctId}`;
              const refChosen = `si${selected}`;
              if (ITEM_BY_ID[refCorrect] && ITEM_BY_ID[refChosen]) {
                return (
                  <button
                    type="button"
                    onClick={() => playSequence([refCorrect, refChosen])}
                    className="mt-2.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-2 text-sm font-medium"
                  >
                    ▶ 对比听：{correctId} 调（{refCorrect}）→ {selected} 调（{refChosen}）
                  </button>
                );
              }
              return null;
            }
            if (!chosenItem || chosenItem.id === q.target.id) return null;
            return (
              <button
                type="button"
                onClick={() => playSequence([q.target.id, chosenItem.id])}
                className="mt-2.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-2 text-sm font-medium"
              >
                ▶ 对比听：正确 {q.target.jp} → 你选的 {chosenItem.jp}
              </button>
            );
          })()}
          <button
            type="button"
            onClick={next}
            className="mt-3 w-full rounded-lg bg-[var(--accent)] py-2.5 font-medium text-[var(--on-accent)]"
          >
            {index + 1 >= questions.length ? finishLabel : "下一题"}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * 重置练习记录入口（二次确认）：只清答题成绩与复习队列，
 * 不清已会标记与课程完成状态。供被旧版误判污染记录时手动清理，不自动执行。
 */
export function ResetPracticeRecords() {
  const { resetPractice } = useProgress();
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <p role="status" className="text-sm text-[var(--green)]">
        ✓ 练习记录已重置：答题成绩与复习队列已清空，已会标记保留。
      </p>
    );
  }
  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-sm text-[var(--dim)] underline"
      >
        重置练习记录
      </button>
    );
  }
  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <p className="text-sm leading-relaxed">
        确定重置练习记录？将清空答题对错记录、课后小练习成绩和复习队列；
        <strong>已会标记和课程完成状态保留</strong>。
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => {
            resetPractice();
            setConfirming(false);
            setDone(true);
          }}
          className="flex-1 rounded-lg bg-[var(--red)] py-2.5 font-medium text-white"
        >
          确认重置
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="flex-1 rounded-lg bg-[var(--surface2)] py-2.5 font-medium"
        >
          取消
        </button>
      </div>
    </div>
  );
}

/** 拼读挑战：只给粤拼自己读，揭示后自评；不熟的进复习队列反复出现 */
export function Challenge() {
  const { play, playSequence, playingId } = usePlayer();
  const { itemState, mark, recordAnswer } = useProgress();
  const [deck, setDeck] = useState<Item[] | null>(null);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [knownCount, setKnownCount] = useState(0);

  const reviewQueue = useMemo(() => {
    const out: Item[] = [];
    for (const [id, st] of itemState) {
      const item = ITEM_BY_ID[id];
      if (!item || item.lazyOnly) continue;
      if (isInReview(st)) out.push(item);
    }
    return out;
  }, [itemState]);

  const practicePool = useMemo(
    () => Object.values(ITEM_BY_ID).filter((i) => !i.lazyOnly),
    [],
  );

  const nextDeckSize = useMemo(() => {
    const reviewIds = new Set(reviewQueue.map((i) => i.id));
    const remaining = practicePool.filter(
      (i) => !reviewIds.has(i.id) && itemState.get(i.id)?.status !== "known",
    );
    const total = reviewQueue.length + remaining.length;
    return Math.min(15, total > 0 ? total : practicePool.length);
  }, [reviewQueue, practicePool, itemState]);

  const start = () => {
    const reviewIds = new Set(reviewQueue.map((i) => i.id));
    const unseen = shuffle(
      practicePool.filter((i) => !itemState.has(i.id) && i.kind !== "line"),
    );
    const learningOther = shuffle(
      practicePool.filter((i) => {
        const st = itemState.get(i.id);
        return i.kind !== "line" && st && st.status !== "known" && !reviewIds.has(i.id);
      }),
    );
    const lines = shuffle(
      practicePool.filter((i) => {
        const st = itemState.get(i.id);
        return i.kind === "line" && st?.status !== "known" && !reviewIds.has(i.id);
      }),
    );
    const cards = [...shuffle(reviewQueue), ...unseen, ...learningOther, ...lines].slice(0, 15);
    setDeck(cards.length ? cards : shuffle(practicePool).slice(0, 15));
    setIndex(0);
    setRevealed(false);
    setKnownCount(0);
  };

  if (!deck) {
    return (
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
        <p className="text-sm leading-relaxed text-[var(--dim)]">
          只给粤拼，先出声拼读，再揭示汉字和读音自评。
          {reviewQueue.length > 0
            ? `复习队列里有 ${reviewQueue.length} 个不熟的，会优先出现。`
            : "复习队列是空的——答错或标记不熟的会出现在这里反复练。"}
        </p>
        <button
          type="button"
          onClick={start}
          className="mt-3 w-full rounded-lg bg-[var(--accent)] py-3 font-medium text-[var(--on-accent)]"
        >
          开始拼读挑战（{nextDeckSize} 张）
        </button>
      </div>
    );
  }

  const item = deck[index];
  if (!item) {
    return (
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 text-center">
        <div className="text-2xl font-bold">本轮完成</div>
        <p className="mt-1 text-sm text-[var(--dim)]">
          {deck.length} 张里读对 {knownCount} 张。不熟的已留在复习队列，下轮还会出现。
        </p>
        <button
          type="button"
          onClick={() => setDeck(null)}
          className="mt-3 rounded-lg bg-[var(--surface2)] px-5 py-2.5 font-medium"
        >
          回到练习菜单
        </button>
      </div>
    );
  }

  const rate = (known: boolean) => {
    if (known) {
      mark(item.id, "known");
      setKnownCount((c) => c + 1);
    } else {
      mark(item.id, "learning");
      recordAnswer(item.id, false);
    }
    setIndex(index + 1);
    setRevealed(false);
  };

  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex justify-between text-sm text-[var(--dim)]">
        <span>第 {index + 1} / {deck.length} 张</span>
        <span>复习队列 {reviewQueue.length}</span>
      </div>
      <div className="py-8 text-center">
        <Jp jp={item.jp} className="text-4xl font-bold leading-relaxed" />
        {revealed && (
          <button
            type="button"
            aria-label={`听读音 ${item.hanzi}`}
            onClick={() => play(item.id)}
            className="mt-4 flex w-full items-center justify-center gap-2.5"
          >
            <span className="text-3xl font-semibold">{item.hanzi}</span>
            {playingId === item.id ? <EqBars /> : <span>🔊</span>}
            <span className="text-sm text-[var(--dim)]">{item.gloss}</span>
          </button>
        )}
      </div>
      {!revealed ? (
        <button
          type="button"
          onClick={() => {
            setRevealed(true);
            play(item.id);
          }}
          className="w-full rounded-lg bg-[var(--accent)] py-3 font-medium text-[var(--on-accent)]"
        >
          我读完了，揭示
        </button>
      ) : (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => rate(true)}
            className="flex-1 rounded-lg bg-[var(--green-soft)] py-3 font-medium text-[var(--green)]"
          >
            ✓ 会读
          </button>
          <button
            type="button"
            onClick={() => rate(false)}
            className="flex-1 rounded-lg bg-[var(--red-soft)] py-3 font-medium text-[var(--red)]"
          >
            不熟，再练
          </button>
        </div>
      )}
      <ShadowRecorder
        standardId={item.id}
        resetKey={`challenge-${index}-${item.id}`}
        showCompare={revealed}
      />
    </div>
  );
}
