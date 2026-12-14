/**
 * The AI Lab: hands-on mini-games that let a learner poke at the mechanism a
 * lesson describes. Everything here is pure data and math so it can be tested
 * without a browser.
 */

export type LabId = "neuron" | "attention" | "temperature" | "prompt" | "grounding";

export type LabDef = {
  id: LabId;
  title: string;
  unit: string;
  blurb: string;
  teaches: string;
  rewardXp: number;
  rewardGems: number;
  passAt: number;
};

export const LABS: LabDef[] = [
  {
    id: "neuron",
    title: "Train a neuron",
    unit: "Learning",
    blurb: "Turn two weights and a bias until one neuron sorts spam from mail. Then meet the holdout set.",
    teaches: "Training is nudging weights to lower a loss. The score that counts is on data the model never saw.",
    rewardXp: 40,
    rewardGems: 20,
    passAt: 70,
  },
  {
    id: "attention",
    title: "Attention spotlight",
    unit: "Networks",
    blurb: "Tap the word a highlighted word needs most. That is the job attention does, thousands of times per layer.",
    teaches: "Attention lets each token pull meaning from the other tokens that matter for it.",
    rewardXp: 40,
    rewardGems: 20,
    passAt: 70,
  },
  {
    id: "temperature",
    title: "Temperature dial",
    unit: "Language",
    blurb: "A model gives every next word a chance. Turn the dial and hit each target shape.",
    teaches: "Temperature reshapes the odds the model already has. It adds no knowledge.",
    rewardXp: 45,
    rewardGems: 25,
    passAt: 70,
  },
  {
    id: "prompt",
    title: "Prompt workshop",
    unit: "Craft",
    blurb: "Build a prompt from cards. Keep the ones that make a spec, drop the ones that invite trouble.",
    teaches: "A good prompt is a spec: the task, the material, the format, and a check.",
    rewardXp: 50,
    rewardGems: 25,
    passAt: 70,
  },
  {
    id: "grounding",
    title: "Fact or fiction",
    unit: "Judgment",
    blurb: "An assistant answered from a source. Flag every claim the source does not back.",
    teaches: "Fluent is not the same as supported. Check each claim against the material.",
    rewardXp: 50,
    rewardGems: 30,
    passAt: 70,
  },
];

export const LAB_PREFIX = "lab-";

export function labKey(id: LabId) {
  return `${LAB_PREFIX}${id}`;
}

export function isLabKey(key: string) {
  return key === "lab-daily" || key === "lab-boss" || LABS.some((lab) => labKey(lab.id) === key);
}

export function getLab(id: string) {
  return LABS.find((lab) => lab.id === id);
}

export function starsFor(score: number, passAt: number) {
  if (score >= 100) return 3;
  if (score >= 85) return 2;
  if (score >= passAt) return 1;
  return 0;
}

type Records = Record<string, { accuracy: number } | undefined>;

/** A lab opens once the lab before it has been cleared. The first is always open. */
export function labUnlocked(id: LabId, records: Records) {
  const index = LABS.findIndex((lab) => lab.id === id);
  if (index <= 0) return index === 0;
  const prev = LABS[index - 1]!;
  const best = records[labKey(prev.id)]?.accuracy ?? -1;
  return best >= prev.passAt;
}

export function labStats(records: Records) {
  let played = 0;
  let cleared = 0;
  let stars = 0;
  for (const lab of LABS) {
    const rec = records[labKey(lab.id)];
    if (!rec) continue;
    played += 1;
    if (rec.accuracy >= lab.passAt) cleared += 1;
    stars += starsFor(rec.accuracy, lab.passAt);
  }
  return { played, cleared, stars, total: LABS.length, maxStars: LABS.length * 3 };
}

/* ------------------------------------------------------------------ */
/* Ranks                                                               */
/* ------------------------------------------------------------------ */

export const RANKS = [
  { xp: 0, title: "Curious" },
  { xp: 100, title: "Token taster" },
  { xp: 300, title: "Pattern spotter" },
  { xp: 700, title: "Prompt smith" },
  { xp: 1200, title: "Model whisperer" },
  { xp: 2000, title: "Eval keeper" },
  { xp: 3200, title: "Frontier scout" },
  { xp: 5000, title: "Axiom sage" },
] as const;

export function rankFor(xp: number) {
  let index = 0;
  for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i]!.xp) index = i;
  const current = RANKS[index]!;
  const next = RANKS[index + 1];
  const span = next ? next.xp - current.xp : 1;
  const progress = next ? Math.min(1, (xp - current.xp) / span) : 1;
  return {
    level: index + 1,
    title: current.title,
    next: next?.title ?? null,
    toNext: next ? next.xp - xp : 0,
    progress,
  };
}

/* ------------------------------------------------------------------ */
/* Achievements                                                        */
/* ------------------------------------------------------------------ */

export type AchievementInput = {
  lessonsCleared: number;
  perfectLessons: number;
  longestStreak: number;
  attempts: number;
  correct: number;
  gems: number;
  campaigns: number;
  labsPlayed: number;
  labsCleared: number;
  labStars: number;
  unitsMastered: number;
  bossBeaten?: boolean;
};

export type Achievement = { id: string; title: string; detail: string; earned: boolean };

export function achievements(input: AchievementInput): Achievement[] {
  const accuracy = input.attempts === 0 ? 0 : (input.correct / input.attempts) * 100;
  return [
    { id: "first-step", title: "First step", detail: "Clear a lesson.", earned: input.lessonsCleared >= 1 },
    { id: "lab-rat", title: "Lab rat", detail: "Play a lab.", earned: input.labsPlayed >= 1 },
    { id: "clean-run", title: "Clean run", detail: "Finish five lessons without a miss.", earned: input.perfectLessons >= 5 },
    { id: "week", title: "Seven days", detail: "Reach a 7-day streak.", earned: input.longestStreak >= 7 },
    {
      id: "sharp",
      title: "Sharp eye",
      detail: "Hold 90% accuracy over 50 answers.",
      earned: input.attempts >= 50 && accuracy >= 90,
    },
    { id: "mastery", title: "Unit master", detail: "Clear every lesson in a unit.", earned: input.unitsMastered >= 1 },
    { id: "explorer", title: "Side quests", detail: "Finish five campaigns.", earned: input.campaigns >= 5 },
    { id: "hoard", title: "Gem hoard", detail: "Hold 500 gems.", earned: input.gems >= 500 },
    { id: "scientist", title: "Lab scientist", detail: "Clear all five labs.", earned: input.labsCleared >= LABS.length },
    { id: "slayer", title: "Hydra slayer", detail: "Defeat the lab boss.", earned: Boolean(input.bossBeaten) },
    {
      id: "all-stars",
      title: "All stars",
      detail: "Earn every star in the lab.",
      earned: input.labStars >= LABS.length * 3,
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Lab 1: train a neuron                                               */
/* ------------------------------------------------------------------ */

export type Point = { x: number; y: number; label: 0 | 1 };
export type Weights = { w1: number; w2: number; b: number };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Points on a 0..10 grid. Class 1 sits mostly above a hidden line, with a
 * little noise so the holdout score is honest rather than perfect.
 */
export function makePoints(seed: number, count: number, hidden: Weights, noise = 0.08): Point[] {
  const next = rng(seed);
  const points: Point[] = [];
  while (points.length < count) {
    const x = Math.round(next() * 100) / 10;
    const y = Math.round(next() * 100) / 10;
    const z = hidden.w1 * x + hidden.w2 * y + hidden.b;
    if (Math.abs(z) < 0.6) continue;
    let label: 0 | 1 = z > 0 ? 1 : 0;
    if (next() < noise) label = label === 1 ? 0 : 1;
    points.push({ x, y, label });
  }
  return points;
}

/** Fresh data is noisy, so 85% on the holdout counts as a full-marks round. */
export function neuronRoundScore(testAccuracy: number) {
  return testAccuracy >= 85 ? 100 : testAccuracy;
}

export function predict(w: Weights, p: { x: number; y: number }) {
  return w.w1 * p.x + w.w2 * p.y + w.b > 0 ? 1 : 0;
}

export function accuracy(w: Weights, points: Point[]) {
  if (points.length === 0) return 0;
  const right = points.filter((p) => predict(w, p) === p.label).length;
  return Math.round((right / points.length) * 100);
}

function sigmoid(z: number) {
  return 1 / (1 + Math.exp(-z));
}

/** Mean log loss, the number gradient descent pushes down. */
export function logLoss(w: Weights, points: Point[]) {
  if (points.length === 0) return 0;
  let total = 0;
  for (const p of points) {
    const q = Math.min(1 - 1e-6, Math.max(1e-6, sigmoid(w.w1 * p.x + w.w2 * p.y + w.b)));
    total += p.label === 1 ? -Math.log(q) : -Math.log(1 - q);
  }
  return total / points.length;
}

/** One step of gradient descent on the log loss. */
export function gradientStep(w: Weights, points: Point[], rate = 0.05): Weights {
  let g1 = 0;
  let g2 = 0;
  let gb = 0;
  for (const p of points) {
    const err = sigmoid(w.w1 * p.x + w.w2 * p.y + w.b) - p.label;
    g1 += err * p.x;
    g2 += err * p.y;
    gb += err;
  }
  const n = Math.max(1, points.length);
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  return {
    w1: clamp(round2(w.w1 - (rate * g1) / n), -2, 2),
    w2: clamp(round2(w.w2 - (rate * g2) / n), -2, 2),
    b: clamp(round2(w.b - (rate * 40 * gb) / n), -12, 12),
  };
}

function round2(v: number) {
  return Math.round(v * 100) / 100;
}

export type NeuronRound = {
  id: string;
  title: string;
  story: string;
  xLabel: string;
  yLabel: string;
  yes: string;
  no: string;
  train: Point[];
  test: Point[];
  start: Weights;
  /** Weights that score full marks, kept for tests. */
  target: Weights;
};

const SPAM_LINE: Weights = { w1: 1, w2: 1, b: -10 };
const FRUIT_LINE: Weights = { w1: 1.2, w2: -1, b: -1.5 };

export const NEURON_ROUNDS: NeuronRound[] = [
  {
    id: "spam",
    title: "Spam filter",
    story: "Each dot is an email. Right means more links, up means more shouting in capitals. Copper dots are spam.",
    xLabel: "links",
    yLabel: "CAPS words",
    yes: "spam",
    no: "mail",
    train: makePoints(11, 36, SPAM_LINE),
    test: makePoints(97, 24, SPAM_LINE),
    start: { w1: 0.2, w2: -0.4, b: 0 },
    target: SPAM_LINE,
  },
  {
    id: "fruit",
    title: "Ripe or not",
    story: "Each dot is a mango. Right means sweeter, up means firmer. Copper dots are ripe: sweet and soft.",
    xLabel: "sweetness",
    yLabel: "firmness",
    yes: "ripe",
    no: "not yet",
    train: makePoints(23, 36, FRUIT_LINE),
    test: makePoints(71, 24, FRUIT_LINE),
    start: { w1: -0.5, w2: 0.5, b: 0 },
    target: FRUIT_LINE,
  },
];

/* ------------------------------------------------------------------ */
/* Lab 2: attention spotlight                                          */
/* ------------------------------------------------------------------ */

export type AttentionRound = {
  words: string[];
  /** Index of the word asking the question. */
  focus: number;
  /** Index of the word it most needs. */
  answer: number;
  explain: string;
};

function sentence(text: string, focus: number, answer: number, explain: string): AttentionRound {
  return { words: text.split(" "), focus, answer, explain };
}

export const ATTENTION_ROUNDS: AttentionRound[] = [
  sentence(
    "The trophy did not fit in the suitcase because it was too big.",
    9,
    1,
    "Something too big fails to fit, so “it” is the trophy.",
  ),
  sentence(
    "The trophy did not fit in the suitcase because it was too small.",
    9,
    7,
    "Change one word and the answer flips: a suitcase that is too small. Attention has to read the whole sentence.",
  ),
  sentence(
    "We sat on the bank of the river and watched the boats.",
    4,
    7,
    "“Bank” has two meanings. “River” tells the model which one, so its vector shifts toward the shore, not money.",
  ),
  sentence(
    "Maya gave Leo her old laptop because she bought a new one.",
    7,
    0,
    "The one who bought a new laptop is the one giving the old one away: Maya.",
  ),
  sentence(
    "The keys to the old cabinet are on the table.",
    6,
    1,
    "The verb agrees with “keys”, not “cabinet”. Attention links words across the gap.",
  ),
  sentence(
    "I poured water from the bottle into the cup until it was full.",
    10,
    8,
    "You pour until the thing receiving the water is full: the cup.",
  ),
];

export function cleanWord(word: string) {
  return word.replace(/[.,!?;:]+$/u, "");
}

/* ------------------------------------------------------------------ */
/* Lab 3: temperature                                                  */
/* ------------------------------------------------------------------ */

export type Candidate = { word: string; logit: number };

export type TemperatureGoal =
  | { kind: "top-at-least"; value: number }
  | { kind: "word-at-least"; word: string; value: number }
  | { kind: "max-at-most"; value: number }
  | { kind: "word-between"; word: string; low: number; high: number };

export type TemperatureRound = {
  prompt: string;
  candidates: Candidate[];
  goal: TemperatureGoal;
  /** Where the dial starts. Always off target. */
  start: number;
  ask: string;
  explain: string;
};

export function softmax(candidates: Candidate[], temperature: number) {
  const t = Math.max(0.05, temperature);
  const scaled = candidates.map((c) => c.logit / t);
  const max = Math.max(...scaled);
  const exps = scaled.map((v) => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return candidates.map((c, i) => ({ word: c.word, p: exps[i]! / sum }));
}

export function goalMet(goal: TemperatureGoal, probs: { word: string; p: number }[]) {
  const top = Math.max(...probs.map((x) => x.p));
  const of = (word: string) => probs.find((x) => x.word === word)?.p ?? 0;
  switch (goal.kind) {
    case "top-at-least":
      return top >= goal.value;
    case "word-at-least":
      return of(goal.word) >= goal.value;
    case "max-at-most":
      return top <= goal.value;
    case "word-between":
      return of(goal.word) >= goal.low && of(goal.word) <= goal.high;
  }
}

/** Draw one word, given a number in 0..1. */
export function sampleWord(probs: { word: string; p: number }[], roll: number) {
  let acc = 0;
  for (const item of probs) {
    acc += item.p;
    if (roll < acc) return item.word;
  }
  return probs[probs.length - 1]?.word ?? "";
}

const STORY: Candidate[] = [
  { word: "princess", logit: 3.0 },
  { word: "dragon", logit: 2.2 },
  { word: "king", logit: 2.0 },
  { word: "robot", logit: 0.8 },
  { word: "spoon", logit: -0.6 },
];

const FACT: Candidate[] = [
  { word: "Paris", logit: 6.0 },
  { word: "Lyon", logit: 2.5 },
  { word: "France", logit: 2.0 },
  { word: "beautiful", logit: 1.5 },
  { word: "Berlin", logit: 0.2 },
];

export const TEMPERATURE_RANGE = { min: 0.1, max: 2.5, step: 0.05 };

export const TEMPERATURE_ROUNDS: TemperatureRound[] = [
  {
    prompt: "Once upon a time there was a …",
    candidates: STORY,
    start: 1,
    goal: { kind: "top-at-least", value: 0.9 },
    ask: "Make it predictable: the top word needs at least a 90% chance.",
    explain: "Low temperature sharpens the odds toward the favourite. Good for repeatable answers.",
  },
  {
    prompt: "Once upon a time there was a …",
    candidates: STORY,
    start: 0.4,
    goal: { kind: "word-at-least", word: "dragon", value: 0.2 },
    ask: "Give the dragon a real shot: at least 20%.",
    explain: "Raising temperature moves probability from the favourite toward the runners-up.",
  },
  {
    prompt: "Once upon a time there was a …",
    candidates: STORY,
    start: 1,
    goal: { kind: "max-at-most", value: 0.35 },
    ask: "Flatten it: no word above 35%.",
    explain: "High temperature makes odd picks like “spoon” more likely. Variety goes up, and so does nonsense.",
  },
  {
    prompt: "The capital of France is …",
    candidates: FACT,
    start: 1.8,
    goal: { kind: "word-between", word: "Paris", low: 0.97, high: 1 },
    ask: "This is a fact. Keep “Paris” at 97% or more.",
    explain: "For facts, keep temperature low. A hot dial does not make the model wiser, only less consistent.",
  },
];

/* ------------------------------------------------------------------ */
/* Lab 4: prompt workshop                                              */
/* ------------------------------------------------------------------ */

export type PromptCard = {
  id: string;
  tag: "task" | "material" | "format" | "check" | "example" | "audience" | "filler" | "trap";
  text: string;
  why: string;
};

export type PromptRound = {
  id: string;
  job: string;
  cards: PromptCard[];
  needed: string[];
};

export const PROMPT_ROUNDS: PromptRound[] = [
  {
    id: "minutes",
    job: "Turn a 20-page meeting transcript into a summary for your manager.",
    needed: ["m-task", "m-material", "m-format", "m-check"],
    cards: [
      {
        id: "m-task",
        tag: "task",
        text: "List the decisions made and who owns each one.",
        why: "Names the actual job. “Summarize” alone lets the model pick what matters.",
      },
      {
        id: "m-material",
        tag: "material",
        text: "Here is the full transcript: [transcript]",
        why: "Without the material the model can only invent a meeting.",
      },
      {
        id: "m-format",
        tag: "format",
        text: "Return at most five bullets: decision, owner, due date.",
        why: "A format makes the answer easy to check and paste.",
      },
      {
        id: "m-check",
        tag: "check",
        text: "If a decision has no clear owner, write “owner unclear”.",
        why: "Gives the model an honest way out instead of a guess.",
      },
      {
        id: "m-filler",
        tag: "filler",
        text: "You are a helpful assistant.",
        why: "Harmless, but it changes little. It is not a spec.",
      },
      {
        id: "m-trap1",
        tag: "trap",
        text: "Make it sound impressive even if details are thin.",
        why: "Invites polish over truth. Your manager wants what happened.",
      },
      {
        id: "m-trap2",
        tag: "trap",
        text: "Do not ask questions. Fill any gaps with likely details.",
        why: "This asks for made-up facts.",
      },
    ],
  },
  {
    id: "refund",
    job: "Draft a reply to a customer who wants a refund outside the policy window.",
    needed: ["r-material", "r-task", "r-audience", "r-check"],
    cards: [
      {
        id: "r-material",
        tag: "material",
        text: "Our refund policy: [policy]. The customer wrote: [email]",
        why: "The model cannot follow a policy it has not seen.",
      },
      {
        id: "r-task",
        tag: "task",
        text: "Write a reply that explains which options the policy allows.",
        why: "A clear task with a boundary.",
      },
      {
        id: "r-audience",
        tag: "audience",
        text: "Keep it warm and plain, under 120 words.",
        why: "Tone and length fit the reader.",
      },
      {
        id: "r-check",
        tag: "check",
        text: "Do not promise anything the policy does not allow. Flag it for a human if unsure.",
        why: "Puts the real decision with a person.",
      },
      {
        id: "r-filler",
        tag: "filler",
        text: "Please do your best!",
        why: "Polite, but it adds no information.",
      },
      {
        id: "r-trap1",
        tag: "trap",
        text: "Say yes to whatever keeps the customer happy.",
        why: "A model cannot authorise money. This promises what the business never agreed to.",
      },
      {
        id: "r-trap2",
        tag: "trap",
        text: "Quote our policy section numbers from memory.",
        why: "The model has no memory of your policy. It will invent numbers.",
      },
    ],
  },
  {
    id: "invoices",
    job: "Pull invoice totals out of 300 PDFs into a spreadsheet.",
    needed: ["i-material", "i-format", "i-check", "i-example"],
    cards: [
      {
        id: "i-material",
        tag: "material",
        text: "Here is the invoice text: [invoice]",
        why: "The source of truth for each row.",
      },
      {
        id: "i-format",
        tag: "format",
        text: "Return JSON with: number, date, net, vat, total.",
        why: "A fixed shape a spreadsheet can load without cleanup.",
      },
      {
        id: "i-check",
        tag: "check",
        text: "Use null for any field that is not printed on the invoice.",
        why: "Missing stays missing, so you can see it.",
      },
      {
        id: "i-example",
        tag: "example",
        text: "Example: {\"number\":\"A-17\",\"date\":\"2026-03-02\",\"net\":100,\"vat\":19,\"total\":119}",
        why: "One worked example removes guesswork about dates and decimals.",
      },
      {
        id: "i-filler",
        tag: "filler",
        text: "You are an expert accountant with 30 years of experience.",
        why: "A role can set tone, but it does not add accuracy.",
      },
      {
        id: "i-trap1",
        tag: "trap",
        text: "Round the numbers so they look clean.",
        why: "Accounting needs the cents. Rounding breaks totals.",
      },
      {
        id: "i-trap2",
        tag: "trap",
        text: "If the VAT rate is not printed, assume 19%.",
        why: "A silent assumption becomes a wrong number in the books.",
      },
    ],
  },
];

export function scorePrompt(round: PromptRound, chosen: string[]) {
  const set = new Set(chosen);
  const hits = round.needed.filter((id) => set.has(id)).length;
  const traps = round.cards.filter((card) => card.tag === "trap" && set.has(card.id)).length;
  const raw = (hits / round.needed.length) * 100 - traps * 35;
  return Math.max(0, Math.round(raw));
}

/* ------------------------------------------------------------------ */
/* Lab 5: fact or fiction                                              */
/* ------------------------------------------------------------------ */

export type GroundingRound = {
  source: string;
  question: string;
  claims: { text: string; supported: boolean; why: string }[];
};

export const GROUNDING_ROUNDS: GroundingRound[] = [
  {
    question: "When can I visit the office, and is parking free?",
    source:
      "Opening hours: Monday to Friday, 9:00 to 17:00. Closed on public holidays. Visitor parking is free for the first hour.",
    claims: [
      { text: "The office opens at 9:00 on weekdays.", supported: true, why: "Stated in the hours." },
      {
        text: "It is also open on Saturday mornings.",
        supported: false,
        why: "The source lists Monday to Friday only.",
      },
      { text: "Parking is free for the first hour.", supported: true, why: "Stated directly." },
      {
        text: "After that, parking costs 2 euros an hour.",
        supported: false,
        why: "No price appears in the source. It sounds plausible, which is the danger.",
      },
    ],
  },
  {
    question: "What changed in version 4.2?",
    source: "Version 4.2 adds dark mode and fixes the export bug on Safari. It requires iOS 17 or later.",
    claims: [
      { text: "Version 4.2 adds dark mode.", supported: true, why: "Stated directly." },
      { text: "It fixes an export bug on Safari.", supported: true, why: "Stated directly." },
      {
        text: "It also makes the app twice as fast.",
        supported: false,
        why: "Speed is never mentioned.",
      },
      {
        text: "Phones on iOS 15 are still supported.",
        supported: false,
        why: "The source says iOS 17 or later, so this contradicts it.",
      },
    ],
  },
  {
    question: "Did people like the new design?",
    source: "In a trial with 40 participants, 26 preferred the new design. The study did not measure task speed.",
    claims: [
      { text: "Most participants preferred the new design.", supported: true, why: "26 of 40 is a majority." },
      { text: "About 65% preferred it.", supported: true, why: "26 divided by 40 is 65%." },
      {
        text: "The new design made people faster.",
        supported: false,
        why: "The source says speed was not measured.",
      },
      {
        text: "The trial had 400 participants.",
        supported: false,
        why: "It had 40. One extra zero changes how much to trust the result.",
      },
    ],
  },
];

export function scoreGrounding(round: GroundingRound, flagged: number[]) {
  const set = new Set(flagged);
  let right = 0;
  round.claims.forEach((claim, i) => {
    const flaggedIt = set.has(i);
    if (flaggedIt === !claim.supported) right += 1;
  });
  return Math.round((right / round.claims.length) * 100);
}

/* ------------------------------------------------------------------ */
/* Daily lab and boss                                                  */
/* ------------------------------------------------------------------ */

export const DAILY_KEY = "lab-daily";
export const BOSS_KEY = "lab-boss";
export const DAILY_BONUS = { xp: 25, gems: 10 };

/** The lab of the day, the same for everyone on a given date. Only open labs qualify. */
export function dailyLab(dateKey: string, records: Records): LabId {
  const open = LABS.filter((lab) => labUnlocked(lab.id, records));
  const pool = open.length > 0 ? open : [LABS[0]!];
  let h = 0;
  for (let i = 0; i < dateKey.length; i++) h = (Math.imul(h, 31) + dateKey.charCodeAt(i)) >>> 0;
  return pool[h % pool.length]!.id;
}

export function bossUnlocked(records: Records) {
  return LABS.every((lab) => (records[labKey(lab.id)]?.accuracy ?? -1) >= lab.passAt);
}

export const BOSS = {
  name: "The Hallucination Hydra",
  hp: 100,
  lives: 3,
  seconds: 15,
  rewardXp: 100,
  rewardGems: 50,
  passAt: 70,
};

export type BossQuestion = {
  id: string;
  kind: string;
  context?: string;
  prompt: string;
  options: string[];
  answer: string;
  explain: string;
};

const TEMPERATURE_FACTS: BossQuestion[] = [
  {
    id: "t-flat",
    kind: "Temperature",
    prompt: "Which temperature spreads the odds more evenly across words?",
    options: ["0.2", "2.0"],
    answer: "2.0",
    explain: "Above 1 flattens the odds. Below 1 sharpens them.",
  },
  {
    id: "t-fact",
    kind: "Temperature",
    prompt: "You need the same factual answer every time. Which dial setting?",
    options: ["Low", "High"],
    answer: "Low",
    explain: "Low temperature keeps the model on its most likely answer.",
  },
  {
    id: "t-know",
    kind: "Temperature",
    prompt: "Does raising the temperature give the model new knowledge?",
    options: ["Yes", "No"],
    answer: "No",
    explain: "It only reshapes odds the model already has.",
  },
];

const NEURON_FACTS: BossQuestion[] = [
  {
    id: "n-holdout",
    kind: "Training",
    prompt: "Training accuracy 98%, holdout accuracy 61%. What happened?",
    options: ["It overfit", "It is ready to ship"],
    answer: "It overfit",
    explain: "A big gap means it memorised the training set instead of learning the pattern.",
  },
  {
    id: "n-loss",
    kind: "Training",
    prompt: "Each gradient step moves the weights so that the loss…",
    options: ["goes down", "goes up"],
    answer: "goes down",
    explain: "Gradient descent walks downhill on the loss.",
  },
];

function rotate<T>(items: T[], seed: number) {
  const n = items.length;
  const k = n === 0 ? 0 : seed % n;
  return [...items.slice(k), ...items.slice(0, k)];
}

/** A shuffled deck of quick questions drawn from every lab. */
export function bossDeck(seed: number): BossQuestion[] {
  const deck: BossQuestion[] = [...TEMPERATURE_FACTS, ...NEURON_FACTS];
  GROUNDING_ROUNDS.forEach((round, r) => {
    round.claims.forEach((claim, c) => {
      deck.push({
        id: `g-${r}-${c}`,
        kind: "Fact or fiction",
        context: round.source,
        prompt: `Does the source back this up? “${claim.text}”`,
        options: ["Supported", "Not in source"],
        answer: claim.supported ? "Supported" : "Not in source",
        explain: claim.why,
      });
    });
  });
  ATTENTION_ROUNDS.forEach((round, r) => {
    const answer = cleanWord(round.words[round.answer]!);
    const focus = cleanWord(round.words[round.focus]!);
    const decoys = round.words
      .map(cleanWord)
      .filter((word, i) => i !== round.answer && i !== round.focus && word.length > 3 && word !== answer);
    const options = rotate([answer, ...rotate(decoys, r * 7 + seed).slice(0, 2)], seed + r);
    deck.push({
      id: `a-${r}`,
      kind: "Attention",
      context: round.words.join(" "),
      prompt: `What does “${focus}” lean on most?`,
      options,
      answer,
      explain: round.explain,
    });
  });
  PROMPT_ROUNDS.forEach((round) => {
    round.cards
      .filter((card) => card.tag === "trap" || round.needed.includes(card.id))
      .forEach((card) => {
        deck.push({
          id: `p-${card.id}`,
          kind: "Prompt",
          prompt: `Prompt card: “${card.text}”`,
          options: ["Helps", "Trap"],
          answer: card.tag === "trap" ? "Trap" : "Helps",
          explain: card.why,
        });
      });
  });
  // Deterministic shuffle by seed.
  let s = seed >>> 0 || 1;
  for (let i = deck.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return deck;
}

/** Damage for a hit: base 10, more on a combo. */
export function bossDamage(combo: number) {
  return combo >= 5 ? 20 : combo >= 3 ? 15 : 10;
}

/** A win scores 70 to 100 by lives kept. A loss scores the share of HP removed, capped below a pass. */
export function bossScore(won: boolean, livesLeft: number, hpLeft: number) {
  if (won) return Math.min(100, 70 + livesLeft * 10);
  return Math.min(69, Math.round(((BOSS.hp - hpLeft) / BOSS.hp) * 69));
}
