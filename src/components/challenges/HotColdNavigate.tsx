"use client";

// Hot / Cold — asymmetric deduction challenge.
//
// 6×6 grid, random star cell. Sender sees the star; Receiver doesn't.
// After every Receiver move, Sender taps HOT (closer) or COLD (further).
// Visited cells on Receiver's side tint so they can see their search
// pattern. Win when Receiver's cursor lands on the star cell.
//
// State on game_rooms.challenge_state:
//   grid: { width:6, height:6, starCell: [x,y] }
//   cursor_A: [x,y]   cursor_B: [x,y]
//   visited_A: [[x,y],...]   visited_B: [[x,y],...]
//   lastDistance_A: number | null   lastDistance_B: number | null
//   completed_A: iso | null   completed_B: iso | null

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ChallengeRole } from "@/lib/versusChallenges";

type Cell = [number, number];
type Direction = "left" | "right" | "up" | "down";

interface Props {
  roomId: string;
  myCouple: "A" | "B";
  myRole: ChallengeRole;
  challengeState: Record<string, unknown>;
  hardMode: boolean;
}

const SIGNAL_MS = 1400;

export default function HotColdNavigate({
  roomId,
  myCouple,
  myRole,
  challengeState,
  hardMode,
}: Props) {
  const grid = challengeState.grid as
    | { width: number; height: number; starCell: Cell }
    | undefined;
  const cursorKey = myCouple === "A" ? "cursor_A" : "cursor_B";
  const visitedKey = myCouple === "A" ? "visited_A" : "visited_B";
  const completedKey = myCouple === "A" ? "completed_A" : "completed_B";
  const cursor = (challengeState[cursorKey] as Cell | undefined) ?? [3, 3];
  const visited = (challengeState[visitedKey] as Cell[] | undefined) ?? [];
  const completed = (challengeState[completedKey] as string | null) ?? null;

  // Ephemeral hot/cold signal channel.
  const signalChannel = `versus-${roomId}-couple${myCouple}-hotcold`;
  const [lastSignal, setLastSignal] = useState<"hot" | "cold" | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const ch = supabase
      .channel(signalChannel, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "hc" }, (msg) => {
        const p = msg.payload as { signal?: "hot" | "cold" };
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

  // Sender cooldown (hard mode only — 4s between signals).
  const [cooldownUntil, setCooldownUntil] = useState(0);

  const sendSignal = (signal: "hot" | "cold") => {
    if (hardMode && Date.now() < cooldownUntil) return;
    supabase.channel(signalChannel).send({
      type: "broadcast",
      event: "hc",
      payload: { signal },
    });
    setLastSignal(signal);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setLastSignal(null), SIGNAL_MS);
    if (hardMode) setCooldownUntil(Date.now() + 4000);
  };

  const move = async (dir: Direction) => {
    if (!grid || completed) return;
    const [x, y] = cursor;
    const next: Cell = [x, y];
    if (dir === "left" && x > 0) next[0] = x - 1;
    if (dir === "right" && x < grid.width - 1) next[0] = x + 1;
    if (dir === "up" && y > 0) next[1] = y - 1;
    if (dir === "down" && y < grid.height - 1) next[1] = y + 1;
    if (next[0] === x && next[1] === y) return;

    const { data: fresh } = await supabase
      .from("game_rooms")
      .select("challenge_state")
      .eq("id", roomId)
      .single();
    const cs = (fresh?.challenge_state as Record<string, unknown>) ?? {};
    if (cs[completedKey]) return;
    const patch: Record<string, unknown> = { [cursorKey]: next };
    // Track visited
    const prevVisited = (cs[visitedKey] as Cell[] | undefined) ?? [];
    if (!prevVisited.some((v) => v[0] === x && v[1] === y)) {
      patch[visitedKey] = [...prevVisited, [x, y]];
    }
    // Win check
    const [sx, sy] = (cs.grid as { starCell: Cell }).starCell;
    if (next[0] === sx && next[1] === sy) {
      patch[completedKey] = new Date().toISOString();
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
    const [sx, sy] = grid.starCell;
    const [cx, cy] = cursor;
    const manhattan = Math.abs(cx - sx) + Math.abs(cy - sy);
    const cooldownActive = hardMode && Date.now() < cooldownUntil;
    return (
      <div className="space-y-3">
        <GridView grid={grid} cursor={cursor} visited={[]} showStar />
        <div className="text-[9px] opacity-70 text-center">
          Distance: <b>{manhattan}</b>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => sendSignal("hot")}
            disabled={cooldownActive}
            className="pixel-btn bg-coral text-white rounded disabled:opacity-40"
            style={{
              minHeight: 64,
              fontSize: 14,
              transform: lastSignal === "hot" ? "scale(1.04)" : undefined,
              boxShadow: lastSignal === "hot" ? "0 0 0 3px var(--pink-dark)" : undefined,
            }}
          >
            🔥 HOT
          </button>
          <button
            onClick={() => sendSignal("cold")}
            disabled={cooldownActive}
            className="pixel-btn bg-baby-blue text-white rounded disabled:opacity-40"
            style={{
              minHeight: 64,
              fontSize: 14,
              transform: lastSignal === "cold" ? "scale(1.04)" : undefined,
              boxShadow: lastSignal === "cold" ? "0 0 0 3px #7f77dd" : undefined,
              color: "#124a7a",
            }}
          >
            ❄️ COLD
          </button>
        </div>
        {hardMode && cooldownActive && (
          <p className="text-[8px] opacity-60 text-center">cooldown…</p>
        )}
      </div>
    );
  }

  // Receiver
  return (
    <div className="space-y-3">
      <GridView grid={grid} cursor={cursor} visited={visited} showStar={false} />
      {lastSignal && (
        <div
          className="pixel-border-sm rounded p-2 text-center text-[11px] font-bold animate-pulse"
          style={{
            background: lastSignal === "hot" ? "#ff8a80" : "#a8d8ea",
            color: lastSignal === "hot" ? "#fff" : "#124a7a",
          }}
        >
          {lastSignal === "hot" ? "🔥 HOT!" : "❄️ COLD"}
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
          ⭐ FOUND IT!
        </div>
      )}
    </div>
  );
}

function GridView({
  grid,
  cursor,
  visited,
  showStar,
}: {
  grid: { width: number; height: number; starCell: Cell };
  cursor: Cell;
  visited: Cell[];
  showStar: boolean;
}) {
  const [sx, sy] = grid.starCell;
  const [cx, cy] = cursor;
  const visitedSet = new Set(visited.map((v) => `${v[0]},${v[1]}`));
  return (
    <div
      className="grid gap-0.5 mx-auto bg-cream p-1 pixel-border-sm rounded"
      style={{
        width: "min(280px, 90vw)",
        gridTemplateColumns: `repeat(${grid.width}, 1fr)`,
      }}
    >
      {Array.from({ length: grid.width * grid.height }).map((_, i) => {
        const x = i % grid.width;
        const y = Math.floor(i / grid.width);
        const isCursor = x === cx && y === cy;
        const isStar = showStar && x === sx && y === sy;
        const isVisited = visitedSet.has(`${x},${y}`);
        return (
          <div
            key={i}
            className="aspect-square flex items-center justify-center text-base pixel-border-sm rounded-sm"
            style={{
              background: isVisited ? "rgba(212,83,126,0.12)" : "rgba(255,255,255,0.7)",
            }}
          >
            {isCursor ? "◆" : isStar ? <span className="text-yellow animate-pulse">★</span> : null}
          </div>
        );
      })}
    </div>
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
