"use client";

// Password Crack — symmetric "both guess at the same time" challenge.
//
// A 4-digit PIN (5 in hard mode) is generated server-side into
// challenge_state.pin. Neither player sees the PIN — they each have
// a numpad and submit guesses independently. After each guess the
// game auto-computes exact-match count (value AND position, like
// Mastermind). Both players share a single guess history so they can
// coordinate without talking.
//
// Win: any guess that matches the PIN exactly. First couple where
// either player nails it wins the round.
//
// State on game_rooms.challenge_state:
//   pin: "4713"
//   pinLen: 4 | 5
//   guesses_A: [{ guess: "1234", correct: 2, by: "p1" }]
//   guesses_B: [...]
//   completed_A: iso | null
//   completed_B: iso | null

import { useState } from "react";
import { supabase } from "@/lib/supabase";

interface Guess {
  guess: string;
  correct: number;
  by?: string;
}

interface Props {
  roomId: string;
  myPlayerNumber: 1 | 2 | 3 | 4;
  myCouple: "A" | "B";
  myRole: string;
  challengeState: Record<string, unknown>;
}

function computeCorrect(guess: string, pin: string): number {
  let n = 0;
  for (let i = 0; i < Math.min(guess.length, pin.length); i++) {
    if (guess[i] === pin[i]) n += 1;
  }
  return n;
}

export default function PasswordCrack({
  roomId,
  myPlayerNumber,
  myCouple,
  challengeState,
}: Props) {
  const pinLen = (challengeState.pinLen as number | undefined) ?? 4;
  const guessesKey = myCouple === "A" ? "guesses_A" : "guesses_B";
  const completedKey = myCouple === "A" ? "completed_A" : "completed_B";
  const guesses = (challengeState[guessesKey] as Guess[] | undefined) ?? [];
  const completed = (challengeState[completedKey] as string | null) ?? null;

  const mySlotLabel = myPlayerNumber === 1 || myPlayerNumber === 3 ? "p1" : "p2";

  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const append = (d: string) => {
    if (draft.length >= pinLen) return;
    setDraft((prev) => prev + d);
  };
  const backspace = () => setDraft((prev) => prev.slice(0, -1));

  const submit = async () => {
    if (draft.length !== pinLen || submitting || completed) return;
    setSubmitting(true);
    try {
      // Re-read state to avoid clobbering partner's concurrent guess.
      const { data: fresh } = await supabase
        .from("game_rooms")
        .select("challenge_state")
        .eq("id", roomId)
        .single();
      const cs = (fresh?.challenge_state as Record<string, unknown>) ?? {};
      if (cs[completedKey]) return; // already won

      const pin = (cs.pin as string) ?? "0000";
      const correct = computeCorrect(draft, pin);
      const prev = (cs[guessesKey] as Guess[] | undefined) ?? [];
      const next = [...prev, { guess: draft, correct, by: mySlotLabel }];
      const patch: Record<string, unknown> = { [guessesKey]: next };

      if (correct === pin.length) {
        patch[completedKey] = new Date().toISOString();
      }

      await supabase
        .from("game_rooms")
        .update({ challenge_state: { ...cs, ...patch } })
        .eq("id", roomId);

      setDraft("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Draft display */}
      <div className="pixel-border-sm bg-cream rounded p-3 text-center">
        <p className="text-[8px] opacity-60 tracking-wider">
          {completed ? "CRACKED!" : `CRACK THE ${pinLen}-DIGIT CODE`}
        </p>
        <p
          className="tabular-nums tracking-[0.4em] mt-1"
          style={{
            fontSize: 32,
            color: completed ? "#1d9e75" : "var(--pink-dark)",
            fontWeight: 700,
            minHeight: 36,
          }}
        >
          {completed
            ? guesses[guesses.length - 1]?.guess ?? "✓"
            : draft.padEnd(pinLen, "·")}
        </p>
      </div>

      {/* Numpad — 3×4 grid. Both players can submit independently. */}
      {!completed && (
        <div className="grid grid-cols-3 gap-1.5 max-w-[240px] mx-auto">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button
              key={n}
              onClick={() => append(String(n))}
              disabled={submitting}
              className="pixel-btn bg-pink text-white rounded disabled:opacity-40"
              style={{ aspectRatio: "1 / 1", fontSize: 18 }}
            >
              {n}
            </button>
          ))}
          <button
            onClick={backspace}
            disabled={submitting}
            className="pixel-btn bg-cream rounded disabled:opacity-40"
            style={{ aspectRatio: "1 / 1", fontSize: 12 }}
          >
            ⌫
          </button>
          <button
            onClick={() => append("0")}
            disabled={submitting}
            className="pixel-btn bg-pink text-white rounded disabled:opacity-40"
            style={{ aspectRatio: "1 / 1", fontSize: 18 }}
          >
            0
          </button>
          <button
            onClick={submit}
            disabled={draft.length !== pinLen || submitting}
            className="pixel-btn bg-purple text-white rounded disabled:opacity-40"
            style={{ aspectRatio: "1 / 1", fontSize: 11 }}
          >
            {submitting ? "…" : "SEND"}
          </button>
        </div>
      )}

      {completed && (
        <div
          className="pixel-border rounded p-3 text-center text-[11px] font-bold bg-pink-light/60"
          style={{ color: "var(--pink-dark)" }}
        >
          🔓 CODE CRACKED!
        </div>
      )}

      {/* Shared guess history — both players see the same list,
          including who submitted each guess (p1 / p2 label). */}
      {guesses.length > 0 && (
        <div className="pixel-border-sm bg-white/80 rounded p-2 space-y-0.5">
          <p className="text-[8px] opacity-60 tracking-wide mb-1">
            GUESSES ({guesses.length})
          </p>
          <div className="max-h-40 overflow-y-auto space-y-0.5">
            {guesses.slice().reverse().map((g, i) => (
              <div
                key={i}
                className="flex items-center justify-between text-[10px] tabular-nums px-1 py-0.5"
              >
                <span className="flex items-center gap-1.5">
                  <span
                    className="pixel-border-sm rounded px-1 py-0.5"
                    style={{
                      fontSize: 7,
                      background: g.by === mySlotLabel ? "#d4537e" : "#7f77dd",
                      color: "#fff",
                    }}
                  >
                    {g.by === mySlotLabel ? "you" : "partner"}
                  </span>
                  <span className="tracking-widest font-bold">{g.guess}</span>
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] ${
                    g.correct === pinLen
                      ? "bg-pink text-white"
                      : g.correct >= Math.ceil(pinLen / 2)
                      ? "bg-yellow/50"
                      : "bg-cream"
                  }`}
                >
                  {g.correct}/{pinLen} ✓
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-[8px] opacity-60 text-center">
        Both partners guess. Feedback is shared. First to crack it wins.
      </p>
    </div>
  );
}
