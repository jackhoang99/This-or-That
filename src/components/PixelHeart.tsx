"use client";

interface PixelHeartProps {
  percentage: number;
  animClass?: string;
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
const FILLED = "#ef3424";
const FILLED_SHADE = "#b71c1c";
const EMPTY = "#ffffff";

export default function PixelHeart({ percentage, animClass = "" }: PixelHeartProps) {
  const clamped = Math.max(0, Math.min(100, percentage));
  // Number of interior rows to fill, counted from the bottom.
  const fillRows = Math.round((clamped / 100) * FILL_ROWS);
  // Any row with y >= fillThresholdY is filled.
  const fillThresholdY = FILL_ROWS + 1 - fillRows; // at 100%: y >= 1; at 0%: y >= 10

  const cells: React.ReactNode[] = [];
  for (let y = 0; y < ROWS; y++) {
    const row = HEART_SHAPE[y];
    for (let x = 0; x < COLS; x++) {
      const c = row[x];
      if (c === ".") continue;
      if (c === "X") {
        cells.push(
          <rect key={`o-${x}-${y}`} x={x} y={y} width="1" height="1" fill={OUTLINE} />
        );
      } else {
        const filled = y >= fillThresholdY;
        // Shade the row just below the fill line for a subtle "water line"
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
      {/* Bar + heart wrapper — the rainbow bar is absolutely positioned
          across the middle, the heart sits centered on top via z-index. */}
      <div className="relative flex items-center justify-center w-64 sm:w-80 lg:w-96">
        {/* Horizontal rainbow progress bar passing through heart's middle */}
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-0 pixel-border-sm rounded-full bg-white overflow-hidden h-3 sm:h-4">
          <div
            className="h-full transition-all duration-500 ease-out"
            style={{
              width: `${clamped}%`,
              background:
                "linear-gradient(90deg, #ef4444 0%, #f97316 20%, #facc15 40%, #22c55e 60%, #3b82f6 80%, #a855f7 100%)",
            }}
          />
        </div>
        {/* Heart SVG — centered on top of the bar */}
        <svg
          viewBox={`0 0 ${COLS} ${ROWS}`}
          className="relative z-10 w-28 sm:w-36 lg:w-40 h-auto drop-shadow-[2px_2px_0_rgba(74,53,72,0.6)]"
          shapeRendering="crispEdges"
          style={{ imageRendering: "pixelated" }}
        >
          {cells}
        </svg>
      </div>
      <div className="mt-2 text-center">
        <span className="text-2xl sm:text-3xl font-bold" style={{ color: "var(--pink-dark)" }}>
          {Math.round(clamped)}%
        </span>
        <div className="text-[8px] sm:text-[10px] mt-1 text-pink-dark/70 uppercase tracking-wider">
          Love Trang
        </div>
      </div>
    </div>
  );
}
