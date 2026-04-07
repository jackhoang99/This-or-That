"use client";

import { useState, useEffect } from "react";

const P = "#ff6b9d";
const L = "#ffb3d0";
const B = "#d4e8ff";
const W = "#ffffff";
const _ = "transparent";

const frames = [
  // Frame 0: Full top, empty bottom
  [
    [_,_,P,P,P,P,P,P,P,P,_,_],
    [_,_,L,L,L,L,L,L,L,L,_,_],
    [_,_,B,B,B,B,B,B,B,B,_,_],
    [_,_,_,B,P,P,P,P,B,_,_,_],
    [_,_,_,B,P,L,L,P,B,_,_,_],
    [_,_,_,_,B,P,P,B,_,_,_,_],
    [_,_,_,_,_,B,B,_,_,_,_,_],
    [_,_,_,_,_,_,_,_,_,_,_,_],
    [_,_,_,_,_,B,B,_,_,_,_,_],
    [_,_,_,_,B,W,W,B,_,_,_,_],
    [_,_,_,B,W,W,W,W,B,_,_,_],
    [_,_,B,B,B,B,B,B,B,B,_,_],
    [_,_,L,L,L,L,L,L,L,L,_,_],
    [_,_,P,P,P,P,P,P,P,P,_,_],
  ],
  // Frame 1: Dripping starts
  [
    [_,_,P,P,P,P,P,P,P,P,_,_],
    [_,_,L,L,L,L,L,L,L,L,_,_],
    [_,_,B,B,B,B,B,B,B,B,_,_],
    [_,_,_,B,P,P,P,P,B,_,_,_],
    [_,_,_,B,P,L,L,P,B,_,_,_],
    [_,_,_,_,B,P,P,B,_,_,_,_],
    [_,_,_,_,_,B,B,_,_,_,_,_],
    [_,_,_,_,_,P,_,_,_,_,_,_],
    [_,_,_,_,_,B,B,_,_,_,_,_],
    [_,_,_,_,B,W,W,B,_,_,_,_],
    [_,_,_,B,W,W,W,W,B,_,_,_],
    [_,_,B,B,B,B,B,B,B,B,_,_],
    [_,_,L,L,L,L,L,L,L,L,_,_],
    [_,_,P,P,P,P,P,P,P,P,_,_],
  ],
  // Frame 2: More dripping, small pile
  [
    [_,_,P,P,P,P,P,P,P,P,_,_],
    [_,_,L,L,L,L,L,L,L,L,_,_],
    [_,_,B,B,B,B,B,B,B,B,_,_],
    [_,_,_,B,W,P,P,W,B,_,_,_],
    [_,_,_,B,P,L,P,P,B,_,_,_],
    [_,_,_,_,B,P,P,B,_,_,_,_],
    [_,_,_,_,_,B,B,_,_,_,_,_],
    [_,_,_,_,_,P,_,_,_,_,_,_],
    [_,_,_,_,_,B,B,_,_,_,_,_],
    [_,_,_,_,B,W,W,B,_,_,_,_],
    [_,_,_,B,W,W,L,W,B,_,_,_],
    [_,_,B,B,B,B,B,B,B,B,_,_],
    [_,_,L,L,L,L,L,L,L,L,_,_],
    [_,_,P,P,P,P,P,P,P,P,_,_],
  ],
  // Frame 3: Half drained
  [
    [_,_,P,P,P,P,P,P,P,P,_,_],
    [_,_,L,L,L,L,L,L,L,L,_,_],
    [_,_,B,B,B,B,B,B,B,B,_,_],
    [_,_,_,B,W,W,W,W,B,_,_,_],
    [_,_,_,B,W,P,P,W,B,_,_,_],
    [_,_,_,_,B,P,P,B,_,_,_,_],
    [_,_,_,_,_,B,B,_,_,_,_,_],
    [_,_,_,_,_,P,_,_,_,_,_,_],
    [_,_,_,_,_,B,B,_,_,_,_,_],
    [_,_,_,_,B,W,L,B,_,_,_,_],
    [_,_,_,B,L,P,L,P,B,_,_,_],
    [_,_,B,B,B,B,B,B,B,B,_,_],
    [_,_,L,L,L,L,L,L,L,L,_,_],
    [_,_,P,P,P,P,P,P,P,P,_,_],
  ],
  // Frame 4: Almost empty
  [
    [_,_,P,P,P,P,P,P,P,P,_,_],
    [_,_,L,L,L,L,L,L,L,L,_,_],
    [_,_,B,B,B,B,B,B,B,B,_,_],
    [_,_,_,B,W,W,W,W,B,_,_,_],
    [_,_,_,B,W,W,W,W,B,_,_,_],
    [_,_,_,_,B,P,P,B,_,_,_,_],
    [_,_,_,_,_,B,B,_,_,_,_,_],
    [_,_,_,_,_,P,_,_,_,_,_,_],
    [_,_,_,_,_,B,B,_,_,_,_,_],
    [_,_,_,_,B,L,P,B,_,_,_,_],
    [_,_,_,B,P,L,P,L,B,_,_,_],
    [_,_,B,B,B,B,B,B,B,B,_,_],
    [_,_,L,L,L,L,L,L,L,L,_,_],
    [_,_,P,P,P,P,P,P,P,P,_,_],
  ],
  // Frame 5: Empty top, full bottom
  [
    [_,_,P,P,P,P,P,P,P,P,_,_],
    [_,_,L,L,L,L,L,L,L,L,_,_],
    [_,_,B,B,B,B,B,B,B,B,_,_],
    [_,_,_,B,W,W,W,W,B,_,_,_],
    [_,_,_,B,W,W,W,W,B,_,_,_],
    [_,_,_,_,B,W,W,B,_,_,_,_],
    [_,_,_,_,_,B,B,_,_,_,_,_],
    [_,_,_,_,_,_,_,_,_,_,_,_],
    [_,_,_,_,_,B,B,_,_,_,_,_],
    [_,_,_,_,B,P,P,B,_,_,_,_],
    [_,_,_,B,P,L,P,L,B,_,_,_],
    [_,_,B,B,B,B,B,B,B,B,_,_],
    [_,_,L,L,L,L,L,L,L,L,_,_],
    [_,_,P,P,P,P,P,P,P,P,_,_],
  ],
];

export default function PixelHourglass() {
  const [frame, setFrame] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipDirection, setFlipDirection] = useState(1); // 1 = left, -1 = right

  useEffect(() => {
    const totalFrames = frames.length;
    let timeout: ReturnType<typeof setTimeout>;

    const advance = () => {
      setFrame((prev) => {
        const next = prev + 1;
        if (next >= totalFrames) {
          // Restart sand from frame 0
          return 0;
        }
        return next;
      });
    };

    if (!isFlipping) {
      timeout = setTimeout(advance, 700);
    }

    return () => clearTimeout(timeout);
  }, [frame, isFlipping, flipDirection]);

  const grid = frames[frame];
  const size = 3;
  const w = 12 * size;
  const h = 14 * size;

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{
        }}
    >
      {grid.map((row, y) =>
        row.map((color, x) =>
          color !== _ ? (
            <rect
              key={`${x}-${y}`}
              x={x * size}
              y={y * size}
              width={size}
              height={size}
              fill={color}
            />
          ) : null
        )
      )}
    </svg>
  );
}
