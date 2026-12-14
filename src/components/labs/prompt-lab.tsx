import { useMemo, useState } from "react";
import { Check, Plus } from "lucide-react";
import { PROMPT_ROUNDS, scorePrompt, type PromptCard } from "@/data/labs";
import { cn } from "@/lib/cn";
import { seededShuffle } from "@/lib/seed";
import { playCorrect, playWrong } from "@/lib/sound";
import { LabFooter, LabFrame, type LabGameProps } from "./lab-kit";

const TAG_LABEL: Record<PromptCard["tag"], string> = {
  task: "Task",
  material: "Material",
  format: "Format",
  check: "Check",
  example: "Example",
  audience: "Audience",
  filler: "Filler",
  trap: "Trap",
};

export function PromptLab({ onExit, onFinish }: LabGameProps) {
  const [round, setRound] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [scores, setScores] = useState<number[]>([]);
  const data = PROMPT_ROUNDS[round]!;
  const cards = useMemo(() => seededShuffle(data.cards, `prompt-${data.id}`), [data]);
  const last = round + 1 >= PROMPT_ROUNDS.length;
  const score = scorePrompt(data, chosen);
  const good = score >= 70;
  const picked = data.cards.filter((card) => chosen.includes(card.id));

  function toggle(id: string) {
    setChosen((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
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
    setChosen([]);
    setChecked(false);
  }

  const missing = data.cards.filter((card) => data.needed.includes(card.id) && !chosen.includes(card.id));
  const traps = picked.filter((card) => card.tag === "trap");

  return (
    <LabFrame
      title="Prompt workshop"
      round={round + (checked ? 1 : 0)}
      total={PROMPT_ROUNDS.length}
      onExit={onExit}
      footer={
        <LabFooter
          checked={checked}
          good={good}
          canCheck={chosen.length > 0}
          checkLabel="Run the prompt"
          onCheck={check}
          onNext={next}
          last={last}
          verdict={`Prompt score ${score}`}
          explain={
            traps.length > 0
              ? `A trap card slipped in: ${traps[0]!.why}`
              : missing.length > 0
                ? `Missing the ${TAG_LABEL[missing[0]!.tag].toLowerCase()} card. ${missing[0]!.why}`
                : "Task, material, format and a check. That is a spec a model can follow and you can verify."
          }
        />
      }
    >
      <h1 className="mt-1 font-serif text-2xl text-pretty">{data.job}</h1>
      <p className="mt-1 text-sm text-pretty text-muted">
        Tap the cards that belong in the prompt. Some help, some are noise, and some cause harm.
      </p>

      <ul className="mt-4 grid gap-2">
        {cards.map((card) => {
          const on = chosen.includes(card.id);
          const needed = data.needed.includes(card.id);
          return (
            <li key={card.id}>
              <button
                type="button"
                disabled={checked}
                aria-pressed={on}
                onClick={() => toggle(card.id)}
                className={cn(
                  "press flex w-full items-start gap-3 rounded-2xl p-3 text-left text-sm disabled:cursor-default",
                  on ? "bg-pine text-paper" : "surface-card",
                  checked && card.tag === "trap" && on && "bg-copper text-paper",
                  checked && needed && !on && "ring-2 ring-copper",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border",
                    on ? "border-paper bg-paper text-pine" : "border-line",
                  )}
                  aria-hidden
                >
                  {on ? <Check className="size-3.5" /> : <Plus className="size-3.5 text-muted" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-pretty break-words">{card.text}</span>
                  {checked ? (
                    <span className={cn("mt-1 block text-xs", on ? "text-paper/85" : "text-muted")}>
                      <span className="font-semibold">{TAG_LABEL[card.tag]}.</span> {card.why}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-5">
        <p className="text-xs font-semibold tracking-widest text-muted uppercase">Your prompt</p>
        <pre className="mt-2 min-h-16 rounded-2xl bg-ink p-4 text-xs leading-relaxed whitespace-pre-wrap text-paper">
          {picked.length === 0 ? "…" : picked.map((card) => card.text).join("\n")}
        </pre>
      </div>
    </LabFrame>
  );
}
