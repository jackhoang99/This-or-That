"use client";

// Prison Escape — asymmetric cooperative challenge.
//
// 7×7 grid (8×8 hard mode). Prisoner starts bottom-left, exit
// top-right. A guard patrols the grid.
//
//   Sender (Lookout) — sees the FULL grid: prisoner, guard, exit.
//     Has 5 signal buttons: ←→↑↓ + WAIT (tells prisoner to hold).
//     Cannot move the prisoner directly.
//
//   Receiver (Prisoner) — sees the grid with their position + exit
//     but the GUARD IS HIDDEN. Must rely on partner's signals.
//     Has 4 directional movement buttons.
//
// Guard AI: after every prisoner move the guard takes 2 steps toward
// the prisoner, prioritizing horizontal movement first (like the
// screenshot reference). If the guard lands on the prisoner's cell,
// the prisoner bounces back to start (caught count increments).
//
// Win: prisoner reaches the exit cell.

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ChallengeRole } from "@/lib/versusChallenges";

type Cell = [number, number];
type Direction = "left" | "right" | "up" | "down";
type Signal = Direction | "wait";

const SIGNAL_MS = 900;

interface Props {
  roomId: string;
  myCouple: "A" | "B";
  myRole: ChallengeRole;
  challengeState: Record<string, unknown>;
  hardMode: boolean;
}

// Guard chases prisoner 2 steps, horizontal first.
function stepGuard(guard: Cell, target: Cell, gridW: number, gridH: number): Cell {
  let [gx, gy] = guard;
  for (let step = 0; step < 2; step++) {
    const dx = target[0] - gx;
    const dy = target[1] - gy;
    if (dx === 0 && dy === 0) break;
    // Horizontal priority
    if (dx !== 0) {
      gx += dx > 0 ? 1 : -1;
    } else {
      gy += dy > 0 ? 1 : -1;
    }
    gx = Math.max(0, Math.min(gridW - 1, gx));
    gy = Math.max(0, Math.min(gridH - 1, gy));
  }
  return [gx, gy];
}

export default function PrisonEscape({
  roomId,
  myCouple,
  myRole,
  challengeState,
}: Props) {
  const grid = challengeState.grid as
    | { width: number; height: number; exit: Cell }
    | undefined;
  const prisonerKey = myCouple === "A" ? "prisoner_A" : "prisoner_B";
  const guardKey = myCouple === "A" ? "guard_A" : "guard_B";
  const completedKey = myCouple === "A" ? "completed_A" : "completed_B";
  const caughtKey = myCouple === "A" ? "caught_A" : "caught_B";
  const prisoner = (challengeState[prisonerKey] as Cell | undefined) ?? [0, 6];
  const guard = (challengeState[guardKey] as Cell | undefined) ?? [3, 3];
  const completed = (challengeState[completedKey] as string | null) ?? null;
  const caught = (challengeState[caughtKey] as number | undefined) ?? 0;

  // Ephemeral signal channel.
  const signalChannel = `versus-${roomId}-couple${myCouple}-prison`;
  const [lastSignal, setLastSignal] = useState<Signal | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const ch = supabase
      .channel(signalChannel, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "sig" }, (msg) => {
        const p = msg.payload as { signal?: Signal };
        if (!p?.signal) return;
        setLastSignal(p.signal);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setLastSignal(null), SIGNAL_MS);
      })
      .subscribe();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      supabase.removeChannel(ch);
    };
  }, [signalChannel]);

  const sendSignal = (signal: Signal) => {
    supabase.channel(signalChannel).send({
      type: "broadcast",
      event: "sig",
      payload: { signal },
    });
    setLastSignal(signal);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setLastSignal(null), SIGNAL_MS);
  };

  const move = async (dir: Direction) => {
    if (!grid || completed) return;
    const [px, py] = prisoner;
    const next: Cell = [px, py];
    if (dir === "left" && px > 0) next[0] = px - 1;
    if (dir === "right" && px < grid.width - 1) next[0] = px + 1;
    if (dir === "up" && py > 0) next[1] = py - 1;
    if (dir === "down" && py < grid.height - 1) next[1] = py + 1;
    if (next[0] === px && next[1] === py) return;

    const { data: fresh } = await supabase
      .from("game_rooms")
      .select("challenge_state")
      .eq("id", roomId)
      .single();
    const cs = (fresh?.challenge_state as Record<string, unknown>) ?? {};
    if (cs[completedKey]) return;

    const curGuard = (cs[guardKey] as Cell) ?? guard;
    const newGuard = stepGuard(curGuard, next, grid.width, grid.height);
    const [ex, ey] = grid.exit;

    const patch: Record<string, unknown> = {
      [guardKey]: newGuard,
    };

    // Check if guard catches prisoner.
    if (newGuard[0] === next[0] && newGuard[1] === next[1]) {
      // Caught! Bounce prisoner back to start.
      const startCell: Cell = [0, grid.height - 1];
      patch[prisonerKey] = startCell;
      patch[caughtKey] = ((cs[caughtKey] as number | undefined) ?? 0) + 1;
    } else if (next[0] === ex && next[1] === ey) {
      // Escaped!
      patch[prisonerKey] = next;
      patch[completedKey] = new Date().toISOString();
    } else {
      patch[prisonerKey] = next;
    }

    await supabase
      .from("game_rooms")
      .update({ challenge_state: { ...cs, ...patch } })
      .eq("id", roomId);
  };

  if (!grid) {
    return <div className="text-center text-[10px] opacity-70">Loading…</div>;
  }

  if (myRole === "sender") {
    return (
      <div className="space-y-3">
        <GridView
          grid={grid}
          prisoner={prisoner}
          guard={guard}
          showGuard
          completed={!!completed}
        />
        <div className="grid grid-cols-2 gap-1.5">
          <SigBtn label="← LEFT" signal="left" last={lastSignal} onTap={sendSignal} />
          <SigBtn label="RIGHT →" signal="right" last={lastSignal} onTap={sendSignal} />
          <SigBtn label="↑ UP" signal="up" last={lastSignal} onTap={sendSignal} />
          <SigBtn label="DOWN ↓" signal="down" last={lastSignal} onTap={sendSignal} />
        </div>
        <SigBtn label="🛑 WAIT" signal="wait" last={lastSignal} onTap={sendSignal} tone="wait" />
        {caught > 0 && (
          <p className="text-[8px] text-center opacity-60">Caught {caught}× — bounced back to start</p>
        )}
      </div>
    );
  }

  // Receiver (Prisoner)
  return (
    <div className="space-y-3">
      <GridView
        grid={grid}
        prisoner={prisoner}
        guard={guard}
        showGuard={false}
        completed={!!completed}
      />
      {lastSignal && (
        <div
          className="pixel-border-sm rounded p-2 text-center text-[11px] font-bold animate-pulse"
          style={{
            background: lastSignal === "wait" ? "#ff8a80" : "#ffd6e7",
            color: lastSignal === "wait" ? "#fff" : "#993556",
          }}
        >
          {lastSignal === "wait" ? "🛑 WAIT!" : `GO ${lastSignal.toUpperCase()}`}
        </div>
      )}
      <div className="grid grid-cols-3 gap-1.5 max-w-[220px] mx-auto">
        <div />
        <ArrowBtn label="↑" onClick={() => move("up")} disabled={!!completed} />
        <div />
        <ArrowBtn label="←" onClick={() => move("left")} disabled={!!completed} />
        <div />
        <ArrowBtn label="→" onClick={() => move("right")} disabled={!!completed} />
        <div />
        <ArrowBtn label="↓" onClick={() => move("down")} disabled={!!completed} />
        <div />
      </div>
      {completed && (
        <div
          className="pixel-border rounded p-2 text-center text-[11px] font-bold bg-pink-light/60"
          style={{ color: "var(--pink-dark)" }}
        >
          🏃 ESCAPED!
        </div>
      )}
      {caught > 0 && !completed && (
        <p className="text-[8px] text-center text-coral">Caught {caught}× — back to start!</p>
      )}
    </div>
  );
}

// ---------- Grid ----------

function GridView({
  grid,
  prisoner,
  guard,
  showGuard,
  completed,
}: {
  grid: { width: number; height: number; exit: Cell };
  prisoner: Cell;
  guard: Cell;
  showGuard: boolean;
  completed: boolean;
}) {
  const [px, py] = prisoner;
  const [gx, gy] = guard;
  const [ex, ey] = grid.exit;
  return (
    <div
      className="grid gap-0.5 mx-auto p-1 pixel-border-sm rounded"
      style={{
        width: "min(320px, 90vw)",
        gridTemplateColumns: `repeat(${grid.width}, 1fr)`,
        background: "#2a2018",
      }}
    >
      {Array.from({ length: grid.width * grid.height }).map((_, i) => {
        const x = i % grid.width;
        const y = Math.floor(i / grid.width);
        const isPrisoner = x === px && y === py;
        const isGuard = showGuard && x === gx && y === gy;
        const isExit = x === ex && y === ey;
        return (
          <div
            key={i}
            className="aspect-square flex items-center justify-center pixel-border-sm rounded-sm"
            style={{
              background: isExit
                ? completed ? "#1d9e75" : "#5dcaa5"
                : "#3d3028",
              fontSize: 14,
            }}
          >
            {isPrisoner ? (
              <span title="You">🏃</span>
            ) : isGuard ? (
              <span title="Guard" className="opacity-90">👮</span>
            ) : isExit ? (
              <span title="Exit">🚪</span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

// ---------- Buttons ----------

function SigBtn({
  label,
  signal,
  last,
  onTap,
  tone,
}: {
  label: string;
  signal: Signal;
  last: Signal | null;
  onTap: (s: Signal) => void;
  tone?: "wait";
}) {
  const bg = tone === "wait" ? "bg-coral" : "bg-pink";
  return (
    <button
      onClick={() => onTap(signal)}
      className={`pixel-btn w-full py-3 text-[10px] text-white rounded transition-transform ${bg} ${
        last === signal ? "scale-[1.04] shadow-[0_0_0_3px_var(--pink-dark)]" : ""
      }`}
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
