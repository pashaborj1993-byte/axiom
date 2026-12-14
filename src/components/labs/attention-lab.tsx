import { useState } from "react";
import { ATTENTION_ROUNDS, cleanWord } from "@/data/labs";
import { cn } from "@/lib/cn";
import { playCorrect, playWrong } from "@/lib/sound";
import { LabFooter, LabFrame, type LabGameProps } from "./lab-kit";

export function AttentionLab({ onExit, onFinish }: LabGameProps) {
  const [round, setRound] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [scores, setScores] = useState<number[]>([]);
  const data = ATTENTION_ROUNDS[round]!;
  const last = round + 1 >= ATTENTION_ROUNDS.length;
  const good = pick === data.answer;
  const focusWord = cleanWord(data.words[data.focus]!);

  function check() {
    if (pick === null) return;
    setChecked(true);
    setScores((list) => [...list, good ? 100 : 0]);
    if (good) playCorrect();
    else playWrong();
  }

  function next() {
    if (last) {
      onFinish(scores);
      return;
    }
    setRound(round + 1);
    setPick(null);
    setChecked(false);
  }

  return (
    <LabFrame
      title="Attention spotlight"
      round={round + (checked ? 1 : 0)}
      total={ATTENTION_ROUNDS.length}
      onExit={onExit}
      footer={
        <LabFooter
          checked={checked}
          good={good}
          canCheck={pick !== null}
          onCheck={check}
          onNext={next}
          last={last}
          verdict={good ? "Spot on" : `It leans on “${cleanWord(data.words[data.answer]!)}”`}
          explain={data.explain}
        />
      }
    >
      <h1 className="mt-1 font-serif text-2xl text-pretty">
        Which word does “<span className="text-copper">{focusWord}</span>” need most?
      </h1>
      <p className="mt-1 text-sm text-pretty text-muted">
        Tap one word. A transformer asks this for every token, in every layer.
      </p>

      <div className="surface-card mt-5 rounded-2xl p-4">
        <p className="flex flex-wrap gap-x-1.5 gap-y-2 text-lg leading-relaxed" dir="ltr">
          {data.words.map((word, i) => {
            const isFocus = i === data.focus;
            const isPick = pick === i;
            const isAnswer = checked && i === data.answer;
            const isWrongPick = checked && isPick && !good;
            return (
              <button
                key={`${round}-${i}`}
                type="button"
                disabled={isFocus || checked}
                aria-pressed={isPick}
                onClick={() => setPick(i)}
                className={cn(
                  "press rounded-lg px-1.5 py-0.5 transition-colors",
                  isFocus && "bg-copper font-semibold text-paper",
                  !isFocus && !isPick && !isAnswer && "hover:bg-paper-deep",
                  isPick && !checked && "bg-pine text-paper",
                  isAnswer && "bg-pine text-paper",
                  isWrongPick && "bg-copper-soft text-copper line-through",
                )}
              >
                {word}
              </button>
            );
          })}
        </p>
      </div>

      {checked ? <AttentionBeams words={data.words} focus={data.focus} answer={data.answer} /> : null}

      <p className="mt-5 text-xs text-pretty text-muted">
        A simplification: real models spread attention across many heads and many words at once. The
        strongest link is often the one a careful reader would make.
      </p>
    </LabFrame>
  );
}

/** A small bar chart of made-up but plausible attention weights, peaking on the answer. */
function AttentionBeams({ words, focus, answer }: { words: string[]; focus: number; answer: number }) {
  const raw = words.map((_, i) => {
    if (i === focus) return 0.05;
    if (i === answer) return 1;
    const distance = Math.abs(i - focus);
    return 0.08 + 0.18 / (1 + distance);
  });
  const sum = raw.reduce((a, b) => a + b, 0);
  const weights = raw.map((v) => v / sum);
  const max = Math.max(...weights);
  return (
    <div className="mt-4" aria-hidden>
      <p className="text-xs font-semibold tracking-widest text-muted uppercase">
        Where “{cleanWord(words[focus]!)}” looks
      </p>
      <div className="mt-2 flex h-20 items-end gap-0.5">
        {weights.map((v, i) => (
          <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <div
              className={cn("w-full rounded-t", i === answer ? "bg-pine" : i === focus ? "bg-copper" : "bg-line")}
              style={{ height: `${Math.max(4, (v / max) * 64)}px` }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-0.5">
        {words.map((word, i) => (
          <span key={i} className="min-w-0 flex-1 truncate text-center text-[9px] text-muted">
            {cleanWord(word)}
          </span>
        ))}
      </div>
    </div>
  );
}
