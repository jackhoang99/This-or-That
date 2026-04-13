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
  sofa_red: {
    palette: { ".": T, K: "#2a1d20", R: "#d6483a", P: "#f0857a", S: "#a8281a", L: "#e89b8d" },
    grid: [
      "KKKKKKKKKKKKKK",
      "KPPPPPPPPPPPPK",
      "KPRRRRRRRRRRPK",
      "KPRLRRRRRRRRPK",
      "KPRRRRRRRRRRPK",
      "KRRRRRRRRRRRRK",
      "KSSSSSSSSSSSSK",
      "K.K........K.K",
      ".K..........K.",
    ],
  },
  sofa_brown: {
    palette: { ".": T, K: "#2a1d20", R: "#a26538", P: "#c2895d", S: "#7a4828", L: "#d8a37c" },
    grid: [
      "KKKKKKKKKKKKKK",
      "KPPPPPPPPPPPPK",
      "KPRRRRRRRRRRPK",
      "KPRLRRRRRRRRPK",
      "KPRRRRRRRRRRPK",
      "KRRRRRRRRRRRRK",
      "KSSSSSSSSSSSSK",
      "K.K........K.K",
      ".K..........K.",
    ],
  },
  sofa_green: {
    palette: { ".": T, K: "#2a1d20", R: "#3fa84a", P: "#7ad07f", S: "#1f7a2a", L: "#a3e0a3" },
    grid: [
      "KKKKKKKKKKKKKK",
      "KPPPPPPPPPPPPK",
      "KPRRRRRRRRRRPK",
      "KPRLRRRRRRRRPK",
      "KPRRRRRRRRRRPK",
      "KRRRRRRRRRRRRK",
      "KSSSSSSSSSSSSK",
      "K.K........K.K",
      ".K..........K.",
    ],
  },
  sofa_blue: {
    palette: { ".": T, K: "#2a1d20", R: "#3a78d6", P: "#7ba4e6", S: "#1f4ea8", L: "#a8c4f0" },
    grid: [
      "KKKKKKKKKKKKKK",
      "KPPPPPPPPPPPPK",
      "KPRRRRRRRRRRPK",
      "KPRLRRRRRRRRPK",
      "KPRRRRRRRRRRPK",
      "KRRRRRRRRRRRRK",
      "KSSSSSSSSSSSSK",
      "K.K........K.K",
      ".K..........K.",
    ],
  },
  tv_stand: {
    palette: { ".": T, K: "#1a1418", G: "#3aaad6", H: "#a8e0ff", S: "#5a4a45", D: "#a26538", W: "#7a4a28" },
    grid: [
      "KKKKKKKKKKKKKK",
      "KGGGGGGGGGGGGK",
      "KGHGGGGGGGGGGK",
      "KGGGGGGGGGGGGK",
      "KGGGGGGGGGGGGK",
      "KGGGGGGGGGGGGK",
      "KKKKKKKKKKKKKK",
      "....KKKKKK....",
      "....K....K....",
      "..DDDDDDDDDD..",
      "..DWWWWWWWWD..",
      "..DDDDDDDDDD..",
      "..D.K....K.D..",
    ],
  },
  arcade: {
    palette: { ".": T, K: "#1a1418", R: "#d6483a", Y: "#ffd96a", G: "#3fa84a", S: "#3aaad6", W: "#fdf3ee", D: "#5a4a45" },
    grid: [
      "..KKKKKKK..",
      ".KRRRRRRRK.",
      ".KRYYYYYRK.",
      ".KRYRRRRRK.",
      "..KKKKKKK..",
      "..KSSSSSK..",
      "..KSWGRYK..",
      "..KSSSSSK..",
      "..KKKKKKK..",
      "..KDDDDDK..",
      "..KDD.DDK..",
      "..KKKKKKK..",
      "..K.K.K.K..",
    ],
  },
  floor_lamp: {
    palette: { ".": T, K: "#2a1d20", Y: "#ffd96a", O: "#e89b1f", G: "#5a4a45", D: "#7a4828" },
    grid: [
      "...KKKKK...",
      "..KYYYYYK..",
      ".KYYYYYYYK.",
      "..KOOOOOK..",
      "...KKKKK...",
      "....KGK....",
      "....KGK....",
      "....KGK....",
      "....KGK....",
      "....KGK....",
      "....KGK....",
      "...KGGGK...",
      "..KDDDDDK..",
      "..KDDDDDK..",
    ],
  },
  cactus: {
    palette: { ".": T, K: "#2a1d20", G: "#3fa84a", L: "#65d075", D: "#1f7a2a", B: "#a26538", S: "#7a4828" },
    grid: [
      "....KKK....",
      "....KGK....",
      ".KKKKGKKKK.",
      ".KGGKGKGGK.",
      ".KGLKGKLGK.",
      ".KGGKGKGGK.",
      ".KKKKGKKKK.",
      "....KGK....",
      "....KGK....",
      "....KDK....",
      "...KBBBK...",
      "..KBSSSBK..",
      "..KBSSSBK..",
      "...KKKK....",
    ],
  },
  console: {
    palette: { ".": T, K: "#2a1d20", G: "#5a4a45", S: "#3aaad6", R: "#d6483a", Y: "#ffd96a" },
    grid: [
      "..KKKKKKKK..",
      "..KSSSSSSSK.",
      "..KSGGGGGSK.",
      "..KSGGGGGSK.",
      "..KSGGGGGSK.",
      "..KSGGGGGSK.",
      "..KSSSSSSSK.",
      "..KKKKKKKKK.",
      ".KGGGGGGGGK.",
      ".KGRYKKYRGK.",
      ".KKKKKKKKKK.",
    ],
  },
  topiary: {
    palette: { ".": T, K: "#2a1d20", G: "#3fa84a", L: "#65d075", D: "#1f7a2a", B: "#a26538", S: "#7a4828" },
    grid: [
      "...KKK...",
      "..KGLGK..",
      ".KGLLLGK.",
      ".KGLLLGK.",
      "..KGLGK..",
      "...KGK...",
      "...KGK...",
      "..KKKKK..",
      "..KBBBK..",
      "..KBSBK..",
      "..KBBBK..",
      "...KKK...",
    ],
  },
  side_table: {
    palette: { ".": T, K: "#2a1d20", D: "#a26538", W: "#7a4828", L: "#d8a37c" },
    grid: [
      "KKKKKKKK",
      "KDLLLLDK",
      "KDDDDDDK",
      "KKKKKKKK",
      ".K....K.",
      ".K....K.",
      ".K....K.",
      ".K....K.",
      "KKK..KKK",
    ],
  },
};

// Tiles inside `/public/furniture-pack.png` (the GamerPixelPack 16×16
// sprite sheet). Each entry is the tile's grid coordinate (col, row) and
// its size in tiles — multi-tile pieces (e.g. a 2×1 couch) are also
// supported. Edit / extend as you map more items from the sheet.
interface SheetTile {
  col: number;       // 16-px tile column from the left
  row: number;       // 16-px tile row from the top
  cols?: number;     // tile width (default 1)
  rows?: number;     // tile height (default 1)
}

const SHEET_URL = "/GamerPixelPack.png";
const TILE = 16;

const SHEET_TILES: Record<string, SheetTile> = {
  // GamerPixelPack layout (320×368, 20-col × 23-row 16-px grid). The
  // sheet is split into four colored quadrants — each ~10 cols × 6 rows.
  // Quadrant origins:
  //   RED   = (0,  0)   BROWN = (10, 0)
  //   GREEN = (0,  6)   BLUE  = (10, 6)
  // Inside each quadrant: TV at the top, big sofa rows 1-2, small bench
  // row 3, U-shaped pet bed row 4. The bottom of the sheet (rows 12+)
  // holds standalone TVs, plants, lamps, and decorative icons. Tweak
  // these numbers as you inspect the actual pixels.
  // Estimated from the GamerPixelPack 320×368 sheet. The top half is
  // four colored quadrants (RED top-left, BROWN top-right, GREEN
  // middle-left, BLUE middle-right), each ~5 rows tall × 10 cols wide.
  // The bottom rows hold standalone TVs, plants, lamps, and small
  // decorative icons.
  // RED quadrant (rows 0-5, cols 0-9)
  sheet_tv_red:       { col: 3, row: 0, cols: 3, rows: 1 },
  sheet_sofa_red:     { col: 0, row: 1, cols: 3, rows: 2 },
  sheet_couch_red:    { col: 3, row: 1, cols: 3, rows: 2 },
  sheet_ottoman_red:  { col: 6, row: 2, cols: 1, rows: 1 },
  sheet_petbed_red:   { col: 1, row: 4, cols: 2, rows: 1 },
  // BROWN quadrant (rows 0-5, cols 10-19)
  sheet_tv_brown:     { col: 13, row: 0, cols: 3, rows: 1 },
  sheet_sofa_brown:   { col: 10, row: 1, cols: 3, rows: 2 },
  sheet_couch_brown:  { col: 13, row: 1, cols: 3, rows: 2 },
  sheet_ottoman_brown:{ col: 16, row: 2, cols: 1, rows: 1 },
  sheet_petbed_brown: { col: 11, row: 4, cols: 2, rows: 1 },
  // GREEN quadrant (rows 6-11, cols 0-9)
  sheet_tv_green:     { col: 3, row: 6, cols: 3, rows: 1 },
  sheet_sofa_green:   { col: 0, row: 7, cols: 3, rows: 2 },
  sheet_couch_green:  { col: 3, row: 7, cols: 3, rows: 2 },
  sheet_petbed_green: { col: 1, row: 10, cols: 2, rows: 1 },
  // BLUE quadrant (rows 6-11, cols 10-19)
  sheet_tv_blue:      { col: 13, row: 6, cols: 3, rows: 1 },
  sheet_sofa_blue:    { col: 10, row: 7, cols: 3, rows: 2 },
  sheet_couch_blue:   { col: 13, row: 7, cols: 3, rows: 2 },
  sheet_petbed_blue:  { col: 11, row: 10, cols: 2, rows: 1 },
  // BOTTOM section (rows 12-22)
  sheet_tv_small:     { col: 0, row: 13, cols: 2, rows: 1 },
  sheet_tv_stand:     { col: 2, row: 13, cols: 3, rows: 2 },
  sheet_console:      { col: 5, row: 13, cols: 2, rows: 1 },
  sheet_floor_lamp:   { col: 0, row: 16, cols: 1, rows: 2 },
  sheet_lamp_short:   { col: 1, row: 16, cols: 1, rows: 2 },
  sheet_lamp_curve:   { col: 2, row: 16, cols: 1, rows: 2 },
  sheet_cactus:       { col: 7, row: 14, cols: 1, rows: 1 },
  sheet_plant_potted: { col: 6, row: 16, cols: 1, rows: 2 },
  sheet_plant_tall:   { col: 7, row: 16, cols: 1, rows: 2 },
  // Decorative icons (right side, rows 12-22)
  sheet_heart:        { col: 9, row: 19, cols: 1, rows: 1 },
  sheet_diamond:      { col: 10, row: 19, cols: 1, rows: 1 },
  sheet_icecream:     { col: 11, row: 19, cols: 1, rows: 1 },
  sheet_boat:         { col: 9, row: 22, cols: 2, rows: 1 },
  sheet_chest:        { col: 12, row: 17, cols: 1, rows: 1 },
};

interface Props {
  itemId: string;
  size?: number;
}

export default function FurnitureSprite({ itemId, size = 48 }: Props) {
  const sheet = SHEET_TILES[itemId];
  if (sheet) {
    const cols = sheet.cols ?? 1;
    const rows = sheet.rows ?? 1;
    // Treat `size` as the LONGEST dimension so multi-tile pieces (e.g.
    // 2×1 sofas) don't end up twice as wide as everything else and
    // still fit the room canvas nicely.
    const longest = Math.max(cols, rows);
    const tilePx = size / longest;
    const scale = tilePx / TILE;
    return (
      <div
        style={{
          width: tilePx * cols,
          height: tilePx * rows,
          overflow: "hidden",
          position: "relative",
          imageRendering: "pixelated",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={SHEET_URL}
          alt=""
          style={{
            position: "absolute",
            left: `-${sheet.col * tilePx}px`,
            top: `-${sheet.row * tilePx}px`,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            imageRendering: "pixelated",
          }}
        />
      </div>
    );
  }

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
