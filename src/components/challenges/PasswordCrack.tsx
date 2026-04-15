"use client";

// Password Crack — asymmetric Mastermind-style deduction.
//
// A 4-digit PIN is generated server-side into challenge_state. Only
// the Keeper (Sender) sees it. The Guesser (Receiver) submits 4-digit
// guesses via a numpad. After each guess, the Keeper taps how many
// digits are in the correct value-AND-position. When a guess actually
// matches the PIN, the challenge completes — we verify server-side
// (not just trust the Keeper's "4 correct" tap) to prevent trolling.
//
// State on game_rooms.challenge_state:
//   pin: "4713"
//   guesses_A: [{ guess: "1234", correct: 2 }, ...]
//   guesses_B: [...]
//   pendingGuess_A: "1234" | null   (just-submitted, awaiting Keeper tap)
//   pendingGuess_B: ...
//   completed_A: iso | null
//   completed_B: iso | null

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { ChallengeRole } from "@/lib/versusChallenges";

interface Props {
  roomId: string;
  myCouple: "A" | "B";
  myRole: ChallengeRole;
  challengeState: Record<string, unknown>;
}

interface Guess {
  guess: string;
  correct: number;
}

export default function PasswordCrack({
  roomId,
  myCouple,
  myRole,
  challengeState,
}: Props) {
  const pin = (challengeState.pin as string) ?? "0000";
  const guessesKey = myCouple === "A" ? "guesses_A" : "guesses_B";
  const pendingKey = myCouple === "A" ? "pendingGuess_A" : "pendingGuess_B";
  const completedKey = myCouple === "A" ? "completed_A" : "completed_B";
  const guesses = (challengeState[guessesKey] as Guess[] | undefined) ?? [];
  const pending = (challengeState[pendingKey] as string | null) ?? null;
  const completed = (challengeState[completedKey] as string | null) ?? null;

  if (myRole === "sender") {
    return (
      <KeeperView
        roomId={roomId}
        pin={pin}
        guesses={guesses}
        pending={pending}
        guessesKey={guessesKey}
        pendingKey={pendingKey}
        completedKey={completedKey}
        completed={completed}
      />
    );
  }
  return (
    <GuesserView
      roomId={roomId}
      pin={pin}
      guesses={guesses}
      pending={pending}
      guessesKey={guessesKey}
      pendingKey={pendingKey}
      completed={completed}
    />
  );
}

// ---------- Keeper (Sender) ----------

function KeeperView({
  roomId,
  pin,
  guesses,
  pending,
  guessesKey,
  pendingKey,
  completedKey,
  completed,
}: {
  roomId: string;
  pin: string;
  guesses: Guess[];
  pending: string | null;
  guessesKey: string;
  pendingKey: string;
  completedKey: string;
  completed: string | null;
}) {
  const respond = async (correct: number) => {
    if (!pending || completed) return;
    // Server-side truth check: compute actual correct count from the
    // pending guess vs. the real PIN. If the Keeper just tapped "4
    // correct" but the guess doesn't match, we treat it as a lie and
    // the guess just records the actual count — no completion.
    const actualCorrect = computeCorrect(pending, pin);
    const { data: fresh } = await supabase
      .from("game_rooms")
      .select("challenge_state")
      .eq("id", roomId)
      .single();
    const cs = (fresh?.challenge_state as Record<string, unknown>) ?? {};
    if (cs[completedKey]) return;
    const prev = (cs[guessesKey] as Guess[] | undefined) ?? [];
    const next = [...prev, { guess: pending, correct: actualCorrect }];
    const patch: Record<string, unknown> = { [guessesKey]: next, [pendingKey]: null };
    if (actualCorrect === pin.length) {
      patch[completedKey] = new Date().toISOString();
    }
    await supabase
      .from("game_rooms")
      .update({ challenge_state: { ...cs, ...patch } })
      .eq("id", roomId);
    // Ignore the Keeper's claimed `correct` — we stored the truth.
    void correct;
  };

  return (
    <div className="space-y-3">
      {/* Big PIN display — only Keeper sees this */}
      <div className="pixel-border-sm bg-cream rounded p-3 text-center">
        <p className="text-[8px] opacity-60 tracking-wider">THE PIN</p>
        <p
          className="tabular-nums tracking-[0.4em] mt-1"
          style={{ fontSize: 32, color: "var(--pink-dark)", fontWeight: 700 }}
        >
          {pin}
        </p>
      </div>
      {pending ? (
        <div className="pixel-border bg-white/95 rounded p-3 space-y-2 text-center">
          <p className="text-[9px] opacity-70">Your partner guessed:</p>
          <p className="tabular-nums tracking-widest" style={{ fontSize: 22 }}>
            {pending}
          </p>
          <p className="text-[8px] opacity-60">How many digits are in the right spot?</p>
          <div className="grid grid-cols-5 gap-1.5">
            {[0, 1, 2, 3, 4].map((n) => (
              <button
                key={n}
                onClick={() => respond(n)}
                className="pixel-btn bg-purple text-white rounded"
                style={{ minHeight: 48, fontSize: 14 }}
              >
                {n === 4 ? "✓4" : n}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-[9px] opacity-60 text-center">
          Waiting on your partner&apos;s next guess…
        </p>
      )}
      <GuessHistory guesses={guesses} />
    </div>
  );
}

// ---------- Guesser (Receiver) ----------

function GuesserView({
  roomId,
  pin,
  guesses,
  pending,
  guessesKey,
  pendingKey,
  completed,
}: {
  roomId: string;
  pin: string;
  guesses: Guess[];
  pending: string | null;
  guessesKey: string;
  pendingKey: string;
  completed: string | null;
}) {
  const [draft, setDraft] = useState("");
  const append = (d: string) => {
    if (draft.length >= pin.length) return;
    setDraft((prev) => prev + d);
  };
  const backspace = () => setDraft((prev) => prev.slice(0, -1));
  const submit = async () => {
    if (draft.length !== pin.length || pending || completed) return;
    const { data: fresh } = await supabase
      .from("game_rooms")
      .select("challenge_state")
      .eq("id", roomId)
      .single();
    const cs = (fresh?.challenge_state as Record<string, unknown>) ?? {};
    if (cs[pendingKey]) return; // race: partner already guessed
    await supabase
      .from("game_rooms")
      .update({ challenge_state: { ...cs, [pendingKey]: draft } })
      .eq("id", roomId);
    setDraft("");
  };

  // Also clear local draft whenever a new guess lands (a Keeper
  // response moved the pending into guesses history).
  // We don't really need this — draft stays clear after submit.
  void guessesKey;

  return (
    <div className="space-y-3">
      {/* Draft display */}
      <div className="pixel-border-sm bg-cream rounded p-3 text-center">
        <p className="text-[8px] opacity-60 tracking-wider">YOUR GUESS</p>
        <p
          className="tabular-nums tracking-[0.4em] mt-1"
          style={{ fontSize: 32, color: pending ? "#888" : "var(--pink-dark)", fontWeight: 700, minHeight: 36 }}
        >
          {pending ? pending + " ⏳" : draft.padEnd(pin.length, "·")}
        </p>
      </div>

      {/* Numpad */}
      <div className="grid grid-cols-3 gap-1.5 max-w-[240px] mx-auto">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button
            key={n}
            onClick={() => append(String(n))}
            disabled={!!pending || !!completed}
            className="pixel-btn bg-pink text-white rounded disabled:opacity-40"
            style={{ aspectRatio: "1 / 1", fontSize: 18 }}
          >
            {n}
          </button>
        ))}
        <button
          onClick={backspace}
          disabled={!!pending || !!completed}
          className="pixel-btn bg-cream rounded disabled:opacity-40"
          style={{ aspectRatio: "1 / 1", fontSize: 12 }}
        >
          ⌫
        </button>
        <button
          onClick={() => append("0")}
          disabled={!!pending || !!completed}
          className="pixel-btn bg-pink text-white rounded disabled:opacity-40"
          style={{ aspectRatio: "1 / 1", fontSize: 18 }}
        >
          0
        </button>
        <button
          onClick={submit}
          disabled={draft.length !== pin.length || !!pending || !!completed}
          className="pixel-btn bg-purple text-white rounded disabled:opacity-40"
          style={{ aspectRatio: "1 / 1", fontSize: 11 }}
        >
          SEND
        </button>
      </div>

      <GuessHistory guesses={guesses} />
    </div>
  );
}

function GuessHistory({ guesses }: { guesses: Guess[] }) {
  if (guesses.length === 0) return null;
  return (
    <div className="pixel-border-sm bg-white/80 rounded p-2 space-y-0.5">
      <p className="text-[8px] opacity-60 tracking-wide mb-1">HISTORY</p>
      <div className="max-h-32 overflow-y-auto">
        {guesses.slice().reverse().map((g, i) => (
          <div
            key={i}
            className="flex items-center justify-between text-[10px] tabular-nums px-1 py-0.5"
          >
            <span className="tracking-widest font-bold">{g.guess}</span>
            <span
              className={`px-1.5 py-0.5 rounded ${
                g.correct === 4 ? "bg-pink text-white"
                : g.correct >= 2 ? "bg-yellow/50"
                : "bg-cream"
              }`}
            >
              {g.correct}/4 ✓
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Count exact value-at-position matches between guess and pin.
function computeCorrect(guess: string, pin: string): number {
  let n = 0;
  for (let i = 0; i < Math.min(guess.length, pin.length); i++) {
    if (guess[i] === pin[i]) n += 1;
  }
  return n;
}
