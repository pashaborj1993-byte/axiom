import { useState, type ComponentType } from "react";
import {
  Award,
  Brain,
  FlaskConical,
  Lock,
  Scan,
  SearchCheck,
  Star,
  Thermometer,
  Trophy,
  Wrench,
} from "lucide-react";
import { Companion } from "@/components/companion";
import { AttentionLab } from "@/components/labs/attention-lab";
import { GroundingLab } from "@/components/labs/grounding-lab";
import type { LabGameProps } from "@/components/labs/lab-kit";
import { NeuronLab } from "@/components/labs/neuron-lab";
import { PromptLab } from "@/components/labs/prompt-lab";
import { TemperatureLab } from "@/components/labs/temperature-lab";
import { tally, units } from "@/data/curriculum";
import {
  achievements,
  getLab,
  labKey,
  LABS,
  labStats,
  labUnlocked,
  rankFor,
  starsFor,
  type LabDef,
  type LabId,
} from "@/data/labs";
import { cn } from "@/lib/cn";
import { useProgress } from "@/lib/progress";
import { playComplete } from "@/lib/sound";

const GAMES: Record<LabId, ComponentType<LabGameProps>> = {
  neuron: NeuronLab,
  attention: AttentionLab,
  temperature: TemperatureLab,
  prompt: PromptLab,
  grounding: GroundingLab,
};

const ICONS: Record<LabId, typeof Brain> = {
  neuron: Brain,
  attention: Scan,
  temperature: Thermometer,
  prompt: Wrench,
  grounding: SearchCheck,
};

export function RankCard({ className }: { className?: string }) {
  const xp = useProgress((state) => state.xp);
  const rank = rankFor(xp);
  return (
    <div className={cn("rounded-2xl bg-ink p-4 text-paper", className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-widest text-copper uppercase">Rank {rank.level}</p>
          <p className="mt-0.5 font-serif text-2xl leading-tight">{rank.title}</p>
        </div>
        <Award className="size-9 shrink-0 text-copper" aria-hidden />
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-paper/15"
        role="progressbar"
        aria-label="Progress to the next rank"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(rank.progress * 100)}
      >
        <div className="h-full rounded-full bg-copper" style={{ width: `${rank.progress * 100}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-paper/70 tabular-nums">
        {rank.next ? `${rank.toNext} XP to ${rank.next}` : "Top rank. Keep the streak alive."}
      </p>
    </div>
  );
}

export function LabView({ onPlay }: { onPlay: (id: LabId) => void }) {
  const records = useProgress((state) => state.campaigns);
  const stats = labStats(records);
  return (
    <div className="px-4 pt-6 pb-10">
      <div className="flex items-end gap-3">
        <Companion mood="think" className="h-24 shrink-0" />
        <div className="min-w-0 pb-1">
          <h1 className="font-serif text-3xl">AI Lab</h1>
          <p className="mt-1 text-sm text-pretty text-muted">
            Lessons tell you how AI works. The lab lets you run it: train a neuron, steer attention, turn the
            temperature, build prompts, catch made-up claims.
          </p>
        </div>
      </div>

      <RankCard className="mt-5 lg:hidden" />

      <div className="mt-6 flex items-baseline justify-between">
        <h2 className="flex items-center gap-2 font-semibold">
          <FlaskConical className="size-4 text-pine" aria-hidden /> Experiments
        </h2>
        <p className="flex items-center gap-1 text-sm text-muted tabular-nums">
          <Star className="size-3.5 fill-copper text-copper" aria-hidden />
          {stats.stars}/{stats.maxStars}
        </p>
      </div>
      <ol className="mt-3 grid gap-3">
        {LABS.map((lab, i) => (
          <li key={lab.id}>
            <LabCard lab={lab} index={i} records={records} onPlay={onPlay} />
          </li>
        ))}
      </ol>

      <TrophyShelf />
    </div>
  );
}

function LabCard({
  lab,
  index,
  records,
  onPlay,
}: {
  lab: LabDef;
  index: number;
  records: Record<string, { accuracy: number } | undefined>;
  onPlay: (id: LabId) => void;
}) {
  const open = labUnlocked(lab.id, records);
  const best = records[labKey(lab.id)]?.accuracy;
  const stars = best === undefined ? 0 : starsFor(best, lab.passAt);
  const Icon = open ? ICONS[lab.id] : Lock;
  const prev = LABS[index - 1];
  return (
    <button
      type="button"
      disabled={!open}
      onClick={() => onPlay(lab.id)}
      className="surface-card press flex w-full items-start gap-3 rounded-2xl p-4 text-left disabled:opacity-60"
    >
      <span
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-xl",
          open ? "bg-pine-soft text-pine" : "bg-paper-deep text-muted",
        )}
      >
        <Icon className="size-6" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="font-semibold">{lab.title}</span>
          <span className="flex shrink-0 gap-0.5" aria-label={`${stars} of 3 stars`}>
            {[0, 1, 2].map((s) => (
              <Star
                key={s}
                className={cn("size-4", s < stars ? "fill-copper text-copper" : "text-line")}
                aria-hidden
              />
            ))}
          </span>
        </span>
        <span className="mt-0.5 block text-xs font-semibold tracking-wide text-copper uppercase">
          {lab.unit} · +{lab.rewardXp} XP
        </span>
        <span className="mt-1 block text-sm text-pretty text-muted">
          {open ? lab.blurb : `Clear “${prev?.title ?? ""}” with ${prev?.passAt ?? 70}% to open.`}
        </span>
        {best !== undefined ? (
          <span className="mt-1 block text-xs text-muted tabular-nums">Best {best}%</span>
        ) : null}
      </span>
    </button>
  );
}

function TrophyShelf() {
  const state = useProgress();
  const stats = labStats(state.campaigns);
  const course = tally({ crowns: state.crowns, placed: state.placed });
  const unitsMastered = units.filter((unit) =>
    unit.lessons.every((lesson) => (state.crowns[lesson.id] ?? 0) > 0 || state.placed[lesson.id]),
  ).length;
  const campaigns = Object.keys(state.campaigns).filter((key) => !key.startsWith("lab-")).length;
  const list = achievements({
    lessonsCleared: course.cleared,
    perfectLessons: state.perfectLessons,
    longestStreak: state.longestStreak,
    attempts: state.attemptCount,
    correct: state.correctCount,
    gems: state.gems,
    campaigns,
    labsPlayed: stats.played,
    labsCleared: stats.cleared,
    labStars: stats.stars,
    unitsMastered,
  });
  const earned = list.filter((item) => item.earned).length;
  return (
    <section className="mt-8" aria-labelledby="trophies">
      <div className="flex items-baseline justify-between">
        <h2 id="trophies" className="flex items-center gap-2 font-semibold">
          <Trophy className="size-4 text-copper" aria-hidden /> Trophies
        </h2>
        <p className="text-sm text-muted tabular-nums">
          {earned}/{list.length}
        </p>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {list.map((item) => (
          <li
            key={item.id}
            className={cn("rounded-2xl p-3", item.earned ? "bg-copper-soft" : "surface-card opacity-60")}
          >
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <Trophy
                className={cn("size-4 shrink-0", item.earned ? "fill-copper text-copper" : "text-muted")}
                aria-hidden
              />
              {item.title}
            </p>
            <p className="mt-0.5 text-xs text-pretty text-muted">{item.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Result = {
  score: number;
  xp: number;
  gems: number;
  passed: boolean;
  firstClear: boolean;
  best: number;
  streakLine: string;
  rankedUp: string | null;
};

export function LabSession({ id, onExit }: { id: LabId; onExit: () => void }) {
  const lab = getLab(id)!;
  const Game = GAMES[id];
  const [screen, setScreen] = useState<"brief" | "play" | "done">("brief");
  const [result, setResult] = useState<Result | null>(null);

  function finish(scores: number[]) {
    const score = scores.length === 0 ? 0 : scores.reduce((a, b) => a + b, 0) / scores.length;
    const before = rankFor(useProgress.getState().xp);
    const outcome = useProgress.getState().finishLab({
      key: labKey(id),
      score,
      rounds: scores.length,
      rewardXp: lab.rewardXp,
      rewardGems: lab.rewardGems,
      passAt: lab.passAt,
    });
    const after = rankFor(useProgress.getState().xp);
    setResult({
      score: outcome.score,
      xp: outcome.xp,
      gems: outcome.gems,
      passed: outcome.passed,
      firstClear: outcome.firstClear,
      best: outcome.best,
      streakLine: outcome.streakLine,
      rankedUp: after.level > before.level ? after.title : null,
    });
    setScreen("done");
    playComplete();
  }

  if (screen === "play") return <Game onExit={onExit} onFinish={finish} />;

  const Icon = ICONS[id];
  return (
    <div className="phone-screen mx-auto flex h-dvh w-full max-w-lg flex-col bg-paper">
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-6 text-center">
        {screen === "brief" ? (
          <>
            <span className="flex size-16 items-center justify-center rounded-2xl bg-pine-soft text-pine">
              <Icon className="size-8" aria-hidden />
            </span>
            <p className="mt-4 text-xs font-semibold tracking-widest text-copper uppercase">
              Lab · {lab.unit}
            </p>
            <h1 className="mt-2 font-serif text-4xl">{lab.title}</h1>
            <p className="mt-3 max-w-sm text-pretty text-muted">{lab.blurb}</p>
            <p className="mt-4 max-w-sm rounded-2xl bg-surface p-4 text-sm text-pretty">
              <span className="font-semibold">The idea: </span>
              {lab.teaches}
            </p>
            <p className="mt-4 text-sm text-muted">
              Score {lab.passAt}% to clear. 85% for two stars, a perfect run for three. No hearts at stake.
            </p>
          </>
        ) : result ? (
          <>
            <Companion mood={result.passed ? "cheer" : "oops"} className="h-36" />
            <p className="mt-2 text-xs font-semibold tracking-widest text-muted uppercase">
              Score {result.score}% · best {result.best}%
            </p>
            <h1 className="mt-4 font-serif text-4xl">
              {result.passed ? (result.firstClear ? "Lab cleared" : "Nice run") : "Almost"}
            </h1>
            <div className="mt-3 flex gap-1" aria-label={`${starsFor(result.score, lab.passAt)} of 3 stars`}>
              {[0, 1, 2].map((s) => (
                <Star
                  key={s}
                  className={cn(
                    "size-8",
                    s < starsFor(result.score, lab.passAt) ? "fill-copper text-copper" : "text-line",
                  )}
                  aria-hidden
                />
              ))}
            </div>
            <p className="mt-3 max-w-sm text-pretty text-muted">
              {result.passed
                ? lab.teaches
                : `You need ${lab.passAt}% to clear it and open the next lab. Replays still earn XP.`}
            </p>
            <p className="mt-6 font-serif text-3xl text-pine tabular-nums">+{result.xp} XP</p>
            {result.gems ? (
              <p className="mt-1 text-sm font-semibold text-copper tabular-nums">+{result.gems} gems</p>
            ) : null}
            {result.rankedUp ? (
              <p className="mt-3 rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-paper">
                New rank: {result.rankedUp}
              </p>
            ) : null}
            <p className="mt-2 text-sm">{result.streakLine}</p>
          </>
        ) : null}
      </div>
      <div className="pad-safe grid shrink-0 gap-2 px-5 pt-3">
        {screen === "brief" ? (
          <>
            <button
              type="button"
              onClick={() => setScreen("play")}
              className="press h-12 w-full rounded-xl bg-pine font-semibold text-paper"
            >
              Start the lab
            </button>
            <button type="button" onClick={onExit} className="press h-11 w-full rounded-xl font-semibold text-muted">
              Not now
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onExit}
              className="press h-12 w-full rounded-xl bg-pine font-semibold text-paper"
            >
              Continue
            </button>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setScreen("play");
              }}
              className="press h-11 w-full rounded-xl font-semibold text-muted"
            >
              Play again
            </button>
          </>
        )}
      </div>
    </div>
  );
}
