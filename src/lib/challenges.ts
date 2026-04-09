// Personal "challenge" prompts. Each one is about a specific player — the
// target — and that player is the judge of whether their partner's guess is
// correct. The prompt uses `{name}` as a placeholder for the target's name.

export interface Challenge {
  id: number;
  prompt: string;
}

export interface StoredChallenge extends Challenge {
  target: 1 | 2;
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

export function getRandomChallenges(count: number): StoredChallenge[] {
  const shuffled = [...challenges].sort(() => Math.random() - 0.5).slice(0, count);
  // Alternate targets so each player takes turns being the judge.
  return shuffled.map((c, i) => ({
    ...c,
    target: (i % 2 === 0 ? 1 : 2) as 1 | 2,
  }));
}

export function resolveChallengePrompt(c: StoredChallenge, p1name: string, p2name: string | null): string {
  const name = c.target === 1 ? p1name : (p2name ?? "they");
  return c.prompt.replace("{name}", name);
}
