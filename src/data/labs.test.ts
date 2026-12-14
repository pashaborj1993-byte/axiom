import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { campaignAllowed } from "./campaigns.ts";
import {
  accuracy,
  achievements,
  BOSS,
  BOSS_KEY,
  bossDamage,
  bossDeck,
  bossScore,
  bossUnlocked,
  DAILY_KEY,
  dailyLab,
  ATTENTION_ROUNDS,
  cleanWord,
  goalMet,
  gradientStep,
  GROUNDING_ROUNDS,
  labKey,
  labStats,
  labUnlocked,
  LABS,
  logLoss,
  neuronRoundScore,
  NEURON_ROUNDS,
  PROMPT_ROUNDS,
  rankFor,
  RANKS,
  sampleWord,
  scoreGrounding,
  scorePrompt,
  softmax,
  starsFor,
  TEMPERATURE_RANGE,
  TEMPERATURE_ROUNDS,
} from "./labs.ts";

describe("lab contract", () => {
  it("gives every lab a unique id the server accepts", () => {
    const ids = LABS.map((lab) => lab.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const lab of LABS) assert.ok(campaignAllowed(labKey(lab.id)), lab.id);
    assert.equal(campaignAllowed("lab-unknown"), false);
  });

  it("opens labs in order", () => {
    assert.equal(labUnlocked("neuron", {}), true);
    assert.equal(labUnlocked("attention", {}), false);
    assert.equal(labUnlocked("attention", { [labKey("neuron")]: { accuracy: 50 } }), false);
    assert.equal(labUnlocked("attention", { [labKey("neuron")]: { accuracy: 80 } }), true);
  });

  it("counts stars", () => {
    assert.equal(starsFor(69, 70), 0);
    assert.equal(starsFor(70, 70), 1);
    assert.equal(starsFor(90, 70), 2);
    assert.equal(starsFor(100, 70), 3);
    const stats = labStats({ [labKey("neuron")]: { accuracy: 100 }, [labKey("attention")]: { accuracy: 40 } });
    assert.deepEqual([stats.played, stats.cleared, stats.stars], [2, 1, 3]);
  });
});

describe("ranks and achievements", () => {
  it("climbs ranks with XP", () => {
    assert.equal(rankFor(0).title, RANKS[0].title);
    assert.equal(rankFor(150).level, 2);
    assert.equal(rankFor(99999).next, null);
    assert.equal(rankFor(99999).progress, 1);
  });

  it("earns nothing on a fresh account", () => {
    const list = achievements({
      lessonsCleared: 0,
      perfectLessons: 0,
      longestStreak: 0,
      attempts: 0,
      correct: 0,
      gems: 0,
      campaigns: 0,
      labsPlayed: 0,
      labsCleared: 0,
      labStars: 0,
      unitsMastered: 0,
    });
    assert.ok(list.every((item) => !item.earned));
    assert.equal(new Set(list.map((item) => item.id)).size, list.length);
  });
});

describe("neuron lab", () => {
  for (const round of NEURON_ROUNDS) {
    it(`${round.id}: gradient descent learns and the holdout is honest`, () => {
      let w = round.start;
      const before = logLoss(w, round.train);
      for (let i = 0; i < 400; i++) w = gradientStep(w, round.train, 0.1);
      assert.ok(logLoss(w, round.train) < before, "loss should fall");
      assert.ok(accuracy(w, round.train) >= 80, `train ${accuracy(w, round.train)}`);
      assert.ok(accuracy(w, round.test) >= 70, `test ${accuracy(w, round.test)}`);
      assert.ok(accuracy(round.start, round.test) < 70, "the start should not already pass");
      assert.equal(neuronRoundScore(accuracy(round.target, round.test)), 100, "full marks must be reachable by hand");
    });
  }
});

describe("attention lab", () => {
  const expected = [
    ["it", "trophy"],
    ["it", "suitcase"],
    ["bank", "river"],
    ["she", "Maya"],
    ["are", "keys"],
    ["it", "cup"],
  ];
  it("points at the intended words", () => {
    assert.equal(ATTENTION_ROUNDS.length, expected.length);
    ATTENTION_ROUNDS.forEach((round, i) => {
      assert.equal(cleanWord(round.words[round.focus]!), expected[i]![0]);
      assert.equal(cleanWord(round.words[round.answer]!), expected[i]![1]);
      assert.notEqual(round.focus, round.answer);
    });
  });
});

describe("temperature lab", () => {
  it("makes probabilities that sum to one", () => {
    const probs = softmax(TEMPERATURE_ROUNDS[0]!.candidates, 0.7);
    const sum = probs.reduce((a, b) => a + b.p, 0);
    assert.ok(Math.abs(sum - 1) < 1e-9);
    assert.equal(sampleWord(probs, 0), probs[0]!.word);
    assert.equal(sampleWord(probs, 0.999999), probs[probs.length - 1]!.word);
  });

  it("lets every goal be reached on the dial, and fail at 1.0 or elsewhere", () => {
    for (const round of TEMPERATURE_ROUNDS) {
      let reachable = false;
      let failable = false;
      for (let t = TEMPERATURE_RANGE.min; t <= TEMPERATURE_RANGE.max + 1e-9; t += TEMPERATURE_RANGE.step) {
        const met = goalMet(round.goal, softmax(round.candidates, t));
        reachable ||= met;
        failable ||= !met;
      }
      assert.ok(reachable, round.ask);
      assert.equal(goalMet(round.goal, softmax(round.candidates, round.start)), false, round.ask);
      assert.ok(failable, round.ask);
    }
  });
});

describe("prompt lab", () => {
  for (const round of PROMPT_ROUNDS) {
    it(`${round.id}: needed cards score 100, traps cost`, () => {
      const ids = new Set(round.cards.map((card) => card.id));
      assert.equal(ids.size, round.cards.length);
      for (const id of round.needed) assert.ok(ids.has(id), id);
      assert.equal(scorePrompt(round, round.needed), 100);
      const trap = round.cards.find((card) => card.tag === "trap")!;
      assert.ok(scorePrompt(round, [...round.needed, trap.id]) < 70);
      assert.equal(scorePrompt(round, []), 0);
    });
  }
});

describe("grounding lab", () => {
  for (const [i, round] of GROUNDING_ROUNDS.entries()) {
    it(`round ${i + 1}: perfect flags score 100`, () => {
      const flags = round.claims.flatMap((claim, j) => (claim.supported ? [] : [j]));
      assert.ok(flags.length > 0 && flags.length < round.claims.length);
      assert.equal(scoreGrounding(round, flags), 100);
      assert.equal(scoreGrounding(round, []), Math.round(((round.claims.length - flags.length) / round.claims.length) * 100));
    });
  }
});

describe("daily lab and boss", () => {
  it("picks a daily lab among open labs, stable for a date", () => {
    assert.equal(dailyLab("2026-12-14", {}), "neuron");
    const all = Object.fromEntries(LABS.map((lab) => [labKey(lab.id), { accuracy: 100 }]));
    const a = dailyLab("2026-12-15", all);
    assert.equal(dailyLab("2026-12-15", all), a);
    const seen = new Set(Array.from({ length: 30 }, (_, i) => dailyLab(`2027-01-${String(i + 1).padStart(2, "0")}`, all)));
    assert.ok(seen.size >= 3, "the daily lab should rotate");
    assert.ok(campaignAllowed(DAILY_KEY) && campaignAllowed(BOSS_KEY));
  });

  it("opens the boss only after every lab is cleared", () => {
    assert.equal(bossUnlocked({}), false);
    const all = Object.fromEntries(LABS.map((lab) => [labKey(lab.id), { accuracy: lab.passAt }]));
    assert.equal(bossUnlocked(all), true);
  });

  it("builds a valid, varied boss deck with enough questions to win", () => {
    const deck = bossDeck(42);
    assert.ok(deck.length >= BOSS.hp / 10 + BOSS.lives);
    assert.equal(new Set(deck.map((q) => q.id)).size, deck.length);
    for (const q of deck) {
      assert.ok(q.options.includes(q.answer), q.id);
      assert.equal(new Set(q.options).size, q.options.length, q.id);
    }
    assert.notDeepEqual(bossDeck(1).map((q) => q.id), bossDeck(2).map((q) => q.id));
  });

  it("scores wins and losses", () => {
    assert.equal(bossScore(true, 3, 0), 100);
    assert.equal(bossScore(true, 0, 0), 70);
    assert.ok(bossScore(false, 0, 10) < 70);
    assert.equal(bossDamage(0), 10);
    assert.equal(bossDamage(5), 20);
  });
});
