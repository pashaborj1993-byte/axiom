import { useState } from "react";
import { Dices, RotateCcw } from "lucide-react";
import {
  goalMet,
  sampleWord,
  softmax,
  TEMPERATURE_RANGE,
  TEMPERATURE_ROUNDS,
  type TemperatureRound,
} from "@/data/labs";
import { cn } from "@/lib/cn";
import { playCorrect, playWrong } from "@/lib/sound";
import { LabFooter, LabFrame, Slider, type LabGameProps } from "./lab-kit";

function workingTemperature(round: TemperatureRound) {
  for (let t = TEMPERATURE_RANGE.min; t <= TEMPERATURE_RANGE.max + 1e-9; t += TEMPERATURE_RANGE.step) {
    if (goalMet(round.goal, softmax(round.candidates, t))) return Math.round(t * 100) / 100;
  }
  return 1;
}

export function TemperatureLab({ onExit, onFinish }: LabGameProps) {
  const [round, setRound] = useState(0);
  const [temp, setTemp] = useState(TEMPERATURE_ROUNDS[0]!.start);
  const [tries, setTries] = useState(0);
  const [missed, setMissed] = useState(false);
  const [checked, setChecked] = useState(false);
  const [samples, setSamples] = useState<string[]>([]);
  const [scores, setScores] = useState<number[]>([]);
  const data = TEMPERATURE_ROUNDS[round]!;
  const probs = softmax(data.candidates, temp);
  const met = goalMet(data.goal, probs);
  const last = round + 1 >= TEMPERATURE_ROUNDS.length;

  function check() {
    if (met) {
      setChecked(true);
      setScores((list) => [...list, tries === 0 ? 100 : 50]);
      playCorrect();
      return;
    }
    playWrong();
    if (tries >= 1) {
      setChecked(true);
      setScores((list) => [...list, 0]);
      return;
    }
    setTries(1);
    setMissed(true);
  }

  function next() {
    if (last) {
      onFinish(scores);
      return;
    }
    setRound(round + 1);
    setTemp(TEMPERATURE_ROUNDS[round + 1]!.start);
    setTries(0);
    setMissed(false);
    setChecked(false);
    setSamples([]);
  }

  const footer = missed && !checked ? (
    <div role="status" aria-live="polite">
      <div className="rounded-xl bg-copper-soft p-3 text-sm">
        <p className="font-semibold text-copper">Not on target yet</p>
        <p className="mt-0.5 text-pretty">Watch the bars as you move the dial, then check again. One more try.</p>
      </div>
      <button
        type="button"
        onClick={() => {
          setMissed(false);
        }}
        className="press mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-pine font-semibold text-paper"
      >
        <RotateCcw className="size-4" aria-hidden /> Adjust the dial
      </button>
    </div>
  ) : (
    <LabFooter
      checked={checked}
      good={met}
      canCheck
      onCheck={check}
      onNext={next}
      last={last}
      verdict={met ? `On target at ${temp.toFixed(2)}` : `Try about ${workingTemperature(data).toFixed(2)}`}
      explain={data.explain}
    />
  );

  return (
    <LabFrame
      title="Temperature dial"
      round={round + (checked ? 1 : 0)}
      total={TEMPERATURE_ROUNDS.length}
      onExit={onExit}
      footer={footer}
    >
      <h1 className="mt-1 font-serif text-2xl text-pretty">{data.ask}</h1>
      <div className="surface-card mt-4 rounded-2xl p-4">
        <p className="text-sm text-muted">The model is about to continue:</p>
        <p className="mt-1 font-serif text-xl">{data.prompt}</p>
        <ul className="mt-4 grid gap-2">
          {probs.map((item) => {
            const pct = Math.round(item.p * 1000) / 10;
            const highlight =
              (data.goal.kind === "word-at-least" || data.goal.kind === "word-between") &&
              data.goal.word === item.word;
            return (
              <li key={item.word} className="grid grid-cols-[5.5rem_1fr_3.5rem] items-center gap-2 text-sm">
                <span className={cn("truncate", highlight && "font-semibold text-copper")}>{item.word}</span>
                <span className="h-4 overflow-hidden rounded-full bg-paper-deep">
                  <span
                    className={cn("block h-full rounded-full transition-[width] duration-150", highlight ? "bg-copper" : "bg-pine")}
                    style={{ width: `${Math.max(1, item.p * 100)}%` }}
                  />
                </span>
                <span className="text-right tabular-nums">{pct.toFixed(1)}%</span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-4">
        <Slider
          label="Temperature"
          value={temp}
          min={TEMPERATURE_RANGE.min}
          max={TEMPERATURE_RANGE.max}
          step={TEMPERATURE_RANGE.step}
          disabled={checked || missed}
          onChange={(v) => {
            setTemp(v);
            setSamples([]);
          }}
        />
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>focused</span>
          <span>wild</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setSamples(Array.from({ length: 10 }, () => sampleWord(probs, Math.random())))}
        className="surface-card press mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold"
      >
        <Dices className="size-4" aria-hidden /> Sample ten answers
      </button>
      {samples.length > 0 ? (
        <p className="mt-2 flex flex-wrap gap-1.5" aria-live="polite">
          {samples.map((word, i) => (
            <span key={i} className="rounded-full bg-paper-deep px-2.5 py-0.5 text-sm">
              {word}
            </span>
          ))}
        </p>
      ) : null}
      <p className="mt-4 text-xs text-pretty text-muted">
        Each bar is the model’s chance for that next word. Temperature divides the raw scores before
        they become chances: below 1 sharpens, above 1 flattens.
      </p>
    </LabFrame>
  );
}
