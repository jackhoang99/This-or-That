// Personal "challenge" prompts. Each one is about a specific player — the
// target — and that player is the judge of whether their partner's guess is
// correct. The prompt uses `{name}` as a placeholder for the target's name.

export type ChallengeKind = "personal" | "drawing";

export interface Challenge {
  id: number;
  prompt: string;
  kind?: ChallengeKind;
}

export interface StoredChallenge extends Challenge {
  target: 1 | 2;
  // Absolute position in the merged (questions + challenges) sequence.
  // Optional for backwards compatibility with rooms that stored the
  // legacy "challenges appended after questions" layout.
  slotIndex?: number;
  kind?: ChallengeKind;
}

export const challenges: Challenge[] = [
  { id: 1,  prompt: "What is {name}'s favorite color?" },
  { id: 2,  prompt: "What is {name}'s favorite food?" },
  { id: 3,  prompt: "What is {name}'s dream vacation destination?" },
  { id: 4,  prompt: "What is {name}'s biggest pet peeve?" },
  { id: 5,  prompt: "Who was {name}'s childhood hero?" },
  { id: 6,  prompt: "What's {name}'s go-to comfort movie?" },
  { id: 7,  prompt: "What's {name}'s favorite season?" },
  { id: 8,  prompt: "What's {name}'s most-used emoji?" },
  { id: 9,  prompt: "What's {name}'s coffee or tea order?" },
  { id: 10, prompt: "What's {name}'s zodiac sign?" },
  { id: 11, prompt: "What's {name}'s favorite song right now?" },
  { id: 12, prompt: "What was {name}'s first job?" },
  { id: 13, prompt: "What's {name}'s hidden talent?" },
  { id: 14, prompt: "What's {name}'s dream pet?" },
  { id: 15, prompt: "What's {name}'s favorite dessert?" },
  { id: 16, prompt: "What's {name}'s ideal Sunday?" },
  { id: 17, prompt: "What's {name}'s go-to karaoke song?" },
  { id: 18, prompt: "What's {name}'s favorite way to relax?" },
];

// Drawing prompts — the target player is the ARTIST. They see the word,
// sketch it, then their partner guesses what was drawn. Simple, evocative
// words or tiny scenarios work best.
export const drawingChallenges: Challenge[] = [
  { id: 1001, prompt: "a cozy date night at home", kind: "drawing" },
  { id: 1002, prompt: "our first kiss", kind: "drawing" },
  { id: 1003, prompt: "a romantic beach sunset", kind: "drawing" },
  { id: 1004, prompt: "sharing ice cream", kind: "drawing" },
  { id: 1005, prompt: "a dog wearing a bow tie", kind: "drawing" },
  { id: 1006, prompt: "proposal under the stars", kind: "drawing" },
  { id: 1007, prompt: "cat in a teacup", kind: "drawing" },
  { id: 1008, prompt: "couple dancing in the rain", kind: "drawing" },
  { id: 1009, prompt: "a pizza with a face", kind: "drawing" },
  { id: 1010, prompt: "a heart balloon", kind: "drawing" },
  { id: 1011, prompt: "road trip convertible", kind: "drawing" },
  { id: 1012, prompt: "couple on a Ferris wheel", kind: "drawing" },
  { id: 1013, prompt: "breakfast in bed", kind: "drawing" },
  { id: 1014, prompt: "a love letter", kind: "drawing" },
  { id: 1015, prompt: "campfire under the moon", kind: "drawing" },
  { id: 1016, prompt: "dinosaur eating flowers", kind: "drawing" },
  { id: 1017, prompt: "a haunted house", kind: "drawing" },
  { id: 1018, prompt: "superhero couple", kind: "drawing" },
  { id: 1019, prompt: "picnic with ants", kind: "drawing" },
  { id: 1020, prompt: "spaceship with a heart", kind: "drawing" },
];

// Pick a mixed set of 3 personal + 2 drawing challenges, randomly
// interleaved between the regular questions at unique interior slots.
export function getRandomChallenges(
  regularCount: number,
  personalCount: number = 3,
  drawingCount: number = 2,
  excludeIds: number[] = [],
): StoredChallenge[] {
  const excluded = new Set(excludeIds);
  const pickFrom = (pool: Challenge[], n: number, kind: ChallengeKind) => {
    let eligible = pool.filter((c) => !excluded.has(c.id));
    if (eligible.length < n) eligible = pool; // relax if pool exhausted
    return [...eligible]
      .sort(() => Math.random() - 0.5)
      .slice(0, n)
      .map((c) => ({ ...c, kind }));
  };
  const personal = pickFrom(challenges, personalCount, "personal");
  const drawing = pickFrom(drawingChallenges, drawingCount, "drawing");

  const picked = [...personal, ...drawing].sort(() => Math.random() - 0.5);
  // Alternate targets so each player gets roughly equal turns.
  const withTargets = picked.map((c, i) => ({
    ...c,
    target: (i % 2 === 0 ? 1 : 2) as 1 | 2,
  }));

  const count = withTargets.length;
  const total = regularCount + count;
  const candidates: number[] = [];
  for (let i = 1; i < total - 1; i++) candidates.push(i);
  const slots = candidates
    .sort(() => Math.random() - 0.5)
    .slice(0, count)
    .sort((a, b) => a - b);

  return withTargets.map((c, i) => ({ ...c, slotIndex: slots[i] ?? regularCount + i }));
}

// True if the stored challenges use the new interleaved-slot layout.
function hasInterleavedSlots(cs: StoredChallenge[] | undefined | null): boolean {
  return !!cs && cs.length > 0 && cs.every((c) => typeof c.slotIndex === "number");
}

// Return the challenge whose slot equals `slot`, respecting both the new
// interleaved layout and the legacy appended layout.
export function challengeAtSlot(
  cs: StoredChallenge[] | undefined | null,
  slot: number,
  regularCount: number,
): StoredChallenge | null {
  if (!cs || cs.length === 0) return null;
  if (hasInterleavedSlots(cs)) {
    return cs.find((c) => c.slotIndex === slot) ?? null;
  }
  // Legacy: challenges were appended after questions.
  if (slot < regularCount) return null;
  return cs[slot - regularCount] ?? null;
}

// Given an absolute slot in the merged sequence, return the index into
// the regular questions array (or -1 if the slot is a challenge).
export function regularIndexForSlot(
  cs: StoredChallenge[] | undefined | null,
  slot: number,
  regularCount: number,
): number {
  if (!cs || cs.length === 0) return slot < regularCount ? slot : -1;
  if (hasInterleavedSlots(cs)) {
    if (cs.some((c) => c.slotIndex === slot)) return -1;
    const before = cs.filter((c) => (c.slotIndex ?? Infinity) < slot).length;
    return slot - before;
  }
  // Legacy layout.
  return slot < regularCount ? slot : -1;
}

export function resolveChallengePrompt(c: StoredChallenge, p1name: string, p2name: string | null): string {
  const name = c.target === 1 ? p1name : (p2name ?? "they");
  return c.prompt.replace("{name}", name);
}
