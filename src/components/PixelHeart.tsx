"use client";

interface PixelHeartProps {
  percentage: number;
  animClass?: string;
  size?: "default" | "large";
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

// Tiny 5×5 pixel star used at both ends of the bar. Filled when the
// corresponding milestone has been reached.
function Star({ active }: { active: boolean }) {
  const color = active ? "#ffd54f" : "#d8d8d8";
  const border = active ? "#b77c00" : "#9a9a9a";
  return (
    <svg
      viewBox="0 0 7 7"
      className="w-3 h-3 sm:w-4 sm:h-4 shrink-0"
      shapeRendering="crispEdges"
      style={{ imageRendering: "pixelated" }}
    >
      {/* outline */}
      <rect x="3" y="0" width="1" height="1" fill={border} />
      <rect x="2" y="1" width="3" height="1" fill={border} />
      <rect x="0" y="2" width="7" height="1" fill={border} />
      <rect x="1" y="3" width="5" height="1" fill={border} />
      <rect x="1" y="4" width="5" height="1" fill={border} />
      <rect x="0" y="5" width="2" height="1" fill={border} />
      <rect x="5" y="5" width="2" height="1" fill={border} />
      {/* fill */}
      <rect x="3" y="1" width="1" height="1" fill={color} />
      <rect x="2" y="2" width="3" height="1" fill={color} />
      <rect x="1" y="2" width="5" height="1" fill={color} />
      <rect x="2" y="3" width="3" height="1" fill={color} />
      <rect x="2" y="4" width="3" height="1" fill={color} />
    </svg>
  );
}

export default function PixelHeart({ percentage, animClass = "", size = "default" }: PixelHeartProps) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const points = Math.round(clamped * 10); // 0..1000
  const fillRows = Math.round((clamped / 100) * FILL_ROWS);
  const fillThresholdY = FILL_ROWS + 1 - fillRows;
  const large = size === "large";
  const titleCls = large
    ? "text-[10px] sm:text-xs lg:text-sm tracking-[0.25em]"
    : "text-[7px] sm:text-[9px] tracking-[0.2em]";
  const barWrapCls = large
    ? "relative flex items-center justify-center w-56 sm:w-72 lg:w-96"
    : "relative flex items-center justify-center w-28 sm:w-36 lg:w-44";
  const barHeightCls = large ? "h-4 sm:h-5 lg:h-6" : "h-2 sm:h-3";
  const heartCls = large
    ? "relative z-10 w-20 sm:w-24 lg:w-28 h-auto drop-shadow-[1px_1px_0_rgba(74,53,72,0.6)]"
    : "relative z-10 w-12 sm:w-14 lg:w-16 h-auto drop-shadow-[1px_1px_0_rgba(74,53,72,0.6)]";
  const pointsCls = large
    ? "text-sm sm:text-base lg:text-lg font-bold"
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
      <p className={`${titleCls} opacity-60 mb-0.5`}>
        OUR LOVE JOURNEY
      </p>

      {/* Bar + heart wrapper — four milestone stars sit along the bar at
          25/50/75/100% of the heart score. The first and last flank the
          bar, the inner two float above the track. */}
      <div className="flex items-center gap-1 sm:gap-1.5">
        <Star active={clamped >= MILESTONES[0]} />

        <div className={barWrapCls}>
          {/* Inner milestone markers — absolute so they sit on top of the
              rainbow bar at their exact progress percentage. */}
          {[MILESTONES[1], MILESTONES[2]].map((m) => (
            <div
              key={m}
              className="absolute top-1/2 -translate-y-1/2 z-20 pointer-events-none"
              style={{ left: `${m}%`, transform: "translate(-50%, -50%)" }}
            >
              <Star active={clamped >= m} />
            </div>
          ))}
          {/* Horizontal rainbow progress bar (track + fill) */}
          <div className={`absolute inset-x-0 top-1/2 -translate-y-1/2 z-0 pixel-border-sm rounded-full bg-white overflow-hidden ${barHeightCls}`}>
            <div
              className="h-full transition-all duration-500 ease-out"
              style={{
                width: `${clamped}%`,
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

        <Star active={clamped >= MILESTONES[3]} />
      </div>

      <div className="mt-0.5 text-center">
        <span className={pointsCls} style={{ color: "var(--pink-dark)" }}>
          {points} / 1000
        </span>
      </div>
    </div>
  );
}
