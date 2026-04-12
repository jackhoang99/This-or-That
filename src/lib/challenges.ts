// Personal "challenge" prompts. Each one is about a specific player — the
// target — and that player is the judge of whether their partner's guess is
// correct. The prompt uses `{name}` as a placeholder for the target's name.

export type ChallengeKind = "personal" | "drawing";

export interface Challenge {
  id: number;
  prompt: string;
  kind?: ChallengeKind;
  // Which question topics this challenge is thematically related to.
  // Empty/undefined = universal (fits any topic selection).
  topics?: string[];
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
  { id: 1,  prompt: "What is {name}'s favorite color?", topics: ["lifestyle"] },
  { id: 2,  prompt: "What is {name}'s favorite food?", topics: ["food"] },
  { id: 3,  prompt: "What is {name}'s dream vacation destination?", topics: ["travel", "dreams"] },
  { id: 4,  prompt: "What is {name}'s biggest pet peeve?", topics: ["lifestyle", "scenarios"] },
  { id: 5,  prompt: "Who was {name}'s childhood hero?", topics: ["dreams", "scenarios"] },
  { id: 6,  prompt: "What's {name}'s go-to comfort movie?", topics: ["movies"] },
  { id: 7,  prompt: "What's {name}'s favorite season?", topics: ["lifestyle"] },
  { id: 8,  prompt: "What's {name}'s most-used emoji?", topics: ["lifestyle"] },
  { id: 9,  prompt: "What's {name}'s coffee or tea order?", topics: ["food"] },
  { id: 10, prompt: "What's {name}'s zodiac sign?", topics: ["lifestyle", "dreams"] },
  { id: 11, prompt: "What's {name}'s favorite song right now?", topics: ["lifestyle", "movies"] },
  { id: 12, prompt: "What was {name}'s first job?", topics: ["dreams", "scenarios"] },
  { id: 13, prompt: "What's {name}'s hidden talent?", topics: ["dreams", "scenarios"] },
  { id: 14, prompt: "What's {name}'s dream pet?", topics: ["dreams", "lifestyle"] },
  { id: 15, prompt: "What's {name}'s favorite dessert?", topics: ["food"] },
  { id: 16, prompt: "What's {name}'s ideal Sunday?", topics: ["lifestyle", "scenarios"] },
  { id: 17, prompt: "What's {name}'s go-to karaoke song?", topics: ["lifestyle", "movies"] },
  { id: 18, prompt: "What's {name}'s favorite way to relax?", topics: ["lifestyle"] },
  // Romance / 18+ flavored personal challenges.
  { id: 19, prompt: "What's {name}'s favorite love language?", topics: ["romance", "adult18"] },
  { id: 20, prompt: "Where is {name}'s favorite place to be kissed?", topics: ["romance", "adult18"] },
  { id: 21, prompt: "What's {name}'s biggest turn-on?", topics: ["romance", "adult18"] },
  { id: 22, prompt: "What's {name}'s dream date night?", topics: ["romance", "travel"] },
  { id: 23, prompt: "What's {name}'s favorite memory of us?", topics: ["romance", "dreams"] },
  { id: 24, prompt: "If {name} could relive any moment with us, which?", topics: ["romance", "scenarios", "dreams"] },
  { id: 25, prompt: "What would {name} pick: candlelight dinner or room service?", topics: ["romance", "food", "adult18"] },
  { id: 26, prompt: "What's the sexiest thing {name} finds attractive?", topics: ["romance", "adult18"] },
  { id: 27, prompt: "Would {name} rather a beach sunset or a cabin fireplace?", topics: ["wouldyou", "travel", "romance"] },
  { id: 28, prompt: "Would {name} skydive or scuba dive?", topics: ["wouldyou", "travel"] },
];

// Drawing prompts — the target player is the ARTIST. They see the word,
// sketch it, then their partner guesses what was drawn. Simple, evocative
// words or tiny scenarios work best.
export const drawingChallenges: Challenge[] = [
  { id: 1001, prompt: "a cozy date night at home", kind: "drawing", topics: ["romance", "lifestyle"] },
  { id: 1002, prompt: "our first kiss", kind: "drawing", topics: ["romance", "adult18"] },
  { id: 1003, prompt: "a romantic beach sunset", kind: "drawing", topics: ["travel", "romance"] },
  { id: 1004, prompt: "sharing ice cream", kind: "drawing", topics: ["food", "romance"] },
  { id: 1005, prompt: "a dog wearing a bow tie", kind: "drawing", topics: ["lifestyle"] },
  { id: 1006, prompt: "proposal under the stars", kind: "drawing", topics: ["romance", "dreams"] },
  { id: 1007, prompt: "cat in a teacup", kind: "drawing", topics: ["lifestyle", "food"] },
  { id: 1008, prompt: "couple dancing in the rain", kind: "drawing", topics: ["romance"] },
  { id: 1009, prompt: "a pizza with a face", kind: "drawing", topics: ["food", "scenarios"] },
  { id: 1010, prompt: "a heart balloon", kind: "drawing", topics: ["romance"] },
  { id: 1011, prompt: "road trip convertible", kind: "drawing", topics: ["travel"] },
  { id: 1012, prompt: "couple on a Ferris wheel", kind: "drawing", topics: ["romance", "travel"] },
  { id: 1013, prompt: "breakfast in bed", kind: "drawing", topics: ["food", "romance", "adult18"] },
  { id: 1014, prompt: "a love letter", kind: "drawing", topics: ["romance"] },
  { id: 1015, prompt: "campfire under the moon", kind: "drawing", topics: ["travel", "dreams"] },
  { id: 1016, prompt: "dinosaur eating flowers", kind: "drawing", topics: ["scenarios", "wouldyou"] },
  { id: 1017, prompt: "a haunted house", kind: "drawing", topics: ["scenarios", "movies"] },
  { id: 1018, prompt: "superhero couple", kind: "drawing", topics: ["scenarios", "movies", "dreams"] },
  { id: 1019, prompt: "picnic with ants", kind: "drawing", topics: ["food", "scenarios"] },
  { id: 1020, prompt: "spaceship with a heart", kind: "drawing", topics: ["scenarios", "dreams", "wouldyou"] },
  { id: 1021, prompt: "a movie poster for our love story", kind: "drawing", topics: ["movies", "romance", "dreams"] },
  { id: 1022, prompt: "our dream house", kind: "drawing", topics: ["dreams", "lifestyle"] },
  { id: 1023, prompt: "a sunset over mountains", kind: "drawing", topics: ["travel", "dreams"] },
  { id: 1024, prompt: "a steamy bathtub scene", kind: "drawing", topics: ["romance", "adult18"] },
  { id: 1025, prompt: "sushi date", kind: "drawing", topics: ["food"] },
  { id: 1026, prompt: "zombie apocalypse escape plan", kind: "drawing", topics: ["scenarios", "wouldyou"] },
  { id: 1027, prompt: "bouquet of roses", kind: "drawing", topics: ["romance"] },
  { id: 1028, prompt: "a plane ticket to paradise", kind: "drawing", topics: ["travel", "dreams"] },
];

// Pick a mixed set of 3 personal + 2 drawing challenges, randomly
// interleaved between the regular questions at unique interior slots.
export function getRandomChallenges(
  regularCount: number,
  personalCount: number = 3,
  drawingCount: number = 2,
  excludeIds: number[] = [],
  selectedTopics: string[] = [],
): StoredChallenge[] {
  const excluded = new Set(excludeIds);
  const topicSet = new Set(selectedTopics);
  // A challenge matches the chosen topics if any of its tagged topics is
  // in the selected set. Untagged challenges (no topics) are treated as
  // universal and always match.
  const matchesTopics = (c: Challenge) =>
    topicSet.size === 0 || !c.topics || c.topics.length === 0 || c.topics.some((t) => topicSet.has(t));

  const pickFrom = (pool: Challenge[], n: number, kind: ChallengeKind) => {
    let eligible = pool.filter((c) => !excluded.has(c.id) && matchesTopics(c));
    // Fall back progressively so we always return `n` items.
    if (eligible.length < n) eligible = pool.filter((c) => matchesTopics(c));
    if (eligible.length < n) eligible = pool.filter((c) => !excluded.has(c.id));
    if (eligible.length < n) eligible = pool;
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
