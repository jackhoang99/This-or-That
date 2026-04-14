"use client";

import { useEffect, useRef, useState } from "react";

interface PixelHeartProps {
  percentage: number;
  animClass?: string;
  size?: "default" | "large";
  // Love-journey tier: 1 → max displayed points is 1000, 2 → 2000, etc.
  tier?: number;
  label?: string;
}

// Original 13×11 chunky pixel heart. Interior cells ("F") fill from the
// bottom up in discrete row-sized steps so the level snaps cleanly between
// a small number of visual states (empty → pointer → half → full).
const HEART_SHAPE = [
  "..XXX...XXX..",
  ".XFFFX.XFFFX.",
  "XFFFFFXFFFFFX",
  "XFFFFFFFFFFFX",
  "XFFFFFFFFFFFX",
  ".XFFFFFFFFFX.",
  "..XFFFFFFFX..",
  "...XFFFFFX...",
  "....XFFFX....",
  ".....XFX.....",
  "......X......",
];

const ROWS = HEART_SHAPE.length; // 11
const COLS = HEART_SHAPE[0].length; // 13
const FILL_ROWS = 9; // rows 1..9 contain interior cells

const OUTLINE = "#4a3548";
const FILLED = "#ff6b9d";       // pink (matches --pink)
const FILLED_SHADE = "#e84578"; // darker pink waterline (matches --pink-dark)
const EMPTY = "#ffffff";

// Milestone thresholds for the Love Journey. Points are displayed as
// percentage × 10 (so heart_score 20 = 200 points, 50 = 500, 100 = 1000).
// Four milestones, evenly spaced along the journey bar.
const MILESTONES = [25, 50, 75, 100];

// Chunky 13×13 pixel five-pointed star — matches the reference pixel-art
// style (yellow fill, dark outline, darker shade on bottom-right, tiny
// white highlight on the upper-left).
const STAR_SHAPE = [
  "......XX.....",
  ".....XYYX....",
  ".....XYYX....",
  "....XYYYYX...",
  "XXXXXYYYYXXXX",
  "XYYYYWYYYYYYX",
  "XYYYYYYYYYYDX",
  ".XYYYYYYYYDX.",
  "..XYYYYYYYX..",
  "..XYYYYYYYX..",
  ".XYYYXXYYYDX.",
  "XYYXX..XXYYDX",
  "XXX......XXXX",
];

function Star({ active, big = false }: { active: boolean; big?: boolean }) {
  const FILL = active ? "#ffd84a" : "#d8d8d8";
  const SHADE = active ? "#e6a510" : "#a8a8a8";
  const OUTLINE_C = active ? "#2a1f28" : "#6b6b6b";
  const HIGHLIGHT = "#ffffff";
  const rows = STAR_SHAPE.length;
  const cols = STAR_SHAPE[0].length;
  const cells: React.ReactNode[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const c = STAR_SHAPE[y][x];
      if (c === ".") continue;
      const fill =
        c === "X" ? OUTLINE_C : c === "D" ? SHADE : c === "W" ? HIGHLIGHT : FILL;
      cells.push(<rect key={`s-${x}-${y}`} x={x} y={y} width="1" height="1" fill={fill} />);
    }
  }
  const sizeCls = big
    ? "w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 shrink-0"
    : "w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 shrink-0";
  return (
    <svg
      viewBox={`0 0 ${cols} ${rows}`}
      className={sizeCls}
      shapeRendering="crispEdges"
      style={{ imageRendering: "pixelated" }}
    >
      {cells}
    </svg>
  );
}

export default function PixelHeart({ percentage, animClass = "", size = "default", tier = 1, label = "OUR LOVE JOURNEY" }: PixelHeartProps) {
  const clamped = Math.max(0, Math.min(100, percentage));

  // Animate the bar from 0 on first mount, then tween smoothly whenever the
  // score changes. We store the *displayed* percentage and ease it toward
  // the real one with a requestAnimationFrame loop so the fill, the heart
  // fill-level and the star activations all advance together instead of
  // snapping between states.
  const [displayed, setDisplayed] = useState(0);
  const rafRef = useRef<number | null>(null);
  useEffect(() => {
    const from = displayed;
    const to = clamped;
    if (from === to) return;
    const start = performance.now();
    const duration = Math.min(1600, 400 + Math.abs(to - from) * 25);
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // easeOutCubic — feels bouncy without overshoot
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayed(from + (to - from) * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clamped]);

  const shown = displayed;
  // Cumulative display: prior tiers contribute their full 1000 points
  // so the bar / label keep climbing instead of resetting to 0 when a
  // tier completes. Tier 1 goes 0→1000; tier 2 continues 1000→2000; etc.
  const tierMax = Math.max(1, tier) * 1000;
  const prevTiersPoints = Math.max(0, (tier - 1)) * 1000;
  const points = Math.round(prevTiersPoints + (shown / 100) * 1000);
  // Fill% drives both the rainbow bar width and the heart water line.
  // We use the cumulative fill so stars + heart level match the label.
  const cumulativePct = (points / tierMax) * 100;
  const fillPct = Math.max(0, Math.min(100, cumulativePct));
  const fillRows = Math.round((fillPct / 100) * FILL_ROWS);
  const fillThresholdY = FILL_ROWS + 1 - fillRows;
  const large = size === "large";
  const titleCls = large
    ? "text-[10px] sm:text-xs lg:text-sm tracking-[0.25em]"
    : "text-[7px] sm:text-[9px] tracking-[0.2em]";
  const barWrapCls = large
    ? "relative flex items-center justify-center w-56 sm:w-72 lg:w-80"
    : "relative flex items-center justify-center w-28 sm:w-36 lg:w-44";
  const barHeightCls = large ? "h-3 sm:h-4 lg:h-5" : "h-2 sm:h-3";
  const heartCls = large
    ? "relative z-10 w-16 sm:w-20 lg:w-24 h-auto drop-shadow-[1px_1px_0_rgba(74,53,72,0.6)]"
    : "relative z-10 w-12 sm:w-14 lg:w-16 h-auto drop-shadow-[1px_1px_0_rgba(74,53,72,0.6)]";
  const pointsCls = large
    ? "text-sm sm:text-base font-bold"
    : "text-[10px] sm:text-xs font-bold";

  const cells: React.ReactNode[] = [];
  for (let y = 0; y < ROWS; y++) {
    const row = HEART_SHAPE[y];
    for (let x = 0; x < COLS; x++) {
      const c = row[x];
      if (c === ".") continue;
      if (c === "X") {
        cells.push(<rect key={`o-${x}-${y}`} x={x} y={y} width="1" height="1" fill={OUTLINE} />);
      } else {
        const filled = y >= fillThresholdY;
        const onEdge = filled && y === fillThresholdY;
        cells.push(
          <rect
            key={`f-${x}-${y}`}
            x={x}
            y={y}
            width="1"
            height="1"
            fill={filled ? (onEdge ? FILLED_SHADE : FILLED) : EMPTY}
          />
        );
      }
    }
  }

  return (
    <div className={`relative flex flex-col items-center ${animClass}`}>
      {/* Title sits up top with a slim gap so the inner milestone stars
          can float in the space between the title and the bar. */}
      <p className={`${titleCls} opacity-60 mb-3 lg:mb-4`}>
        {label}
      </p>

      {/* Bar + heart wrapper — four milestone stars sit along the bar at
          25/50/75/100% of the heart score. Flanking stars hug the bar
          ends; the two inner stars float above the track, pushed off-
          center so the heart (at 50%) doesn't occlude them. */}
      <div className="flex items-center gap-1 sm:gap-2">
        <Star active={fillPct >= MILESTONES[0]} big={large} />

        <div className={barWrapCls}>
          {/* Inner milestone markers — positioned above the bar (not on
              the center line) so the heart can't hide them. */}
          {[
            { pct: 30, milestone: MILESTONES[1] },
            { pct: 70, milestone: MILESTONES[2] },
          ].map(({ pct, milestone }) => (
            <div
              key={milestone}
              className="absolute z-20 pointer-events-none"
              style={{ left: `${pct}%`, bottom: "100%", transform: "translate(-50%, 85%)" }}
            >
              <Star active={fillPct >= milestone} big={large} />
            </div>
          ))}
          {/* Horizontal rainbow progress bar (track + fill) */}
          <div className={`absolute inset-x-0 top-1/2 -translate-y-1/2 z-0 pixel-border-sm rounded-full bg-white overflow-hidden ${barHeightCls}`}>
            <div
              className="h-full"
              style={{
                width: `${fillPct}%`,
                background:
                  "linear-gradient(90deg, #ef4444 0%, #f97316 20%, #facc15 40%, #22c55e 60%, #3b82f6 80%, #a855f7 100%)",
              }}
            />
          </div>

          {/* Heart — floats above the bar */}
          <svg
            viewBox={`0 0 ${COLS} ${ROWS}`}
            className={heartCls}
            shapeRendering="crispEdges"
            style={{ imageRendering: "pixelated" }}
          >
            {cells}
          </svg>
        </div>

        <Star active={fillPct >= MILESTONES[3]} big={large} />
      </div>

      <div className="mt-0.5 text-center">
        <span className={pointsCls} style={{ color: "var(--pink-dark)" }}>
          {points} / {tierMax}
        </span>
      </div>
    </div>
  );
}
