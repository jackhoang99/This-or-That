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
// Game characters + outfits — pick distinct combos out of the sheets.
// =====================================================================

export interface StardewCharacter {
  id: string;
  name: string;
  gender: "male" | "female";
  hairIdx: number;
}

export const STARDEW_CHARACTERS: StardewCharacter[] = [
  { id: "ch_alex",  name: "Alex",  gender: "male",   hairIdx: 0  },
  { id: "ch_mia",   name: "Mia",   gender: "female", hairIdx: 16 },
  { id: "ch_kai",   name: "Kai",   gender: "male",   hairIdx: 5  },
  { id: "ch_luna",  name: "Luna",  gender: "female", hairIdx: 19 },
  { id: "ch_rio",   name: "Rio",   gender: "female", hairIdx: 18 },
  { id: "ch_zara",  name: "Zara",  gender: "female", hairIdx: 24 },
];

export function getStardewCharacter(id: string): StardewCharacter {
  return STARDEW_CHARACTERS.find((c) => c.id === id) ?? STARDEW_CHARACTERS[0];
}

export interface StardewOutfit {
  id: string;
  name: string;
  shirtIdx: number;
  pantsIdx: number;
  hatIdx?: number;  // optional hat
}

export const STARDEW_OUTFITS: StardewOutfit[] = [
  { id: "of_classic",    name: "Classic",  shirtIdx: 1,   pantsIdx: 0  },
  { id: "of_adventurer", name: "Explorer", shirtIdx: 5,   pantsIdx: 1,  hatIdx: 5  },
  { id: "of_farm",       name: "Farm",     shirtIdx: 12,  pantsIdx: 2,  hatIdx: 0  },
  { id: "of_heart",      name: "Heart",    shirtIdx: 17,  pantsIdx: 3  },
  { id: "of_floral",     name: "Floral",   shirtIdx: 38,  pantsIdx: 4,  hatIdx: 30 },
  { id: "of_bold",       name: "Bold",     shirtIdx: 50,  pantsIdx: 8,  hatIdx: 15 },
  { id: "of_stripes",    name: "Stripes",  shirtIdx: 80,  pantsIdx: 9,  hatIdx: 25 },
  { id: "of_plaid",      name: "Plaid",    shirtIdx: 100, pantsIdx: 10, hatIdx: 10 },
  { id: "of_star",       name: "Star",     shirtIdx: 111, pantsIdx: 11, hatIdx: 35 },
];

export function getStardewOutfit(id: string): StardewOutfit {
  return STARDEW_OUTFITS.find((o) => o.id === id) ?? STARDEW_OUTFITS[0];
}
