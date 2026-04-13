"use client";

import React from "react";

// Small pixel-art sprite library for store furniture. Each sprite is a
// grid of single-character cells; the palette maps each character to a
// fill colour. Renders as an SVG of 1×1 rects so it stays crisp at any
// size and matches the rest of the pixel UI.

interface Sprite {
  grid: string[];
  palette: Record<string, string>;
}

const T = "transparent";

const SPRITES: Record<string, Sprite> = {
  couch: {
    palette: { ".": T, K: "#3b2418", B: "#7a4a3a", R: "#d97a8b", P: "#f0a8b8", S: "#5a2c2c" },
    grid: [
      ".KKKKKKKKKKKK.",
      "KBPPPPPPPPPPBK",
      "KBPRRRRRRRRPBK",
      "KBPRRRRRRRRPBK",
      "KBPPPPPPPPPPBK",
      "KBBBBBBBBBBBBK",
      "K.B.B....B.B.K",
      ".S.S......S.S.",
    ],
  },
  lamp: {
    palette: { ".": T, K: "#2a1d20", Y: "#ffd96a", O: "#e89b1f", G: "#8a8a8a", D: "#5a4030" },
    grid: [
      "...KKKKKK...",
      "..KYYYYYYK..",
      ".KYYYYYYYYK.",
      ".KYYYYYYYYK.",
      "..KOOOOOOK..",
      "....KGGK....",
      "....KGGK....",
      "....KGGK....",
      "...KDDDDK...",
      "..KDDDDDDK..",
    ],
  },
  plant: {
    palette: { ".": T, K: "#2a1d20", G: "#3fa84a", D: "#1f7a2a", L: "#65d075", B: "#7a4a2a", O: "#a26538" },
    grid: [
      "....G.G....",
      "...GLGLG...",
      "..GLDGDLG..",
      ".GLDDGDDLG.",
      "..GDDGDDG..",
      "...GDGDG...",
      "....GGG....",
      "....KKK....",
      "...KOBOK...",
      "...KOBOK...",
      "...KBBBK...",
      "....KKK....",
    ],
  },
  tv: {
    palette: { ".": T, K: "#1a1418", B: "#2a96d4", W: "#a8e0ff", G: "#3b2a25", D: "#6a4a3a" },
    grid: [
      "KKKKKKKKKKKK",
      "KBBBBBBBBBBK",
      "KBWWBBBBBBBK",
      "KBWBBBBBBBBK",
      "KBBBBBBBBBBK",
      "KBBBBBBBBBBK",
      "KKKKKKKKKKKK",
      "....KGGK....",
      "...KDDDDK...",
      "..KDDDDDDK..",
    ],
  },
  bed: {
    palette: { ".": T, K: "#3b2418", W: "#fdf3ee", P: "#f0a8b8", D: "#7a4a3a", H: "#d97a8b" },
    grid: [
      "KKKKKKKKKKKKKKK",
      "KWWWWPPPPPPPPPK",
      "KWWWWPPPPPPPPPK",
      "KWWWWPPPPPPPPPK",
      "KWWWWHHHHHHHHHK",
      "KKKKKKKKKKKKKKK",
      "K.K.......K.K.K",
    ],
  },
  desk: {
    // chair
    palette: { ".": T, K: "#3b2418", W: "#a26538", D: "#7a4a3a" },
    grid: [
      ".KKKKKKK.",
      ".KWWWWWK.",
      ".KWWWWWK.",
      ".KWWWWWK.",
      ".KKKKKKK.",
      "..KWWWK..",
      "..K...K..",
      "..K...K..",
      ".KK...KK.",
    ],
  },
  books: {
    palette: { ".": T, K: "#2a1d20", B: "#7a4a3a", R: "#d63a3a", G: "#3fa84a", Y: "#ffd96a", P: "#a26ad6", C: "#3aaad6" },
    grid: [
      "KKKKKKKKKKKK",
      "KBRBGBYBPBCK",
      "KBRBGBYBPBCK",
      "KBRBGBYBPBCK",
      "KBBBBBBBBBBK",
      "KBCBPBYBGBRK",
      "KBCBPBYBGBRK",
      "KBCBPBYBGBRK",
      "KBBBBBBBBBBK",
      "KKKKKKKKKKKK",
    ],
  },
  candle: {
    palette: { ".": T, K: "#2a1d20", W: "#fdf3ee", Y: "#ffd96a", O: "#ff8a3a", D: "#7a4a3a" },
    grid: [
      "....Y....",
      "...YOY...",
      "....Y....",
      "....K....",
      "...WWW...",
      "...WWW...",
      "...WWW...",
      "...WWW...",
      "..KDDDK..",
      ".KDDDDDK.",
    ],
  },
  rug: {
    palette: { ".": T, R: "#d63a3a", P: "#f0a8b8", Y: "#ffd96a", K: "#3b2418" },
    grid: [
      "KKKKKKKKKKKKKK",
      "KRPRPRYRPRPRPK",
      "KPYPRPRPRPYPRK",
      "KRPRYPYPYPRPRK",
      "KPRPRPRPRPRPRK",
      "KKKKKKKKKKKKKK",
    ],
  },
  painting: {
    palette: { ".": T, K: "#2a1d20", D: "#a26538", S: "#3aaad6", W: "#a8e0ff", G: "#3fa84a", Y: "#ffd96a" },
    grid: [
      "DDDDDDDDDD",
      "DKKKKKKKKD",
      "DKSSWWSSKD",
      "DKSWWWWSKD",
      "DKYYYYYYKD",
      "DKGGGGGGKD",
      "DKKKKKKKKD",
      "DDDDDDDDDD",
    ],
  },
  clock: {
    palette: { ".": T, K: "#2a1d20", W: "#fdf3ee", R: "#d63a3a", D: "#a26538" },
    grid: [
      "..KKKKKK..",
      ".KDDDDDDK.",
      "KDWWKWWWDK",
      "KDWWWKWWDK",
      "KDWKKKWWDK",
      "KDWWWKWWDK",
      "KDWWWWWWDK",
      ".KDDDDDDK.",
      "..KKKKKK..",
    ],
  },
  mirror: {
    palette: { ".": T, K: "#2a1d20", D: "#a26538", S: "#cfeefb", W: "#ffffff" },
    grid: [
      "..DDDDD..",
      ".DKKKKKD.",
      "DKSSSSSWD",
      "DKSSSWSSD",
      "DKSSSSSSD",
      "DKWSSSSSD",
      "DKSSSSSSD",
      ".DKKKKKD.",
      "..DDDDD..",
    ],
  },
  fish: {
    // aquarium
    palette: { ".": T, K: "#2a1d20", B: "#3aaad6", W: "#cfeefb", S: "#a8d4a8", O: "#ff8a3a", Y: "#ffd96a" },
    grid: [
      "KKKKKKKKKKKK",
      "KBBBBBBBBBBK",
      "KBBWBBBBBBBK",
      "KBBBBOYBBBBK",
      "KBBBBBBBWBBK",
      "KBSBSBSBSBSK",
      "KKKKKKKKKKKK",
    ],
  },
  guitar: {
    palette: { ".": T, K: "#2a1d20", B: "#a26538", Y: "#ffd96a", D: "#5a2c2c" },
    grid: [
      "....K....",
      "....K....",
      "....K....",
      "...KKK...",
      "..KBBBK..",
      ".KBYYYBK.",
      "KBYKKKYBK",
      "KBYKKKYBK",
      ".KBYYYBK.",
      "..KBBBK..",
      "...KKK...",
    ],
  },
  piano: {
    palette: { ".": T, K: "#1a1418", W: "#fdf3ee" },
    grid: [
      "KKKKKKKKKKKKKK",
      "KKKKKKKKKKKKKK",
      "KWKWKWWKWKWKWK",
      "KWKWKWWKWKWKWK",
      "KWKWKWWKWKWKWK",
      "KWWWWWWWWWWWWK",
      "KKKKKKKKKKKKKK",
      "K.K........K.K",
    ],
  },
  fireplace: {
    palette: { ".": T, K: "#2a1d20", G: "#888888", S: "#5a4a45", O: "#ff8a3a", Y: "#ffd96a", R: "#d63a3a" },
    grid: [
      "KKKKKKKKKKKK",
      "KGSGSGSGSGSK",
      "KSGSGSGSGSGK",
      "KKKKKKKKKKKK",
      "K..YOYOY..K",
      "K..ROYORO..K",
      "K..OYOYO..K",
      "KKKKKKKKKKKK",
      "KGSGSGSGSGSK",
      "KKKKKKKKKKKK",
    ],
  },
  trophy: {
    palette: { ".": T, K: "#2a1d20", Y: "#ffd96a", O: "#e89b1f", D: "#7a4a3a" },
    grid: [
      "KKKKKKKK",
      "KYYYYYYK",
      "KYOYYOYK",
      "KYOOOOYK",
      "KKYOOYKK",
      ".KKYYKK.",
      "...YY...",
      "..YYYY..",
      ".KDDDDK.",
      "KDDDDDDK",
    ],
  },
  balloon: {
    palette: { ".": T, K: "#2a1d20", R: "#d63a3a", P: "#f0a8b8", W: "#fdf3ee" },
    grid: [
      "..KKKK..",
      ".KRRRRK.",
      "KRPRRRRK",
      "KRWRRRRK",
      "KRRRRRRK",
      "KRRRRRRK",
      ".KRRRRK.",
      "..KRRK..",
      "...KK...",
      "....K...",
      "....K...",
      "....K...",
    ],
  },
};

interface Props {
  itemId: string;
  size?: number;
}

export default function FurnitureSprite({ itemId, size = 48 }: Props) {
  const sprite = SPRITES[itemId];
  if (!sprite) return <span style={{ fontSize: size * 0.7 }}>📦</span>;
  const cols = sprite.grid[0].length;
  const rows = sprite.grid.length;
  const cells: React.ReactNode[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const c = sprite.grid[y][x];
      const fill = sprite.palette[c];
      if (!fill || fill === "transparent") continue;
      cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={fill} />);
    }
  }
  return (
    <svg
      viewBox={`0 0 ${cols} ${rows}`}
      width={size}
      height={(size * rows) / cols}
      shapeRendering="crispEdges"
      style={{ imageRendering: "pixelated", display: "block" }}
    >
      {cells}
    </svg>
  );
}

export const FURNITURE_IDS = Object.keys(SPRITES);
