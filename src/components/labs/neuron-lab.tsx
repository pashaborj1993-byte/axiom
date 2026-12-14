import { useState } from "react";
import { Footprints, Sparkles } from "lucide-react";
import {
  accuracy,
  gradientStep,
  logLoss,
  neuronRoundScore,
  NEURON_ROUNDS,
  predict,
  type Point,
  type Weights,
} from "@/data/labs";
import { cn } from "@/lib/cn";
import { playCorrect, playWrong } from "@/lib/sound";
import { LabFooter, LabFrame, Slider, type LabGameProps } from "./lab-kit";

const SIZE = 260;
const PAD = 14;
const scale = (v: number) => PAD + (v / 10) * (SIZE - PAD * 2);

/** The part of the 0..10 square where the neuron says yes, as an SVG polygon. */
function yesRegion(w: Weights) {
  let poly: [number, number][] = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ];
  const z = ([x, y]: [number, number]) => w.w1 * x + w.w2 * y + w.b;
  const out: [number, number][] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const za = z(a);
    const zb = z(b);
    if (za > 0) out.push(a);
    if (za > 0 !== zb > 0) {
      const t = za / (za - zb);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
  }
  poly = out;
  return poly.map(([x, y]) => `${scale(x)},${SIZE - scale(y)}`).join(" ");
}

export function NeuronLab({ onExit, onFinish }: LabGameProps) {
  const [round, setRound] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const data = NEURON_ROUNDS[round]!;
  const [w, setW] = useState<Weights>(data.start);
  const [steps, setSteps] = useState(0);

  const trainAcc = accuracy(w, data.train);
  const testAcc = accuracy(w, data.test);
  const loss = logLoss(w, data.train);
  const last = round + 1 >= NEURON_ROUNDS.length;
  const good = testAcc >= 70;

  function check() {
    setChecked(true);
    setScores((list) => [...list, neuronRoundScore(testAcc)]);
    if (testAcc >= 70) playCorrect();
    else playWrong();
  }

  function next() {
    if (last) {
      onFinish(scores);
      return;
    }
    const nextRound = round + 1;
    setRound(nextRound);
    setW(NEURON_ROUNDS[nextRound]!.start);
    setSteps(0);
    setChecked(false);
  }

  function train(times: number) {
    let current = w;
    for (let i = 0; i < times; i++) current = gradientStep(current, data.train, 0.1);
    setW(current);
    setSteps((value) => value + times);
  }

  const gap = trainAcc - testAcc;

  return (
    <LabFrame
      title="Train a neuron"
      round={round + (checked ? 1 : 0)}
      total={NEURON_ROUNDS.length}
      onExit={onExit}
      footer={
        <LabFooter
          checked={checked}
          good={good}
          canCheck
          checkLabel="Lock it in and test"
          onCheck={check}
          onNext={next}
          last={last}
          verdict={`Holdout accuracy ${testAcc}%${testAcc >= 85 ? ", full marks" : ""}`}
          explain={
            <>
              {good
                ? "Your neuron works on emails it never trained on. "
                : "On fresh data it slips. Keep training or try other weights. "}
              {gap > 12
                ? `Training said ${trainAcc}%, the holdout says ${testAcc}%. That gap is why we always test on unseen data.`
                : steps > 0
                  ? `Gradient descent took ${steps} steps for you, each one nudging the weights downhill on the loss.`
                  : "You trained it by hand. Gradient descent does the same nudging, millions of times."}
            </>
          }
        />
      }
    >
      <h1 className="mt-1 font-serif text-2xl">{data.title}</h1>
      <p className="mt-1 text-sm text-pretty text-muted">{data.story}</p>

      <div className="mt-3 flex justify-center">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="w-full max-w-[300px] rounded-2xl bg-surface"
          role="img"
          aria-label={`Scatter plot. The neuron gets ${trainAcc}% of training points right.`}
        >
          <polygon points={yesRegion(w)} className="fill-copper/15" />
          <rect
            x={PAD}
            y={PAD}
            width={SIZE - PAD * 2}
            height={SIZE - PAD * 2}
            className="fill-none stroke-line"
          />
          {data.train.map((p, i) => (
            <Dot key={`t${i}`} p={p} wrong={predict(w, p) !== p.label} />
          ))}
          {checked
            ? data.test.map((p, i) => <Dot key={`h${i}`} p={p} wrong={predict(w, p) !== p.label} holdout />)
            : null}
          <text x={SIZE / 2} y={SIZE - 2} textAnchor="middle" className="fill-muted text-[9px]">
            {data.xLabel} →
          </text>
          <text
            x={6}
            y={SIZE / 2}
            textAnchor="middle"
            transform={`rotate(-90 6 ${SIZE / 2})`}
            className="fill-muted text-[9px]"
          >
            {data.yLabel} →
          </text>
        </svg>
      </div>

      <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1">
          <span className="inline-block size-2.5 rounded-full bg-copper" /> {data.yes}
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2.5 rounded-full border-2 border-pine" /> {data.no}
        </span>
        <span>shaded = neuron says “{data.yes}”</span>
        {checked ? <span>small dots = holdout</span> : null}
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-center">
        <div className="surface-card rounded-xl p-2">
          <dt className="text-xs text-muted">Training accuracy</dt>
          <dd className={cn("font-serif text-2xl tabular-nums", trainAcc >= 85 ? "text-pine" : "")}>{trainAcc}%</dd>
        </div>
        <div className="surface-card rounded-xl p-2">
          <dt className="text-xs text-muted">Loss (lower is better)</dt>
          <dd className="font-serif text-2xl tabular-nums">{loss.toFixed(2)}</dd>
        </div>
      </dl>

      <div className="mt-4 grid gap-3">
        <Slider label={`Weight on ${data.xLabel}`} value={w.w1} min={-2} max={2} step={0.05} disabled={checked} onChange={(v) => setW({ ...w, w1: v })} />
        <Slider label={`Weight on ${data.yLabel}`} value={w.w2} min={-2} max={2} step={0.05} disabled={checked} onChange={(v) => setW({ ...w, w2: v })} />
        <Slider label="Bias" value={w.b} min={-12} max={12} step={0.1} disabled={checked} onChange={(v) => setW({ ...w, b: v })} format={(v) => v.toFixed(1)} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={checked}
          onClick={() => train(1)}
          className="surface-card press flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold disabled:opacity-40"
        >
          <Footprints className="size-4" aria-hidden /> One step
        </button>
        <button
          type="button"
          disabled={checked}
          onClick={() => train(25)}
          className="surface-card press flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold disabled:opacity-40"
        >
          <Sparkles className="size-4" aria-hidden /> Train ×25
        </button>
      </div>
      <p className="mt-2 text-xs text-pretty text-muted">
        The neuron says “{data.yes}” when {w.w1.toFixed(2)}×{data.xLabel} + {w.w2.toFixed(2)}×{data.yLabel} +{" "}
        {w.b.toFixed(1)} is above zero. Move the sliders, or let gradient descent move them.
      </p>
    </LabFrame>
  );
}

function Dot({ p, wrong, holdout = false }: { p: Point; wrong: boolean; holdout?: boolean }) {
  const cx = scale(p.x);
  const cy = SIZE - scale(p.y);
  const r = holdout ? 3 : 5;
  return (
    <g>
      {wrong ? <circle cx={cx} cy={cy} r={r + 3} className="fill-none stroke-ink/40" strokeDasharray="2 2" /> : null}
      {p.label === 1 ? (
        <circle cx={cx} cy={cy} r={r} className="fill-copper" />
      ) : (
        <circle cx={cx} cy={cy} r={r - 1} className="fill-surface stroke-pine" strokeWidth={2} />
      )}
    </g>
  );
}
