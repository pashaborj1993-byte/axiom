import { useEffect, useMemo, useRef, useState } from "react";
import { Heart, Timer, X, Zap } from "lucide-react";
import { BOSS, bossDamage, bossDeck } from "@/data/labs";
import { cn } from "@/lib/cn";
import { buzz, playCorrect, playHit, playWrong } from "@/lib/sound";

export type BossOutcome = { won: boolean; livesLeft: number; hpLeft: number; answered: number; bestCombo: number };

type Phase = "ask" | "hit" | "miss";

export function BossBattle({ onExit, onFinish }: { onExit: () => void; onFinish: (outcome: BossOutcome) => void }) {
  const deck = useMemo(() => bossDeck(Date.now() % 100000), []);
  const [index, setIndex] = useState(0);
  const [hp, setHp] = useState(BOSS.hp);
  const [lives, setLives] = useState(BOSS.lives);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [picked, setPicked] = useState<string | null>(null);
  const [left, setLeft] = useState(BOSS.seconds * 1000);
  const [floater, setFloater] = useState<{ id: number; text: string } | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const done = useRef(false);
  const q = deck[index % deck.length]!;

  useEffect(() => {
    if (phase !== "ask") return;
    const started = Date.now();
    const total = BOSS.seconds * 1000;
    setLeft(total);
    const id = window.setInterval(() => {
      const remaining = total - (Date.now() - started);
      setLeft(Math.max(0, remaining));
      if (remaining <= 0) {
        window.clearInterval(id);
        answer(null);
      }
    }, 100);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index]);

  function finish(outcome: BossOutcome) {
    if (done.current) return;
    done.current = true;
    onFinish(outcome);
  }

  function answer(choice: string | null) {
    if (phase !== "ask") return;
    setPicked(choice);
    if (choice === q.answer) {
      const nextCombo = combo + 1;
      const dmg = bossDamage(nextCombo);
      const nextHp = Math.max(0, hp - dmg);
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setHp(nextHp);
      setFloater({ id: Date.now(), text: `-${dmg}` });
      setShakeKey((k) => k + 1);
      setPhase("hit");
      playHit();
      buzz(25);
      if (nextHp <= 0) {
        window.setTimeout(
          () => finish({ won: true, livesLeft: lives, hpLeft: 0, answered: index + 1, bestCombo: Math.max(bestCombo, nextCombo) }),
          900,
        );
      }
    } else {
      const nextLives = lives - 1;
      setCombo(0);
      setLives(nextLives);
      setPhase("miss");
      playWrong();
      if (nextLives <= 0) {
        window.setTimeout(
          () => finish({ won: false, livesLeft: 0, hpLeft: hp, answered: index + 1, bestCombo }),
          1600,
        );
      }
    }
  }

  function next() {
    if (hp <= 0 || lives <= 0) return;
    setPicked(null);
    setPhase("ask");
    setIndex((i) => i + 1);
  }

  const heads = Math.ceil((hp / BOSS.hp) * 3);
  const urgent = left < 5000;

  return (
    <div className={cn("phone-screen mx-auto flex h-dvh w-full max-w-lg flex-col bg-ink text-paper", phase === "miss" && "boss-flash")}>
      <header className="flex shrink-0 items-center gap-3 px-4 py-3">
        <button type="button" onClick={onExit} aria-label="Run away" className="press flex size-11 items-center justify-center rounded-full">
          <X className="size-5" />
        </button>
        <div className="flex flex-1 items-center gap-1" aria-label={`${lives} lives left`}>
          {Array.from({ length: BOSS.lives }, (_, i) => (
            <Heart key={i} className={cn("size-5", i < lives ? "fill-copper text-copper" : "text-paper/25")} aria-hidden />
          ))}
        </div>
        {combo >= 2 ? (
          <span className="flex items-center gap-1 rounded-full bg-copper px-2.5 py-1 text-xs font-bold text-paper tabular-nums">
            <Zap className="size-3.5 fill-paper" aria-hidden /> {combo} combo
          </span>
        ) : null}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-widest text-copper uppercase">Boss battle</p>
          <h1 className="mt-1 font-serif text-2xl">{BOSS.name}</h1>
        </div>

        <div className="relative mx-auto mt-2 flex h-32 w-56 items-end justify-center">
          <div key={shakeKey} className={cn(shakeKey > 0 && "shake")}>
            <Hydra heads={heads} angry={phase === "miss"} />
          </div>
          {floater ? (
            <span key={floater.id} className="float-up absolute top-4 right-6 font-serif text-3xl font-bold text-copper">
              {floater.text}
            </span>
          ) : null}
        </div>

        <div
          className="mt-2 h-3 overflow-hidden rounded-full bg-paper/15"
          role="progressbar"
          aria-label="Boss health"
          aria-valuemin={0}
          aria-valuemax={BOSS.hp}
          aria-valuenow={hp}
        >
          <div className="h-full rounded-full bg-copper transition-[width] duration-300" style={{ width: `${hp}%` }} />
        </div>
        <p className="mt-1 text-right text-xs text-paper/60 tabular-nums">{hp} HP</p>

        <div className="mt-3 rounded-2xl bg-paper p-4 text-ink">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-widest text-pine uppercase">{q.kind}</p>
            <p className={cn("flex items-center gap-1 text-xs font-semibold tabular-nums", urgent ? "text-copper" : "text-muted")}>
              <Timer className="size-3.5" aria-hidden /> {Math.ceil(left / 1000)}s
            </p>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-paper-deep" aria-hidden>
            <div className={cn("h-full", urgent ? "bg-copper" : "bg-pine")} style={{ width: `${(left / (BOSS.seconds * 1000)) * 100}%` }} />
          </div>
          {q.context ? <p className="mt-3 rounded-xl bg-paper-deep/70 p-2.5 text-sm text-pretty">{q.context}</p> : null}
          <p className="mt-3 font-semibold text-pretty">{q.prompt}</p>
          <div className="mt-3 grid gap-2">
            {q.options.map((option) => {
              const isAnswer = phase !== "ask" && option === q.answer;
              const isWrong = phase === "miss" && option === picked;
              return (
                <button
                  key={option}
                  type="button"
                  disabled={phase !== "ask"}
                  onClick={() => answer(option)}
                  className={cn(
                    "press min-h-12 rounded-xl px-4 py-2 text-left font-semibold",
                    isAnswer ? "bg-pine text-paper" : isWrong ? "bg-copper text-paper" : "surface-card",
                  )}
                >
                  {option}
                </button>
              );
            })}
          </div>
          {phase === "miss" ? (
            <p className="mt-3 text-sm text-pretty" role="status">
              <span className="font-semibold text-copper">{picked === null ? "Too slow. " : "The hydra bites. "}</span>
              {q.explain}
            </p>
          ) : null}
          {phase === "hit" ? (
            <p className="mt-3 text-sm font-semibold text-pine" role="status">
              Hit! {combo >= 3 ? "Combo damage." : "Keep the streak going for bigger hits."}
            </p>
          ) : null}
        </div>
      </div>

      <div className="pad-safe shrink-0 px-5 pt-3">
        <button
          type="button"
          disabled={phase === "ask" || hp <= 0 || lives <= 0}
          onClick={next}
          className="press h-12 w-full rounded-xl bg-copper font-semibold text-paper disabled:opacity-40"
        >
          {phase === "ask" ? "Answer to strike" : hp <= 0 ? "The hydra falls…" : lives <= 0 ? "Defeated…" : "Next strike"}
        </button>
      </div>
    </div>
  );
}

/** Three paper-cut heads. One drops for every third of HP lost. */
function Hydra({ heads, angry }: { heads: number; angry: boolean }) {
  const pos = [
    { x: 40, y: 30, r: -14 },
    { x: 100, y: 14, r: 0 },
    { x: 160, y: 30, r: 14 },
  ];
  return (
    <svg viewBox="0 0 200 128" className="h-32 w-52" role="img" aria-label={`The hydra has ${heads} head${heads === 1 ? "" : "s"} left`}>
      <ellipse cx="100" cy="118" rx="62" ry="8" className="fill-paper/10" />
      <path d="M50 120 Q100 70 150 120 Z" className="fill-pine" />
      {pos.map((p, i) => {
        const alive = i < heads;
        return (
          <g key={i} transform={`rotate(${p.r} ${p.x} ${p.y + 40})`} opacity={alive ? 1 : 0.18}>
            <path d={`M${p.x} ${p.y + 72} Q${p.x - 6} ${p.y + 46} ${p.x} ${p.y + 24}`} className="fill-none stroke-pine" strokeWidth="12" strokeLinecap="round" />
            <ellipse cx={p.x} cy={p.y + 18} rx="18" ry="15" className="fill-pine" />
            <path d={`M${p.x - 14} ${p.y + 6} L${p.x - 8} ${p.y - 4} L${p.x - 3} ${p.y + 5}`} className="fill-copper" />
            <path d={`M${p.x + 14} ${p.y + 6} L${p.x + 8} ${p.y - 4} L${p.x + 3} ${p.y + 5}`} className="fill-copper" />
            {alive ? (
              <>
                <circle cx={p.x - 6} cy={p.y + 16} r="3.5" className={angry ? "fill-copper" : "fill-paper"} />
                <circle cx={p.x + 6} cy={p.y + 16} r="3.5" className={angry ? "fill-copper" : "fill-paper"} />
                <path d={`M${p.x - 7} ${p.y + 25} Q${p.x} ${p.y + 29} ${p.x + 7} ${p.y + 25}`} className="fill-none stroke-paper" strokeWidth="2" strokeLinecap="round" />
              </>
            ) : (
              <>
                <path d={`M${p.x - 9} ${p.y + 13} l6 6 m0 -6 l-6 6 M${p.x + 3} ${p.y + 13} l6 6 m0 -6 l-6 6`} className="stroke-paper" strokeWidth="2" />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
