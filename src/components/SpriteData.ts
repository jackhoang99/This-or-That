// Slicing constants for the Stardew Dressup sprite sheets that live in
// /public/sprites/. Constants are taken from lybell-art/stardew-dressup
// (src/stores/SpritesheetStore.js + src/stores/CharacterStore.js).

export const SHEETS = {
  body_male:   { url: "/sprites/farmer_base.png",      w: 288, h: 672 },
  body_female: { url: "/sprites/farmer_girl_base.png", w: 288, h: 672 },
  hairstyle:   { url: "/sprites/hairstyle.png",        w: 128, h: 672 },
  shirts:      { url: "/sprites/shirts.png",           w: 256, h: 608 },
  pants:       { url: "/sprites/pants.png",            w: 1920, h: 1376 },
  hats:        { url: "/sprites/hats.png",             w: 240, h: 640 },
};

// Each character base frame is 16×32, front-idle at (0,0).
export const BODY_W = 16;
export const BODY_H = 32;

// Hair: visible 16×15 cell, 8 cols, stride 16 × 96 (per Stardew Dressup).
export const HAIR_W = 16;
export const HAIR_H = 15;
export const HAIR_COLS = 8;
export const HAIR_STRIDE_X = 16;
export const HAIR_STRIDE_Y = 96;

// Shirt: 8×8 chest patch, 16 cols, stride 8×32.
export const SHIRT_W = 8;
export const SHIRT_H = 8;
export const SHIRT_COLS = 16;
export const SHIRT_STRIDE_X = 8;
export const SHIRT_STRIDE_Y = 32;

// Pants: 16×32 frame, 10 cols, stride 192×688 (each pants entry occupies
// a 192×688 cell containing many animation frames). +96 X for female.
export const PANTS_W = 16;
export const PANTS_H = 32;
export const PANTS_COLS = 10;
export const PANTS_STRIDE_X = 192;
export const PANTS_STRIDE_Y = 688;

// Hats: 20×20 visible cell, 12 cols, stride 20×80 (4 directions vertically).
export const HAT_W = 20;
export const HAT_H = 20;
export const HAT_COLS = 12;
export const HAT_STRIDE_X = 20;
export const HAT_STRIDE_Y = 80;

// Where each layer sits on the 16×32 character body.
export const HAIR_OFFSET_Y_MALE = 1;
export const HAIR_OFFSET_Y_FEMALE = 2;
export const SHIRT_OFFSET_X = 4;          // shirt is 8 wide, centered
export const SHIRT_OFFSET_Y_MALE = 15;
export const SHIRT_OFFSET_Y_FEMALE = 16;
export const HAT_OFFSET_X = -2;           // hat is 20 wide, character 16 → -2
export const HAT_OFFSET_Y = -3;           // hat sits above + on top of head
// Arm overlay frame is at x=96 of the body sheet (Stardew uses it as the
// holding/sleeve layer; rendering it gives the character visible hands).
export const ARM_FRAME_X = 96;

export function hairFrame(idx: number) {
  return {
    x: (idx % HAIR_COLS) * HAIR_STRIDE_X,
    y: Math.floor(idx / HAIR_COLS) * HAIR_STRIDE_Y,
  };
}

export function shirtFrame(idx: number) {
  return {
    x: (idx % SHIRT_COLS) * SHIRT_STRIDE_X,
    y: Math.floor(idx / SHIRT_COLS) * SHIRT_STRIDE_Y,
  };
}

export function pantsFrame(idx: number, isFemale: boolean) {
  return {
    x: (idx % PANTS_COLS) * PANTS_STRIDE_X + (isFemale ? 96 : 0),
    y: Math.floor(idx / PANTS_COLS) * PANTS_STRIDE_Y,
  };
}

export function hatFrame(idx: number) {
  return {
    x: (idx % HAT_COLS) * HAT_STRIDE_X,
    y: Math.floor(idx / HAT_COLS) * HAT_STRIDE_Y,
  };
}

// =====================================================================
// Total inventory counts (derived from sheet dimensions). Pickers iterate
// from 0..count-1 to expose every tile in each sheet.
// =====================================================================

// Hair: 8 cols × 7 rows = 56 hairstyles in hairstyle.png (672 / 96 = 7).
export const HAIR_COUNT = 56;

// Shirts: 16 cols × 19 rows = 304 cells, but the data file caps at ~127.
// Many of the higher indices are duplicates / "default" placeholders so we
// expose 128 to keep the picker manageable.
export const SHIRT_COUNT = 128;

// Pants: 10 cols × 2 rows in pants.png. The data file lists 14 unique
// dyeable pants (skipping prismatic variants).
export const PANTS_COUNT = 14;

// Hats: 12 cols × 8 rows = 96 cells, but the last two slots in the sheet
// are unused, so the picker only exposes 94.
export const HAT_COUNT = 94;
// Special "no hat" sentinel — used internally only; double-click clears.
export const HAT_NONE = -1;
