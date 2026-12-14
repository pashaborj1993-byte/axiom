import { useState, type ComponentType } from "react";
import {
  Award,
  Brain,
  CalendarDays,
  Skull,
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
import { Confetti } from "@/components/confetti";
import { BossBattle, type BossOutcome } from "@/components/labs/boss-battle";
import { AttentionLab } from "@/components/labs/attention-lab";
import { GroundingLab } from "@/components/labs/grounding-lab";
import type { LabGameProps } from "@/components/labs/lab-kit";
import { NeuronLab } from "@/components/labs/neuron-lab";
import { PromptLab } from "@/components/labs/prompt-lab";
import { TemperatureLab } from "@/components/labs/temperature-lab";
import { tally, units } from "@/data/curriculum";
import {
  achievements,
  BOSS,
  BOSS_KEY,
  bossScore,
  bossUnlocked,
  DAILY_BONUS,
  DAILY_KEY,
  dailyLab,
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
import { localDateKey } from "@/lib/format";
import { useProgress } from "@/lib/progress";
import { buzz, playComplete, playFanfare } from "@/lib/sound";

export type LabPick = LabId | "boss";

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

export function LabView({ onPlay }: { onPlay: (id: LabPick) => void }) {
  const records = useProgress((state) => state.campaigns);
  const stats = labStats(records);
  const today = localDateKey();
  const daily = getLab(dailyLab(today, records))!;
  const dailyDone = records[DAILY_KEY]?.at === today;
  const DailyIcon = ICONS[daily.id];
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

      <button
        type="button"
        onClick={() => onPlay(daily.id)}
        disabled={dailyDone}
        className="press mt-4 flex w-full items-center gap-3 rounded-2xl bg-copper-soft p-4 text-left"
      >
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-copper text-paper">
          <CalendarDays className="size-6" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold tracking-widest text-copper uppercase">Daily lab</span>
          <span className="mt-0.5 flex items-center gap-1.5 font-semibold">
            {dailyDone ? (
              "Cleared for today"
            ) : (
              <>
                <DailyIcon className="size-4 shrink-0 text-pine" aria-hidden /> {daily.title}
              </>
            )}
          </span>
          <span className="mt-0.5 block text-sm text-pretty text-muted">
            {dailyDone
              ? "Bonus collected. A new daily lab opens tomorrow."
              : `Clear it today for +${DAILY_BONUS.xp} bonus XP and +${DAILY_BONUS.gems} gems.`}
          </span>
        </span>
      </button>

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

      <BossCard records={records} onPlay={() => onPlay("boss")} />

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

function BossCard({
  records,
  onPlay,
}: {
  records: Record<string, { accuracy: number } | undefined>;
  onPlay: () => void;
}) {
  const open = bossUnlocked(records);
  const best = records[BOSS_KEY]?.accuracy;
  const beaten = best !== undefined && best >= BOSS.passAt;
  return (
    <button
      type="button"
      disabled={!open}
      onClick={onPlay}
      className="press mt-4 flex w-full items-center gap-3 rounded-2xl bg-ink p-4 text-left text-paper disabled:opacity-70"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-copper text-paper">
        {open ? <Skull className="size-6" aria-hidden /> : <Lock className="size-6" aria-hidden />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold tracking-widest text-copper uppercase">
          Boss · +{BOSS.rewardXp} XP
        </span>
        <span className="mt-0.5 block font-serif text-xl">{BOSS.name}</span>
        <span className="mt-0.5 block text-sm text-pretty text-paper/75">
          {open
            ? beaten
              ? `Defeated. Best ${best}%. Fight again for a cleaner win.`
              : "Rapid-fire questions from every lab, 15 seconds each, three lives. Combos hit harder."
            : "Clear all five labs to face it."}
        </span>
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
    bossBeaten: (state.campaigns[BOSS_KEY]?.accuracy ?? 0) >= BOSS.passAt,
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
  daily: boolean;
  bossWon?: boolean;
};

type SessionMeta = {
  key: string;
  title: string;
  kicker: string;
  blurb: string;
  teaches: string;
  rewardXp: number;
  rewardGems: number;
  passAt: number;
  Icon: typeof Brain;
};

function metaFor(id: LabPick): SessionMeta {
  if (id === "boss") {
    return {
      key: BOSS_KEY,
      title: BOSS.name,
      kicker: "Boss battle",
      blurb: "It mixes truth with confident nonsense. Every right answer is a strike. Every miss or timeout costs a life.",
      teaches: "Everything from the labs, at speed: odds, attention, training, prompts and grounding.",
      rewardXp: BOSS.rewardXp,
      rewardGems: BOSS.rewardGems,
      passAt: BOSS.passAt,
      Icon: Skull,
    };
  }
  const lab = getLab(id)!;
  return {
    key: labKey(id),
    title: lab.title,
    kicker: `Lab · ${lab.unit}`,
    blurb: lab.blurb,
    teaches: lab.teaches,
    rewardXp: lab.rewardXp,
    rewardGems: lab.rewardGems,
    passAt: lab.passAt,
    Icon: ICONS[id],
  };
}

export function LabSession({ id, onExit }: { id: LabPick; onExit: () => void }) {
  const meta = metaFor(id);
  const [screen, setScreen] = useState<"brief" | "play" | "done">("brief");
  const [result, setResult] = useState<Result | null>(null);
  const [round, setRound] = useState(0);

  function settle(score: number, rounds: number, bossWon?: boolean) {
    const state = useProgress.getState();
    const today = localDateKey();
    const isDaily = id !== "boss" && dailyLab(today, state.campaigns) === id;
    const before = rankFor(state.xp);
    const outcome = state.finishLab({
      key: meta.key,
      score,
      rounds,
      rewardXp: meta.rewardXp,
      rewardGems: meta.rewardGems,
      passAt: meta.passAt,
    });
    const daily =
      isDaily && outcome.passed
        ? useProgress.getState().claimDailyLab({ key: DAILY_KEY, xp: DAILY_BONUS.xp, gems: DAILY_BONUS.gems })
        : false;
    const after = rankFor(useProgress.getState().xp);
    const rankedUp = after.level > before.level ? after.title : null;
    setResult({
      score: outcome.score,
      xp: outcome.xp + (daily ? DAILY_BONUS.xp : 0),
      gems: outcome.gems + (daily ? DAILY_BONUS.gems : 0),
      passed: outcome.passed,
      firstClear: outcome.firstClear,
      best: outcome.best,
      streakLine: outcome.streakLine,
      rankedUp,
      daily,
      bossWon,
    });
    setScreen("done");
    if (outcome.passed || rankedUp) {
      playFanfare();
      buzz([30, 60, 30, 60, 80]);
    } else {
      playComplete();
    }
  }

  function finishLab(scores: number[]) {
    const score = scores.length === 0 ? 0 : scores.reduce((a, b) => a + b, 0) / scores.length;
    settle(score, scores.length);
  }

  function finishBoss(outcome: BossOutcome) {
    settle(bossScore(outcome.won, outcome.livesLeft, outcome.hpLeft), outcome.answered, outcome.won);
  }

  if (screen === "play") {
    if (id === "boss") return <BossBattle key={round} onExit={onExit} onFinish={finishBoss} />;
    const Game = GAMES[id];
    return <Game key={round} onExit={onExit} onFinish={finishLab} />;
  }

  const Icon = meta.Icon;
  const stars = result ? starsFor(result.score, meta.passAt) : 0;
  const heading = result
    ? result.bossWon !== undefined
      ? result.bossWon
        ? "Hydra defeated"
        : "The hydra survives"
      : result.passed
        ? result.firstClear
          ? "Lab cleared"
          : "Nice run"
        : "Almost"
    : "";
  return (
    <div className="phone-screen mx-auto flex h-dvh w-full max-w-lg flex-col bg-paper">
      {screen === "done" && result && (result.passed || result.rankedUp) ? <Confetti seed={result.score + result.xp} /> : null}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-6 text-center">
        {screen === "brief" ? (
          <>
            <span
              className={cn(
                "flex size-16 items-center justify-center rounded-2xl",
                id === "boss" ? "bg-ink text-copper" : "bg-pine-soft text-pine",
              )}
            >
              <Icon className="size-8" aria-hidden />
            </span>
            <p className="mt-4 text-xs font-semibold tracking-widest text-copper uppercase">{meta.kicker}</p>
            <h1 className="mt-2 font-serif text-4xl text-balance">{meta.title}</h1>
            <p className="mt-3 max-w-sm text-pretty text-muted">{meta.blurb}</p>
            <p className="mt-4 max-w-sm rounded-2xl bg-surface p-4 text-sm text-pretty">
              <span className="font-semibold">{id === "boss" ? "Tests: " : "The idea: "}</span>
              {meta.teaches}
            </p>
            <p className="mt-4 text-sm text-muted">
              {id === "boss"
                ? "Win to clear. Keep all three lives for three stars. No hearts at stake."
                : `Score ${meta.passAt}% to clear. 85% for two stars, a perfect run for three. No hearts at stake.`}
            </p>
          </>
        ) : result ? (
          <>
            <Companion mood={result.passed ? "cheer" : "oops"} className="h-36" />
            <p className="mt-2 text-xs font-semibold tracking-widest text-muted uppercase">
              Score {result.score}% · best {result.best}%
            </p>
            <h1 className="mt-4 font-serif text-4xl">{heading}</h1>
            <div className="mt-3 flex gap-1" aria-label={`${stars} of 3 stars`}>
              {[0, 1, 2].map((s) => (
                <Star
                  key={s}
                  className={cn("star-pop size-8", s < stars ? "fill-copper text-copper" : "text-line")}
                  style={{ animationDelay: `${0.15 + s * 0.18}s` }}
                  aria-hidden
                />
              ))}
            </div>
            <p className="mt-3 max-w-sm text-pretty text-muted">
              {result.passed
                ? meta.teaches
                : id === "boss"
                  ? "Its heads grow back. Replay a lab to sharpen up, then try again."
                  : `You need ${meta.passAt}% to clear it and open the next lab. Replays still earn XP.`}
            </p>
            <p className="mt-6 font-serif text-3xl text-pine tabular-nums">+{result.xp} XP</p>
            {result.gems ? (
              <p className="mt-1 text-sm font-semibold text-copper tabular-nums">+{result.gems} gems</p>
            ) : null}
            {result.daily ? (
              <p className="mt-2 text-sm font-semibold text-copper">Daily lab bonus included</p>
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
              className={cn(
                "press h-12 w-full rounded-xl font-semibold text-paper",
                id === "boss" ? "bg-copper" : "bg-pine",
              )}
            >
              {id === "boss" ? "Fight" : "Start the lab"}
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
                setRound((r) => r + 1);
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
