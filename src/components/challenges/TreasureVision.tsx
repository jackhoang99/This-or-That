"use client";

// Treasure Vision — asymmetric "navigate me to the chest" challenge.
//
// 7×7 grid. One cell holds the treasure. Roles:
//
//   Sender (Navigator)  — sees the full grid, including the chest.
//                         Taps 5 signal buttons (←→↑↓ and HOT). Signals
//                         broadcast to the Receiver; Sender cannot move.
//
//   Receiver (Explorer) — sees a blank grid with their character at the
//                         center. Sees which signal the Navigator sent
//                         last (pulses). Moves with 4 arrows. Stepping
//                         on the treasure writes completed_X timestamp.
//
// Signals are ephemeral (broadcast, no DB). Moves are persistent
// (game_rooms.challenge_state.explorerPos_A or _B via UPDATE).
//
// Hard mode (round 8): 3 decoy chest icons visible to the Navigator.
// Only one is real (real glows). Stepping on a decoy bounces the
// Explorer back — phase 1 implements the bounce; the -5s time penalty
// is an optional polish item (noted below but not wired to the timer
// yet; the timer anchor is round_started_at on the room, which a
// single-couple penalty can't modify without adding another jsonb
// column — deferred to Phase 5 polish).

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ChallengeRole } from "@/lib/versusChallenges";

type GridCell = [number, number];

interface Props {
  roomId: string;
  myPlayerNumber: 1 | 2 | 3 | 4;
  myCouple: "A" | "B";
  myRole: ChallengeRole;
  challengeState: Record<string, unknown>;
  hardMode: boolean;
}

type Direction = "left" | "right" | "up" | "down";
type Signal = Direction | "hot";

const PROXIMITY_HOT = 2; // Manhattan distance ≤ 2 = "hot"
const SIGNAL_PULSE_MS = 800;
const DECOY_BOUNCE_MS = 400;

export default function TreasureVision({
  roomId,
  myCouple,
  myRole,
  challengeState,
  hardMode,
}: Props) {
  const grid = challengeState.grid as {
    width: number;
    height: number;
    treasureCell: GridCell;
  } | undefined;
  const posKey = myCouple === "A" ? "explorerPos_A" : "explorerPos_B";
  const completedKey = myCouple === "A" ? "completed_A" : "completed_B";
  const explorerPos = (challengeState[posKey] as GridCell | undefined) ?? [3, 3];
  const decoys = (challengeState.decoys as GridCell[] | undefined) ?? [];
  const completed = (challengeState[completedKey] as string | null) ?? null;

  // Ephemeral signal channel — scoped per-couple so the other couple
  // can't see our signals. Separate from the versus room channel.
  const signalChannelName = `versus-${roomId}-couple${myCouple}-signals`;
  const [lastSignal, setLastSignal] = useState<Signal | null>(null);
  const lastSignalTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [bouncing, setBouncing] = useState(false);

  useEffect(() => {
    const ch = supabase
      .channel(signalChannelName, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "nav" }, (msg) => {
        const payload = msg.payload as { signal?: Signal };
        if (!payload?.signal) return;
        setLastSignal(payload.signal);
        if (lastSignalTimer.current) clearTimeout(lastSignalTimer.current);
        lastSignalTimer.current = setTimeout(() => {
          setLastSignal(null);
        }, SIGNAL_PULSE_MS);
      })
      .subscribe();
    return () => {
      if (lastSignalTimer.current) clearTimeout(lastSignalTimer.current);
      supabase.removeChannel(ch);
    };
  }, [signalChannelName]);

  // ----- Sender (Navigator) -----
  const sendSignal = (signal: Signal) => {
    supabase.channel(signalChannelName).send({
      type: "broadcast",
      event: "nav",
      payload: { signal },
    });
    // Also show on own screen for confirmation feedback.
    setLastSignal(signal);
    if (lastSignalTimer.current) clearTimeout(lastSignalTimer.current);
    lastSignalTimer.current = setTimeout(() => setLastSignal(null), SIGNAL_PULSE_MS);
  };

  // ----- Receiver (Explorer) -----
  // Moves explorer; decoy check + treasure check both evaluated against
  // current state. Guarded against post-completion writes.
  const move = async (dir: Direction) => {
    if (!grid || completed) return;
    const [x, y] = explorerPos;
    const next: GridCell = [x, y];
    if (dir === "left" && x > 0) next[0] = x - 1;
    if (dir === "right" && x < grid.width - 1) next[0] = x + 1;
    if (dir === "up" && y > 0) next[1] = y - 1;
    if (dir === "down" && y < grid.height - 1) next[1] = y + 1;
    if (next[0] === x && next[1] === y) return; // out of bounds

    // Decoy check (hard mode): bounce back.
    if (hardMode && decoys.some((d) => d[0] === next[0] && d[1] === next[1])) {
      setBouncing(true);
      setTimeout(() => setBouncing(false), DECOY_BOUNCE_MS);
      return;
    }

    const patch: Record<string, unknown> = { [posKey]: next };
    const isTreasure = grid.treasureCell[0] === next[0] && grid.treasureCell[1] === next[1];
    if (isTreasure) {
      patch[completedKey] = new Date().toISOString();
    }
    // Merge into challenge_state without overwriting the other couple's
    // pos. Re-read freshly so we don't clobber opponent progress.
    const { data: fresh } = await supabase
      .from("game_rooms")
      .select("challenge_state")
      .eq("id", roomId)
      .single();
    const cs = (fresh?.challenge_state as Record<string, unknown>) ?? {};
    // Idempotent guard — already completed? Skip.
    if (cs[completedKey]) return;
    const nextCs = { ...cs, ...patch };
    await supabase
      .from("game_rooms")
      .update({ challenge_state: nextCs })
      .eq("id", roomId);
  };

  if (!grid) {
    return <div className="text-center text-[10px] opacity-70">Loading challenge…</div>;
  }

  if (myRole === "sender") {
    return (
      <SenderView
        grid={grid}
        explorerPos={explorerPos}
        decoys={decoys}
        hardMode={hardMode}
        onSignal={sendSignal}
        lastSignal={lastSignal}
      />
    );
  }
  // Receiver
  return (
    <ReceiverView
      grid={grid}
      explorerPos={explorerPos}
      lastSignal={lastSignal}
      onMove={move}
      bouncing={bouncing}
      completed={!!completed}
    />
  );
}

// ---------- Sender ----------

function SenderView({
  grid,
  explorerPos,
  decoys,
  hardMode,
  onSignal,
  lastSignal,
}: {
  grid: { width: number; height: number; treasureCell: GridCell };
  explorerPos: GridCell;
  decoys: GridCell[];
  hardMode: boolean;
  onSignal: (s: Signal) => void;
  lastSignal: Signal | null;
}) {
  const [tx, ty] = grid.treasureCell;
  const [ex, ey] = explorerPos;
  const distance = Math.abs(ex - tx) + Math.abs(ey - ty);
  const proximityHot = distance <= PROXIMITY_HOT;

  return (
    <div className="space-y-3">
      <div className="text-center text-[9px] opacity-70">
        YOUR ROLE: <b>NAVIGATOR</b> — guide them to the chest
      </div>
      <GridView
        grid={grid}
        explorerPos={explorerPos}
        showTreasure
        decoys={hardMode ? decoys : []}
        showDecoys={hardMode}
      />
      <div className="grid grid-cols-2 gap-1.5">
        <SignalBtn label="← LEFT" active={lastSignal === "left"} onClick={() => onSignal("left")} />
        <SignalBtn label="RIGHT →" active={lastSignal === "right"} onClick={() => onSignal("right")} />
        <SignalBtn label="↑ UP" active={lastSignal === "up"} onClick={() => onSignal("up")} />
        <SignalBtn label="DOWN ↓" active={lastSignal === "down"} onClick={() => onSignal("down")} />
      </div>
      <SignalBtn
        label={proximityHot ? "🔥 HOT!" : "HOT (only when they're close)"}
        disabled={!proximityHot}
        active={lastSignal === "hot"}
        onClick={() => proximityHot && onSignal("hot")}
        tone="hot"
      />
    </div>
  );
}

// ---------- Receiver ----------

function ReceiverView({
  grid,
  explorerPos,
  lastSignal,
  onMove,
  bouncing,
  completed,
}: {
  grid: { width: number; height: number; treasureCell: GridCell };
  explorerPos: GridCell;
  lastSignal: Signal | null;
  onMove: (d: Direction) => void;
  bouncing: boolean;
  completed: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="text-center text-[9px] opacity-70">
        YOUR ROLE: <b>EXPLORER</b> — listen to your partner
      </div>
      <GridView
        grid={grid}
        explorerPos={explorerPos}
        showTreasure={false}
        decoys={[]}
        showDecoys={false}
        flash={bouncing}
      />

      {lastSignal && (
        <div
          className={`pixel-border-sm rounded p-2 text-center text-[11px] font-bold tracking-wider ${
            lastSignal === "hot"
              ? "bg-coral text-white animate-pulse"
              : "bg-pink-light/70 text-pink-dark"
          }`}
        >
          {lastSignal === "hot" ? "🔥 HOT!" : `GO ${lastSignal.toUpperCase()}`}
        </div>
      )}

      <div className="grid grid-cols-3 gap-1.5 max-w-[220px] mx-auto">
        <div />
        <ArrowBtn label="↑" onClick={() => onMove("up")} disabled={completed} />
        <div />
        <ArrowBtn label="←" onClick={() => onMove("left")} disabled={completed} />
        <div />
        <ArrowBtn label="→" onClick={() => onMove("right")} disabled={completed} />
        <div />
        <ArrowBtn label="↓" onClick={() => onMove("down")} disabled={completed} />
        <div />
      </div>

      {completed && (
        <div className="pixel-border bg-pink-light/60 rounded p-2 text-center text-[11px] font-bold" style={{ color: "var(--pink-dark)" }}>
          🎉 FOUND IT!
        </div>
      )}
    </div>
  );
}

// ---------- Shared grid renderer ----------

function GridView({
  grid,
  explorerPos,
  showTreasure,
  decoys,
  showDecoys,
  flash,
}: {
  grid: { width: number; height: number; treasureCell: GridCell };
  explorerPos: GridCell;
  showTreasure: boolean;
  decoys: GridCell[];
  showDecoys: boolean;
  flash?: boolean;
}) {
  const [tx, ty] = grid.treasureCell;
  const [ex, ey] = explorerPos;
  const decoySet = new Set(decoys.map((d) => `${d[0]},${d[1]}`));
  return (
    <div
      className={`grid gap-0.5 mx-auto bg-cream p-1 pixel-border-sm rounded ${flash ? "animate-pulse" : ""}`}
      style={{
        width: "min(320px, 90vw)",
        gridTemplateColumns: `repeat(${grid.width}, 1fr)`,
      }}
    >
      {Array.from({ length: grid.width * grid.height }).map((_, i) => {
        const x = i % grid.width;
        const y = Math.floor(i / grid.width);
        const isExplorer = x === ex && y === ey;
        const isTreasure = showTreasure && x === tx && y === ty;
        const isDecoy = showDecoys && decoySet.has(`${x},${y}`);
        return (
          <div
            key={i}
            className="aspect-square flex items-center justify-center text-base pixel-border-sm bg-white/70 rounded-sm"
            title={isExplorer ? "Explorer" : isTreasure ? "Treasure" : isDecoy ? "Decoy" : ""}
          >
            {isExplorer ? (
              "🚶"
            ) : isTreasure ? (
              <span className="animate-pulse">🎁</span>
            ) : isDecoy ? (
              <span className="opacity-40">📦</span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function SignalBtn({
  label,
  onClick,
  active,
  disabled,
  tone,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  tone?: "hot";
}) {
  const bg = tone === "hot" ? "bg-coral" : "bg-pink";
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`pixel-btn w-full py-3 text-[10px] text-white rounded disabled:opacity-40 transition-transform ${bg} ${active ? "scale-[1.04] shadow-[0_0_0_3px_var(--pink-dark)]" : ""}`}
    >
      {label}
    </button>
  );
}

function ArrowBtn({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="pixel-btn w-full aspect-square text-[14px] bg-purple text-white rounded disabled:opacity-40"
    >
      {label}
    </button>
  );
}
