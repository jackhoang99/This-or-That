"use client";

// Word Sync — symmetric "telepathy" challenge.
//
// Both players see the same category prompt. Each types privately and
// taps SUBMIT. When both have submitted for an attempt, the answers
// reveal and compare case-insensitively. Match → couple wins. Mismatch
// → both inputs clear, attempt counter increments, up to 5 total.
//
// State shape on game_rooms.challenge_state (shared across both
// couples, keyed by couple letter):
//   {
//     category: string,
//     attempts_A: [{ p1, p2, synced }],
//     attempts_B: [...],
//     pending_A: { p1?: string, p2?: string },   // staged until both in
//     pending_B: { p1?: string, p2?: string },
//     completed_A: null | iso,
//     completed_B: null | iso,
//   }
//
// Win eval fires whenever a new attempt is materialized. Idempotent via
// .is("challenge_state->completed_A", null) guard on the update.

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const MAX_ATTEMPTS = 5;

interface Props {
  roomId: string;
  myPlayerNumber: 1 | 2 | 3 | 4;
  myCouple: "A" | "B";
  challengeState: Record<string, unknown>;
  hardMode: boolean;
  // Not a callback — VersusGame watches challenge_state.completed_*
  // over realtime and takes over once either couple completes. Props
  // kept here to match the Phase 1 spec interface.
}

interface Attempt {
  p1: string;
  p2: string;
  synced: boolean;
}

export default function WordSync({
  roomId,
  myPlayerNumber,
  myCouple,
  challengeState,
}: Props) {
  const category = (challengeState.category as string) ?? "A word";
  const myAttemptsKey = myCouple === "A" ? "attempts_A" : "attempts_B";
  const myPendingKey = myCouple === "A" ? "pending_A" : "pending_B";
  const myCompletedKey = myCouple === "A" ? "completed_A" : "completed_B";

  const attempts = (challengeState[myAttemptsKey] as Attempt[]) ?? [];
  const pending = (challengeState[myPendingKey] as Record<string, string>) ?? {};
  const completed = challengeState[myCompletedKey] as string | null;

  const myKey = myPlayerNumber === 1 || myPlayerNumber === 3 ? "p1" : "p2";
  const partnerKey = myKey === "p1" ? "p2" : "p1";

  const myPendingEntry = pending[myKey];
  const partnerPendingEntry = pending[partnerKey];

  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Clear local draft when attempts array grows (a failed attempt just
  // materialized, or we just synced).
  useEffect(() => {
    setDraft("");
  }, [attempts.length]);

  const attemptsLeft = Math.max(0, MAX_ATTEMPTS - attempts.length);
  const synced = attempts.some((a) => a.synced);
  const gameOver = !!completed || synced || attemptsLeft === 0;

  // Submit my partial answer. Two cases:
  //   1. Partner hasn't submitted yet → stage me into pending.
  //   2. Partner has submitted → both land, build an Attempt, clear pending,
  //      evaluate match, possibly write completed_*.
  const submit = async () => {
    if (gameOver || submitting || !draft.trim()) return;
    setSubmitting(true);
    try {
      const myAnswer = draft.trim();
      // Re-read current state to avoid racing on a stale snapshot. The
      // cost of one extra read vs. risking a lost attempt is fine.
      const { data: fresh } = await supabase
        .from("game_rooms")
        .select("challenge_state")
        .eq("id", roomId)
        .single();
      const cs = (fresh?.challenge_state as Record<string, unknown>) ?? {};
      const curPending = ((cs[myPendingKey] as Record<string, string>) ?? {});
      const curAttempts = ((cs[myAttemptsKey] as Attempt[]) ?? []);
      // Already completed by another write that raced us? Bail out.
      if (cs[myCompletedKey]) return;
      if (curAttempts.some((a) => a.synced)) return;
      if (curAttempts.length >= MAX_ATTEMPTS) return;

      const other = curPending[partnerKey];
      if (!other) {
        // Stage mine — partner hasn't submitted yet.
        const nextPending = { ...curPending, [myKey]: myAnswer };
        const nextCs = { ...cs, [myPendingKey]: nextPending };
        await supabase
          .from("game_rooms")
          .update({ challenge_state: nextCs })
          .eq("id", roomId);
        return;
      }

      // Both answers in — build an Attempt.
      const isSync =
        other.trim().toLowerCase() === myAnswer.toLowerCase();
      const newAttempt: Attempt = {
        p1: myKey === "p1" ? myAnswer : other,
        p2: myKey === "p2" ? myAnswer : other,
        synced: isSync,
      };
      const nextAttempts = [...curAttempts, newAttempt];
      const nextCs: Record<string, unknown> = {
        ...cs,
        [myAttemptsKey]: nextAttempts,
        [myPendingKey]: {}, // clear
      };
      // If synced: also write completed timestamp atomically.
      if (isSync) {
        nextCs[myCompletedKey] = new Date().toISOString();
      }
      await supabase
        .from("game_rooms")
        .update({ challenge_state: nextCs })
        .eq("id", roomId);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ChallengeBody
      category={category}
      attempts={attempts}
      synced={synced}
      draft={draft}
      setDraft={setDraft}
      submit={submit}
      submitting={submitting}
      attemptsLeft={attemptsLeft}
      myPendingEntry={myPendingEntry}
      partnerPendingEntry={partnerPendingEntry}
      gameOver={gameOver}
    />
  );
}

function ChallengeBody({
  category,
  attempts,
  synced,
  draft,
  setDraft,
  submit,
  submitting,
  attemptsLeft,
  myPendingEntry,
  partnerPendingEntry,
  gameOver,
}: {
  category: string;
  attempts: Attempt[];
  synced: boolean;
  draft: string;
  setDraft: (v: string) => void;
  submit: () => void;
  submitting: boolean;
  attemptsLeft: number;
  myPendingEntry: string | undefined;
  partnerPendingEntry: string | undefined;
  gameOver: boolean;
}) {
  const myLocked = !!myPendingEntry || gameOver;
  const partnerLocked = !!partnerPendingEntry;

  return (
    <div className="w-full max-w-md mx-auto space-y-3">
      {/* Prompt card */}
      <div className="pixel-border bg-white/95 rounded p-3 text-center">
        <p className="text-[8px] opacity-60 tracking-wide">THINK OF:</p>
        <p className="text-[13px] lg:text-sm font-bold mt-1" style={{ color: "var(--pink-dark)" }}>
          {category}
        </p>
        <p className="text-[8px] opacity-60 mt-2">
          Both type the same word. No talking. Attempts left: <b>{attemptsLeft}</b>
        </p>
      </div>

      {/* Input */}
      <div className="pixel-border bg-white/95 rounded p-3 space-y-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          placeholder="Type one word…"
          maxLength={24}
          disabled={myLocked}
          className="w-full px-3 py-3 text-[12px] text-center pixel-border-sm rounded bg-cream text-pink-dark placeholder:text-pink-dark/50 focus:outline-none focus:ring-2 focus:ring-pink disabled:opacity-50"
          autoFocus
        />
        <button
          onClick={submit}
          disabled={myLocked || submitting || !draft.trim()}
          className="pixel-btn w-full py-3 text-[10px] bg-pink text-white rounded disabled:opacity-50"
        >
          {myLocked ? "✓ Locked" : submitting ? "…" : "Submit"}
        </button>
        <p className="text-[8px] opacity-60 text-center">
          {myLocked && !partnerLocked && "Waiting for your partner…"}
          {!myLocked && partnerLocked && "Your partner is waiting on you."}
          {myLocked && partnerLocked && "Revealing…"}
          {!myLocked && !partnerLocked && "Neither locked in yet."}
        </p>
      </div>

      {/* Attempt history */}
      {attempts.length > 0 && (
        <div className="pixel-border-sm bg-white/80 rounded p-2 space-y-1">
          <p className="text-[8px] opacity-60 tracking-wide mb-1">ATTEMPTS</p>
          {attempts.map((a, i) => (
            <div
              key={i}
              className={`flex items-center justify-between text-[9px] px-1 py-0.5 rounded ${
                a.synced ? "bg-pink-light/50" : "bg-white"
              }`}
            >
              <span className="opacity-60">#{i + 1}</span>
              <span className="truncate">
                <b>{a.p1}</b> · <b>{a.p2}</b>
              </span>
              <span>{a.synced ? "🎯" : "✗"}</span>
            </div>
          ))}
        </div>
      )}

      {synced && (
        <div className="pixel-border bg-pink-light/60 rounded p-3 text-center text-[11px] font-bold" style={{ color: "var(--pink-dark)" }}>
          🎯 SYNCED! Both of you said the same word.
        </div>
      )}
      {!synced && attemptsLeft === 0 && (
        <div className="pixel-border bg-gray-100 rounded p-3 text-center text-[10px] opacity-70">
          Out of attempts. Better luck next round.
        </div>
      )}
    </div>
  );
}
