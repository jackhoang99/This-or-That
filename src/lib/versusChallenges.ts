// Registry + utilities for the Vs Mode cooperative challenge mini-games.
//
// Phase 1 ships two types: "treasure" (Treasure Vision — sender navigates
// the explorer toward a hidden chest on a 7×7 grid) and "wordsync"
// (Word Sync — both players independently type answers to a category
// prompt, pure telepathy).
//
// Keeping this in a dedicated file rather than overloading
// `src/lib/challenges.ts` (which serves classic mode's personal + drawing
// prompts) so the two systems stay conceptually separate.

export type VersusChallengeType =
  | "treasure"
  | "wordsync"
  // Phase 2+ slots — the full 10 listed in the spec. Keeping the union
  // here so the rest of the codebase can type-check against unknown
  // types early. Each one below ships in a later phase.
  | "colormix"
  | "stopwatch"
  | "memory"
  | "hotcold"
  | "sentence"
  | "mirrordraw"
  | "password"
  | "rhythm";

export interface VersusChallengeDef {
  id: VersusChallengeType;
  name: string;
  tagline: string;
  // Phase 1 challenges are fully wired; others are stubbed and filtered
  // out of the random pool until their components ship.
  shipped: boolean;
}

export const VERSUS_CHALLENGES: VersusChallengeDef[] = [
  { id: "treasure",   name: "Treasure Vision", tagline: "Guide your partner to the hidden chest.", shipped: true },
  { id: "wordsync",   name: "Word Sync",       tagline: "Both type the same word. No peeking.",    shipped: true },
  { id: "stopwatch",  name: "Stop at the Same Time", tagline: "Tap stop together. No timer visible.", shipped: true },
  { id: "hotcold",    name: "Hot / Cold",      tagline: "Find the star with only warmth hints.",   shipped: true },
  { id: "password",   name: "Password Crack",  tagline: "Race to crack the code — both partners guess.", shipped: true },
  // --- Still queued ---
  { id: "colormix",   name: "Color Mix",       tagline: "Match the color — one guides, one mixes.", shipped: false },
  { id: "memory",     name: "Memory Relay",    tagline: "Remember the sequence — one relays, one taps.", shipped: false },
  { id: "sentence",   name: "Sentence Scramble", tagline: "You each hold half the words.",         shipped: false },
  { id: "mirrordraw", name: "Mirror Draw",     tagline: "Draw the same thing. Let the crowd judge.", shipped: false },
  { id: "rhythm",     name: "Rhythm Sync",     tagline: "Perform, then mirror. Match the beat.",   shipped: false },
];

const BY_ID = new Map(VERSUS_CHALLENGES.map((c) => [c.id, c]));

export function getChallengeDef(id: VersusChallengeType): VersusChallengeDef | undefined {
  return BY_ID.get(id);
}

// Pick the full challenge lineup for a match. Every match uses ALL 5
// shipped challenge types in a random order, so there's never a
// repeat within a match and the variety is maxed. Returns an array
// indexed by challenge-round position (0..N-1).
export function pickChallengePool(): VersusChallengeType[] {
  const available = VERSUS_CHALLENGES.filter((c) => c.shipped).map((c) => c.id);
  return [...available].sort(() => Math.random() - 0.5);
}

// ---------- Round-type helpers ----------
//
// Match arc (10 rounds, 0-indexed as current_question):
//   idx 0 — A/B           (round 1)
//   idx 1 — challenge [0] (round 2)
//   idx 2 — A/B           (round 3)
//   idx 3 — challenge [1] (round 4)
//   idx 4 — A/B           (round 5)
//   idx 5 — challenge [2] (round 6)
//   idx 6 — A/B           (round 7)
//   idx 7 — challenge [3] (round 8)
//   idx 8 — A/B           (round 9)
//   idx 9 — challenge [4] (round 10)
// Total rounds: TOTAL_ROUNDS = 10.
// Pattern: even index = AB, odd index = challenge. No dedicated
// finale — the variety + scoring weight in challenges drives stakes.

export const TOTAL_ROUNDS = 10;

export type RoundType = "ab" | "challenge" | "finale";

export function getRoundType(currentQuestion: number): RoundType {
  return currentQuestion % 2 === 1 ? "challenge" : "ab";
}

// Which challenge-pool index is active on the given round. Returns
// null for AB rounds. For challenge rounds, maps idx 1→0, 3→1, 5→2,
// 7→3, 9→4. (Generalized for any total round count, not hard-coded.)
export function challengePoolIndex(currentQuestion: number): number | null {
  if (currentQuestion % 2 === 0) return null;
  return (currentQuestion - 1) / 2;
}

// Points awarded for winning the given round.
// AB = 1, challenge = 2. No finale bonus. Max possible per couple:
// 5 AB × 1 + 5 challenges × 2 = 15.
export function pointsForRound(currentQuestion: number): number {
  return getRoundType(currentQuestion) === "challenge" ? 2 : 1;
}

// ---------- Role assignment ----------
//
// Each challenge round assigns one of {sender, receiver, equal} to each
// of the 4 players. Roles flip between rounds 4 and 8 so each player
// experiences both. "equal" is used by symmetric challenges (Word Sync,
// Stopwatch, Mirror Draw) where both players in a couple share the
// same role.

export type ChallengeRole = "sender" | "receiver" | "equal";
export type PlayerSlotNum = 1 | 2 | 3 | 4;

export interface ChallengeRolesForRound {
  p1: ChallengeRole;
  p2: ChallengeRole;
  p3: ChallengeRole;
  p4: ChallengeRole;
}

// Keyed by challenge-pool index (0..N-1). With 5 challenges per match
// that's keys "0" through "4". Old shape ({round4, round8}) is no
// longer written — handled gracefully on read by getRoleForPlayer.
export type ChallengeRoles = Record<string, ChallengeRolesForRound>;

// Which challenges are asymmetric (sender / receiver) vs symmetric (both
// players same role). Used by role assignment + UI.
const SYMMETRIC: Record<VersusChallengeType, boolean> = {
  treasure: false,
  wordsync: true,
  colormix: false,
  stopwatch: true,
  memory: false,
  hotcold: false,
  sentence: true,
  // Password is now both-guess-at-the-same-time: no keeper role,
  // both players in the couple have a numpad. Game auto-computes
  // the correct-count after each submission.
  password: true,
  mirrordraw: true,
  rhythm: false,
};

export function isSymmetric(id: VersusChallengeType): boolean {
  return SYMMETRIC[id];
}

// Assign roles for every challenge round when a versus room is
// created. Symmetric challenges get "equal" for all 4 slots.
// Asymmetric challenges get sender/receiver split per couple — and
// the sender flips back and forth across the asymmetric challenges
// each player participates in, so over a full match each player
// experiences both sides.
export function assignRoles(pool: VersusChallengeType[]): ChallengeRoles {
  const roles: ChallengeRoles = {};
  // Track which player in each couple was sender LAST for an
  // asymmetric round, so we can flip them on the next one.
  let nextSenderA: 1 | 2 = Math.random() < 0.5 ? 1 : 2;
  let nextSenderB: 3 | 4 = Math.random() < 0.5 ? 3 : 4;

  for (let poolIdx = 0; poolIdx < pool.length; poolIdx++) {
    const type = pool[poolIdx];
    if (isSymmetric(type)) {
      roles[String(poolIdx)] = { p1: "equal", p2: "equal", p3: "equal", p4: "equal" };
      continue;
    }
    const sA = nextSenderA;
    const sB = nextSenderB;
    roles[String(poolIdx)] = {
      p1: sA === 1 ? "sender" : "receiver",
      p2: sA === 2 ? "sender" : "receiver",
      p3: sB === 3 ? "sender" : "receiver",
      p4: sB === 4 ? "sender" : "receiver",
    };
    // Flip for the next asymmetric round
    nextSenderA = sA === 1 ? 2 : 1;
    nextSenderB = sB === 3 ? 4 : 3;
  }
  return roles;
}

// Look up a player's role for the challenge currently active. Accepts
// either a challenge-pool index (0..N-1) or — for back-compat with
// rooms written in the old 9-round format — a literal round number
// (4 or 8) which maps to old keys "round4" / "round8".
export function getRoleForPlayer(
  roles: ChallengeRoles | null | undefined,
  poolIdx: number,
  slot: PlayerSlotNum,
): ChallengeRole {
  if (!roles) return "equal";
  const key = (`p${slot}` as const);
  // New shape: keyed by pool index as a string.
  const r = roles[String(poolIdx)];
  if (r) return r[key] ?? "equal";
  // Legacy shape: { round4, round8 }. Map pool index 0 → round4, 1 → round8.
  const legacy = (roles as unknown as { round4?: ChallengeRolesForRound; round8?: ChallengeRolesForRound });
  const lr = poolIdx === 0 ? legacy.round4 : poolIdx === 1 ? legacy.round8 : undefined;
  return lr?.[key] ?? "equal";
}

// ---------- State initializers ----------
//
// Each challenge type gets its own starting state shape. The host
// writes this to game_rooms.challenge_state when transitioning into a
// challenge round. Keeping the shape here + hardMode flag derived
// from "is this round 8?" (the spec calls round 8 "hard mode").

export function initialStateFor(type: VersusChallengeType, hardMode: boolean): Record<string, unknown> {
  switch (type) {
    case "treasure":
      return initialTreasureState(hardMode);
    case "wordsync":
      return initialWordSyncState(hardMode);
    case "stopwatch":
      return initialStopwatchState();
    case "hotcold":
      return initialHotColdState(hardMode);
    case "password":
      return initialPasswordState(hardMode);
    default:
      // Unshipped types: empty state. The component for these renders
      // a "coming soon" placeholder; they never reach the random pool.
      return {};
  }
}

function initialTreasureState(hardMode: boolean): Record<string, unknown> {
  const width = hardMode ? 7 : 7;
  const height = hardMode ? 7 : 7;
  const randCell = (): [number, number] => [
    Math.floor(Math.random() * width),
    Math.floor(Math.random() * height),
  ];
  const treasure: [number, number] = randCell();
  // Hard mode: 3 decoys. None may coincide with the real treasure or
  // the explorer's starting cell (center).
  const decoys: Array<[number, number]> = [];
  if (hardMode) {
    const exclusion = new Set<string>([`${treasure[0]},${treasure[1]}`, "3,3"]);
    while (decoys.length < 3) {
      const c = randCell();
      const k = `${c[0]},${c[1]}`;
      if (exclusion.has(k)) continue;
      exclusion.add(k);
      decoys.push(c);
    }
  }
  return {
    grid: { width, height, treasureCell: treasure },
    explorerPos_A: [3, 3],
    explorerPos_B: [3, 3],
    decoys,
    completed_A: null,
    completed_B: null,
  };
}

const WORDSYNC_CATEGORIES_EASY = [
  "A breakfast food",
  "Something you find at the beach",
  "A type of weather",
  "Something soft",
  "A color",
  "An animal",
  "Something you do on a Sunday",
  "A city",
  "A fruit",
  "A drink",
  "A sport",
  "A movie genre",
  "A vegetable",
  "A kitchen tool",
  "A musical instrument",
  "A piece of furniture",
  "A day of the week",
  "A cozy activity",
  "A form of transport",
  "A flower",
];

const WORDSYNC_CATEGORIES_HARD = [
  "A feeling",
  "A color you can smell",
  "A sound you remember from childhood",
  "Something invisible",
  "A word that sounds like what it means",
  "A moment that feels like home",
  "Something that only happens at dawn",
  "A smell that means Sunday",
  "A memory with a specific texture",
  "A word that feels warm",
];

function initialWordSyncState(hardMode: boolean): Record<string, unknown> {
  const pool = hardMode ? WORDSYNC_CATEGORIES_HARD : WORDSYNC_CATEGORIES_EASY;
  const category = pool[Math.floor(Math.random() * pool.length)];
  return {
    category,
    attempts_A: [],
    attempts_B: [],
    pending_A: {}, // { p1: "eggs", p2: null } — staged submissions per couple
    pending_B: {},
    completed_A: null,
    completed_B: null,
  };
}

function initialStopwatchState(): Record<string, unknown> {
  return {
    stopTimes_A: { p1: null, p2: null },
    stopTimes_B: { p1: null, p2: null },
    completed_A: null,
    completed_B: null,
  };
}

function initialHotColdState(hardMode: boolean): Record<string, unknown> {
  const width = hardMode ? 8 : 6;
  const height = hardMode ? 8 : 6;
  const center: [number, number] = [Math.floor(width / 2), Math.floor(height / 2)];
  // Star must not spawn on the starting cursor cell.
  let star: [number, number];
  do {
    star = [Math.floor(Math.random() * width), Math.floor(Math.random() * height)];
  } while (star[0] === center[0] && star[1] === center[1]);
  return {
    grid: { width, height, starCell: star },
    cursor_A: [...center],
    cursor_B: [...center],
    visited_A: [],
    visited_B: [],
    completed_A: null,
    completed_B: null,
  };
}

function initialPasswordState(hardMode: boolean): Record<string, unknown> {
  // Both players are guessers — no keeper. State holds the PIN
  // (visible in challenge_state, but the symmetric UI never shows
  // it to either player), and a per-couple shared guess history.
  const len = hardMode ? 5 : 4;
  let pin = "";
  for (let i = 0; i < len; i++) pin += Math.floor(Math.random() * 10);
  return {
    pin,
    pinLen: len,
    guesses_A: [], // [{ guess, correct, by: "p1" | "p2" }]
    guesses_B: [],
    completed_A: null,
    completed_B: null,
  };
}

// ---------- Win evaluation ----------
//
// Called on every challenge_state update. Returns "A" | "B" | null.
// Never evaluates after a completion — that race is prevented by the
// .is(completed_X, null) guard in the writer.

export function evaluateChallengeWin(
  type: VersusChallengeType,
  state: Record<string, unknown>,
): "A" | "B" | null {
  switch (type) {
    case "treasure":
      return evalTreasure(state);
    case "wordsync":
      return evalWordSync(state);
    case "stopwatch":
      return evalStopwatch(state);
    case "hotcold":
      return evalHotCold(state);
    case "password":
      return evalPassword(state);
    default:
      return null;
  }
}

function evalTreasure(state: Record<string, unknown>): "A" | "B" | null {
  const grid = state.grid as { treasureCell: [number, number] } | undefined;
  if (!grid) return null;
  const [tx, ty] = grid.treasureCell;
  const a = state.explorerPos_A as [number, number] | undefined;
  const b = state.explorerPos_B as [number, number] | undefined;
  if (state.completed_A == null && a && a[0] === tx && a[1] === ty) return "A";
  if (state.completed_B == null && b && b[0] === tx && b[1] === ty) return "B";
  return null;
}

interface WordSyncAttempt {
  p1: string;
  p2: string;
  synced: boolean;
}
function evalWordSync(state: Record<string, unknown>): "A" | "B" | null {
  const aAttempts = (state.attempts_A as WordSyncAttempt[]) ?? [];
  const bAttempts = (state.attempts_B as WordSyncAttempt[]) ?? [];
  if (state.completed_A == null && aAttempts.some((a) => a.synced)) return "A";
  if (state.completed_B == null && bAttempts.some((a) => a.synced)) return "B";
  return null;
}

// Stopwatch completion signals "both players in a couple have
// stopped". Winner is the couple with the smallest gap between
// their two stops. Returns null while either couple is still
// running; the challenge completion effect writes versus_rounds
// using this. (Timeout fallback handled by challenge-timeout effect.)
function evalStopwatch(state: Record<string, unknown>): "A" | "B" | null {
  const completedA = state.completed_A as string | null;
  const completedB = state.completed_B as string | null;
  if (completedA == null && completedB == null) return null;
  if (completedA != null && completedB == null) return "A";
  if (completedB != null && completedA == null) return "B";
  // Both completed — gap winner. A stored iso-pair per couple.
  const sA = state.stopTimes_A as { p1: string | null; p2: string | null } | undefined;
  const sB = state.stopTimes_B as { p1: string | null; p2: string | null } | undefined;
  if (!sA || !sB) return null;
  const gapA = sA.p1 && sA.p2 ? Math.abs(new Date(sA.p1).getTime() - new Date(sA.p2).getTime()) : Infinity;
  const gapB = sB.p1 && sB.p2 ? Math.abs(new Date(sB.p1).getTime() - new Date(sB.p2).getTime()) : Infinity;
  return gapA < gapB ? "A" : "B";
}

function evalHotCold(state: Record<string, unknown>): "A" | "B" | null {
  if (state.completed_A != null) return "A";
  if (state.completed_B != null) return "B";
  return null;
}

function evalPassword(state: Record<string, unknown>): "A" | "B" | null {
  if (state.completed_A != null) return "A";
  if (state.completed_B != null) return "B";
  return null;
}

// ---------- Finale question pool ----------
//
// Finale is a special A/B round — not a challenge — but it draws from
// a more emotionally resonant pool than the general classic questions.
// Living here so the versus layer owns the finale content.

export interface FinaleQuestion {
  id: number;
  question: string;
  optionA: string;
  optionB: string;
}

export const FINALE_QUESTIONS: FinaleQuestion[] = [
  { id: 9001, question: "What would a perfect last day together look like?", optionA: "Quiet morning at home, slow walk, favorite meal together", optionB: "One more adventure somewhere new, doing something we've never done" },
  { id: 9002, question: "What do you want to be remembered for most?", optionA: "How kind I was to the people close to me", optionB: "The things I built and the marks I left on the world" },
  { id: 9003, question: "When you think of home, what comes first?", optionA: "A specific person's face", optionB: "A specific place or feeling of quiet" },
  { id: 9004, question: "If we could freeze one year of our life together, which would you pick?", optionA: "The year we first started — all the discovery", optionB: "Whichever year we're in right now" },
  { id: 9005, question: "What scares you more?", optionA: "Losing the people I love", optionB: "Running out of time to become who I want to be" },
  { id: 9006, question: "What's the real reason we work?", optionA: "We laugh at the same things and forgive easily", optionB: "We push each other to be a little better every day" },
  { id: 9007, question: "How would you want us to handle one of us getting everything we dreamed of?", optionA: "Keep it quiet, celebrate privately, stay grounded", optionB: "Go loud, tell everyone, live in it fully" },
  { id: 9008, question: "In 20 years, which version of us do you hope we are?", optionA: "Still making each other laugh in small ways", optionB: "Still taking risks and starting new chapters" },
  { id: 9009, question: "What's the one promise worth making out loud?", optionA: "I'll never make you feel alone", optionB: "I'll never stop trying to grow with you" },
  { id: 9010, question: "If we could give younger us one piece of advice, what would it be?", optionA: "Slow down. The ordinary days are the good ones.", optionB: "Be braver. The things you're scared of become the best memories." },
  { id: 9011, question: "What's the thing you'd be most proud to watch us build together?", optionA: "A small, steady, beautiful life", optionB: "Something bigger than either of us alone" },
  { id: 9012, question: "Which one do you trust more?", optionA: "The feeling in my gut", optionB: "The thing I've thought through carefully" },
];

export function pickFinaleQuestion(excludeIds: number[] = []): FinaleQuestion {
  const excluded = new Set(excludeIds);
  const pool = FINALE_QUESTIONS.filter((q) => !excluded.has(q.id));
  const source = pool.length > 0 ? pool : FINALE_QUESTIONS;
  return source[Math.floor(Math.random() * source.length)];
}
