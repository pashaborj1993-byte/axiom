import { useState } from "react";
import { Flag, FileText, Bot } from "lucide-react";
import { GROUNDING_ROUNDS, scoreGrounding } from "@/data/labs";
import { cn } from "@/lib/cn";
import { playCorrect, playWrong } from "@/lib/sound";
import { LabFooter, LabFrame, type LabGameProps } from "./lab-kit";

export function GroundingLab({ onExit, onFinish }: LabGameProps) {
  const [round, setRound] = useState(0);
  const [flags, setFlags] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [scores, setScores] = useState<number[]>([]);
  const data = GROUNDING_ROUNDS[round]!;
  const last = round + 1 >= GROUNDING_ROUNDS.length;
  const score = scoreGrounding(data, flags);
  const good = score === 100;

  function toggle(i: number) {
    setFlags((list) => (list.includes(i) ? list.filter((x) => x !== i) : [...list, i]));
  }

  function check() {
    setChecked(true);
    setScores((list) => [...list, score]);
    if (good) playCorrect();
    else playWrong();
  }

  function next() {
    if (last) {
      onFinish(scores);
      return;
    }
    setRound(round + 1);
    setFlags([]);
    setChecked(false);
  }

  const wrongCount = data.claims.filter((claim, i) => flags.includes(i) === claim.supported).length;

  return (
    <LabFrame
      title="Fact or fiction"
      round={round + (checked ? 1 : 0)}
      total={GROUNDING_ROUNDS.length}
      onExit={onExit}
      footer={
        <LabFooter
          checked={checked}
          good={good}
          canCheck
          checkLabel={flags.length === 0 ? "Everything checks out" : `Flag ${flags.length} claim${flags.length === 1 ? "" : "s"}`}
          onCheck={check}
          onNext={next}
          last={last}
          verdict={good ? "Every claim sorted" : `${wrongCount} claim${wrongCount === 1 ? "" : "s"} sorted wrong`}
          explain="Read each claim against the source, not against what sounds likely. Plausible extras are how made-up answers sneak in."
        />
      }
    >
      <h1 className="mt-1 font-serif text-2xl text-pretty">Flag what the source does not say.</h1>

      <div className="mt-4 rounded-2xl border border-line bg-paper-deep/60 p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold tracking-widest text-muted uppercase">
          <FileText className="size-3.5" aria-hidden /> Source
        </p>
        <p className="mt-2 text-sm text-pretty">{data.source}</p>
      </div>

      <p className="mt-4 text-sm">
        <span className="font-semibold">Question:</span> {data.question}
      </p>

      <div className="surface-card mt-3 rounded-2xl p-3">
        <p className="flex items-center gap-1.5 px-1 text-xs font-semibold tracking-widest text-muted uppercase">
          <Bot className="size-3.5" aria-hidden /> Assistant’s answer
        </p>
        <ul className="mt-2 grid gap-2">
          {data.claims.map((claim, i) => {
            const flagged = flags.includes(i);
            const right = flagged === !claim.supported;
            return (
              <li key={`${round}-${i}`}>
                <button
                  type="button"
                  disabled={checked}
                  aria-pressed={flagged}
                  onClick={() => toggle(i)}
                  className={cn(
                    "press flex w-full items-start gap-3 rounded-xl p-3 text-left text-sm disabled:cursor-default",
                    flagged ? "bg-copper-soft" : "bg-paper",
                    checked && (right ? "ring-2 ring-pine" : "ring-2 ring-copper"),
                  )}
                >
                  <Flag
                    className={cn("mt-0.5 size-4 shrink-0", flagged ? "fill-copper text-copper" : "text-muted")}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-pretty", flagged && "line-through decoration-copper/60")}>{claim.text}</span>
                    {checked ? (
                      <span className="mt-1 block text-xs text-muted">
                        <span className={cn("font-semibold", claim.supported ? "text-pine" : "text-copper")}>
                          {claim.supported ? "Supported." : "Not in the source."}
                        </span>{" "}
                        {claim.why}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </LabFrame>
  );
}
