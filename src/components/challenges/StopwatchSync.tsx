"use client";

// Stopwatch Sync — symmetric "stop at the same time" challenge.
//
// Both players see a shared timer counting up from 0.00 since
// round_started_at (anchored across all 4 clients). Each has one big
// STOP button. Tap → your time locks in. Once both players in a
// couple have stopped, the gap in ms is computed. Smallest gap wins
// the round; if neither couple has stopped by 30s, closest-gap so far
// wins.
//
// State shape on game_rooms.challenge_state:
//   stopTimes_A: { p1: iso|null, p2: iso|null }
//   stopTimes_B: { ... }
//   completed_A: iso|null   (set when both p1 + p2 have stopped)
//   completed_B: iso|null

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Props {
  roomId: string;
  myPlayerNumber: 1 | 2 | 3 | 4;
  myCouple: "A" | "B";
  challengeState: Record<string, unknown>;
  roundStartedAt?: string | null;
}

type StopTimes = { p1: string | null; p2: string | null };

export default function StopwatchSync({
  roomId,
  myPlayerNumber,
  myCouple,
  challengeState,
  roundStartedAt,
}: Props) {
  const stopKey = myCouple === "A" ? "stopTimes_A" : "stopTimes_B";
  const completedKey = myCouple === "A" ? "completed_A" : "completed_B";
  const stopTimes = (challengeState[stopKey] as StopTimes | undefined) ?? { p1: null, p2: null };
  const completed = (challengeState[completedKey] as string | null) ?? null;

  const myKey: "p1" | "p2" = myPlayerNumber === 1 || myPlayerNumber === 3 ? "p1" : "p2";
  const partnerKey: "p1" | "p2" = myKey === "p1" ? "p2" : "p1";
  const myStop = stopTimes[myKey];
  const partnerStop = stopTimes[partnerKey];

  // Live-ticking clock anchored to round_started_at.
  const startedAtMs = roundStartedAt ? new Date(roundStartedAt).getTime() : Date.now();
  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => {
    if (myStop && partnerStop) return;
    const id = setInterval(() => setNowMs(Date.now()), 40);
    return () => clearInterval(id);
  }, [myStop, partnerStop]);

  const elapsedMs = Math.max(0, nowMs - startedAtMs);
  const displayMs = myStop
    ? new Date(myStop).getTime() - startedAtMs
    : elapsedMs;

  const stop = async () => {
    if (myStop || completed) return;
    // Re-read state to avoid clobbering my partner's stop time.
    const { data: fresh } = await supabase
      .from("game_rooms")
      .select("challenge_state")
      .eq("id", roomId)
      .single();
    const cs = (fresh?.challenge_state as Record<string, unknown>) ?? {};
    const curStops = ((cs[stopKey] as StopTimes) ?? { p1: null, p2: null });
    if (curStops[myKey]) return;
    const nowIso = new Date().toISOString();
    const nextStops: StopTimes = { ...curStops, [myKey]: nowIso };
    const bothStopped = nextStops.p1 != null && nextStops.p2 != null;
    const patch: Record<string, unknown> = { [stopKey]: nextStops };
    if (bothStopped && !cs[completedKey]) {
      patch[completedKey] = nowIso;
    }
    await supabase
      .from("game_rooms")
      .update({ challenge_state: { ...cs, ...patch } })
      .eq("id", roomId);
  };

  // Compute couple gap (once both have stopped).
  const myMs = myStop ? new Date(myStop).getTime() - startedAtMs : null;
  const partnerMs = partnerStop ? new Date(partnerStop).getTime() - startedAtMs : null;
  const gapMs =
    myMs != null && partnerMs != null ? Math.abs(myMs - partnerMs) : null;

  return (
    <div className="space-y-4 text-center">
      {/* Big timer display — 0.00 format */}
      <div
        className="pixel-border mx-auto rounded flex items-center justify-center"
        style={{
          width: 220,
          height: 90,
          background: myStop ? "#fef5d2" : "#1f1126",
          color: myStop ? "#7a4a00" : "#ef9f27",
          fontSize: 36,
          fontWeight: 700,
          fontFamily: "var(--font-pixel), monospace",
        }}
      >
        {(displayMs / 1000).toFixed(2)}s
      </div>

      {/* Partner status */}
      <div className="flex items-center justify-center gap-2 text-[9px] opacity-70">
        <span>Partner:</span>
        <span className="pixel-border-sm bg-cream rounded px-2 py-0.5 tabular-nums">
          {partnerStop
            ? `${((new Date(partnerStop).getTime() - startedAtMs) / 1000).toFixed(2)}s ✓`
            : "still running…"}
        </span>
      </div>

      {/* STOP button */}
      <button
        onClick={stop}
        disabled={!!myStop || !!completed}
        className="pixel-btn w-full rounded bg-coral text-white disabled:opacity-40"
        style={{ minHeight: 80, fontSize: 20, fontWeight: 700, letterSpacing: "0.1em" }}
      >
        {myStop ? "LOCKED" : "STOP"}
      </button>

      {/* Gap reveal */}
      {gapMs != null && (
        <div
          className={`pixel-border-sm rounded p-3 text-[11px] font-bold ${
            gapMs < 200 ? "bg-pink-light/60" : gapMs < 800 ? "bg-yellow/30" : "bg-cream"
          }`}
          style={{ color: "var(--pink-dark)" }}
        >
          Gap: <span className="tabular-nums">{gapMs}ms</span>
          {gapMs < 200 && " — locked in!"}
          {gapMs >= 200 && gapMs < 800 && " — close!"}
          {gapMs >= 800 && " — room to tighten"}
        </div>
      )}

      <p className="text-[8px] opacity-60">
        Stop the clock at the same moment. Smaller gap = win.
      </p>
    </div>
  );
}
