"use client";

import { SpriteAvatarSvg } from "./SpriteAvatar";

export interface OutfitOption {
  id: string;
  label: string;
  color: string;
}

export interface PetOption {
  id: string;
  label: string;
}

export interface RoomTheme {
  id: string;
  name: string;
  swatch: string;
  wall: string;
  wallStripe: string;
  floor: string;
  floorPlank: string;
  bedFrame: string;
  bedSheet: string;
  bedPillow: string;
  bedQuilt: string;
  rug: string;
  rugAccent: string;
}

export type HairStyle = "short" | "long" | "ponytail" | "bun" | "spiky" | "curly";

export interface CharacterOption {
  id: string;
  label: string;
  skin: string;
  hair: string;
  hairStyle: HairStyle;
}

export const CHARACTERS: CharacterOption[] = [
  { id: "alex",  label: "Alex",  skin: "#ffd6b3", hair: "#5d3318", hairStyle: "short"    },
  { id: "mia",   label: "Mia",   skin: "#ffd6b3", hair: "#e6b800", hairStyle: "long"     },
  { id: "kai",   label: "Kai",   skin: "#8b5a2b", hair: "#1a1a1a", hairStyle: "spiky"    },
  { id: "luna",  label: "Luna",  skin: "#c68863", hair: "#1a1a1a", hairStyle: "long"     },
  { id: "rio",   label: "Rio",   skin: "#deb887", hair: "#d84315", hairStyle: "ponytail" },
  { id: "zara",  label: "Zara",  skin: "#5c3317", hair: "#2d1a05", hairStyle: "bun"      },
];

// Unified wardrobe — pixel-art garment sprites; both players pick from this list.
// `color` drives the character's body fill in the room scene.
export const OUTFITS: OutfitOption[] = [
  { id: "red_puffer",   label: "Red Puffer",   color: "#ef5350" },
  { id: "blue_puffer",  label: "Blue Puffer",  color: "#5c6bc0" },
  { id: "denim_shirt",  label: "Denim Shirt",  color: "#5e84b0" },
  { id: "heart_tee",    label: "Heart Tee",    color: "#fafafa" },
  { id: "leather",      label: "Leather",      color: "#2a2a2a" },
  { id: "pink_dress",   label: "Pink Dress",   color: "#ff6b9d" },
  { id: "yellow_dress", label: "Sun Dress",    color: "#ffd54f" },
  { id: "overalls",     label: "Overalls",     color: "#4a6fa5" },
  { id: "denim_shorts", label: "Shorts",       color: "#5e84b0" },
];

export const PETS: PetOption[] = [
  { id: "cat",     label: "Cat"     },
  { id: "dog",     label: "Dog"     },
  { id: "pug",     label: "Hermes"  },
  { id: "bunny",   label: "Bunny"   },
  { id: "hamster", label: "Hamster" },
  { id: "fox",     label: "Fox"     },
  { id: "panda",   label: "Panda"   },
];

export const ROOM_THEMES: RoomTheme[] = [
  {
    id: "pink_cozy",
    name: "Pink",
    swatch: "#ff6b9d",
    wall: "#ffd6e4",
    wallStripe: "#ff9ec5",
    floor: "#d4a574",
    floorPlank: "#a87a52",
    bedFrame: "#8b4513",
    bedSheet: "#ffb3cc",
    bedPillow: "#ffe4ec",
    bedQuilt: "#ff6b9d",
    rug: "#c084fc",
    rugAccent: "#e8d5f5",
  },
  {
    id: "purple_dream",
    name: "Purple",
    swatch: "#c084fc",
    wall: "#e8d5f5",
    wallStripe: "#c084fc",
    floor: "#7b4f2a",
    floorPlank: "#5d2f0a",
    bedFrame: "#3d1f4f",
    bedSheet: "#d4b3f5",
    bedPillow: "#fff5e1",
    bedQuilt: "#9b59b6",
    rug: "#ff6b9d",
    rugAccent: "#ffd6e4",
  },
  {
    id: "blue_chill",
    name: "Blue",
    swatch: "#42a5f5",
    wall: "#d6e8f5",
    wallStripe: "#a8d8ea",
    floor: "#cfd8dc",
    floorPlank: "#90a4ae",
    bedFrame: "#37474f",
    bedSheet: "#a8d8ea",
    bedPillow: "#ffffff",
    bedQuilt: "#5fa8d3",
    rug: "#37474f",
    rugAccent: "#a8d8ea",
  },
  {
    id: "green_garden",
    name: "Green",
    swatch: "#66bb6a",
    wall: "#d4e6c1",
    wallStripe: "#a8e6cf",
    floor: "#c19068",
    floorPlank: "#8b6435",
    bedFrame: "#3d2818",
    bedSheet: "#a8e6cf",
    bedPillow: "#ffffff",
    bedQuilt: "#66bb6a",
    rug: "#7cb342",
    rugAccent: "#fffa90",
  },
  {
    id: "yellow_sunny",
    name: "Yellow",
    swatch: "#ffd54f",
    wall: "#fff5c4",
    wallStripe: "#ffe66d",
    floor: "#deb887",
    floorPlank: "#a87a52",
    bedFrame: "#8b4513",
    bedSheet: "#ffe66d",
    bedPillow: "#ffffff",
    bedQuilt: "#ffa726",
    rug: "#ffcba4",
    rugAccent: "#ff8a80",
  },
  {
    id: "red_bold",
    name: "Red",
    swatch: "#ef5350",
    wall: "#ffcdd2",
    wallStripe: "#ef5350",
    floor: "#5d2f0a",
    floorPlank: "#3d1f0a",
    bedFrame: "#1a0a05",
    bedSheet: "#ef9a9a",
    bedPillow: "#fff5e1",
    bedQuilt: "#b71c1c",
    rug: "#212121",
    rugAccent: "#ef5350",
  },
];

export function getOutfit(id: string): OutfitOption {
  return OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];
}

export function getPet(id: string): PetOption {
  return PETS.find((p) => p.id === id) ?? PETS[0];
}

export function getRoomTheme(id: string): RoomTheme {
  return ROOM_THEMES.find((t) => t.id === id) ?? ROOM_THEMES[0];
}

export function getCharacter(id: string): CharacterOption {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

// =====================================================================
// PET SPRITES — each ~14x14 SVG group, recognizable pixel-art animals.
// Used both in the room scene and the picker tiles.
// =====================================================================

const PET_OUTLINE = "#3d2818";
const EYE = "#1a1a1a";

function CatSprite() {
  const O = "#ffa726", B = "#fff5e1", P = "#ffc4d8";
  return (
    <g>
      {/* ear outlines */}
      <rect x="1" y="0" width="3" height="1" fill={PET_OUTLINE} />
      <rect x="10" y="0" width="3" height="1" fill={PET_OUTLINE} />
      <rect x="0" y="1" width="1" height="2" fill={PET_OUTLINE} />
      <rect x="13" y="1" width="1" height="2" fill={PET_OUTLINE} />
      {/* ear fill + pink inner */}
      <rect x="1" y="1" width="3" height="2" fill={O} />
      <rect x="10" y="1" width="3" height="2" fill={O} />
      <rect x="2" y="2" width="1" height="1" fill={P} />
      <rect x="11" y="2" width="1" height="1" fill={P} />
      {/* head outline */}
      <rect x="1" y="3" width="12" height="1" fill={PET_OUTLINE} />
      <rect x="0" y="3" width="1" height="5" fill={PET_OUTLINE} />
      <rect x="13" y="3" width="1" height="5" fill={PET_OUTLINE} />
      {/* head fill */}
      <rect x="1" y="4" width="12" height="4" fill={O} />
      {/* eyes */}
      <rect x="3" y="5" width="2" height="2" fill="#fff" />
      <rect x="9" y="5" width="2" height="2" fill="#fff" />
      <rect x="3" y="5" width="1" height="2" fill={EYE} />
      <rect x="9" y="5" width="1" height="2" fill={EYE} />
      {/* nose */}
      <rect x="6" y="6" width="2" height="1" fill={P} />
      {/* whiskers */}
      <rect x="0" y="6" width="2" height="1" fill={PET_OUTLINE} opacity="0.3" />
      <rect x="12" y="6" width="2" height="1" fill={PET_OUTLINE} opacity="0.3" />
      {/* body outline */}
      <rect x="1" y="8" width="12" height="1" fill={PET_OUTLINE} />
      <rect x="0" y="8" width="1" height="5" fill={PET_OUTLINE} />
      <rect x="13" y="8" width="1" height="5" fill={PET_OUTLINE} />
      <rect x="1" y="13" width="12" height="1" fill={PET_OUTLINE} />
      {/* body fill */}
      <rect x="1" y="9" width="12" height="4" fill={O} />
      {/* belly */}
      <rect x="3" y="9" width="8" height="4" fill={B} />
      {/* paws */}
      <rect x="2" y="13" width="2" height="1" fill={B} />
      <rect x="6" y="13" width="2" height="1" fill={B} />
      <rect x="10" y="13" width="2" height="1" fill={B} />
      {/* tail curling right */}
      <rect x="13" y="9" width="1" height="1" fill={O} />
    </g>
  );
}

function DogSprite() {
  const M = "#a0522d"; // brown body
  const D = "#5d2f0a"; // dark brown (ear + accent)
  const T = "#d4a574"; // tan ear inner
  const B = "#fff5e1"; // cream belly
  return (
    <g>
      {/* floppy ear outlines — slightly wider than the cat's triangles and
          extend one row further down the sides of the head */}
      <rect x="1" y="0" width="3" height="1" fill={PET_OUTLINE} />
      <rect x="10" y="0" width="3" height="1" fill={PET_OUTLINE} />
      <rect x="0" y="1" width="1" height="3" fill={PET_OUTLINE} />
      <rect x="13" y="1" width="1" height="3" fill={PET_OUTLINE} />
      <rect x="4" y="1" width="1" height="3" fill={PET_OUTLINE} />
      <rect x="9" y="1" width="1" height="3" fill={PET_OUTLINE} />
      <rect x="0" y="4" width="5" height="1" fill={PET_OUTLINE} />
      <rect x="9" y="4" width="5" height="1" fill={PET_OUTLINE} />
      {/* ear fill — darker brown, with a tan inner stripe */}
      <rect x="1" y="1" width="3" height="3" fill={D} />
      <rect x="10" y="1" width="3" height="3" fill={D} />
      <rect x="2" y="2" width="1" height="2" fill={T} />
      <rect x="11" y="2" width="1" height="2" fill={T} />

      {/* head outline — sits between the ears */}
      <rect x="5" y="1" width="4" height="1" fill={PET_OUTLINE} />
      <rect x="4" y="4" width="6" height="1" fill={PET_OUTLINE} />
      {/* head fill */}
      <rect x="5" y="2" width="4" height="2" fill={M} />

      {/* ------- face row 5-7: widens out past the ears ------- */}
      <rect x="1" y="5" width="12" height="1" fill={PET_OUTLINE} />
      <rect x="0" y="5" width="1" height="3" fill={PET_OUTLINE} />
      <rect x="13" y="5" width="1" height="3" fill={PET_OUTLINE} />
      <rect x="1" y="8" width="12" height="1" fill={PET_OUTLINE} />
      <rect x="1" y="6" width="12" height="2" fill={M} />

      {/* eyes — 2×2 white with black pupil, matching the cat */}
      <rect x="3" y="6" width="2" height="2" fill="#fff" />
      <rect x="9" y="6" width="2" height="2" fill="#fff" />
      <rect x="3" y="6" width="1" height="2" fill={EYE} />
      <rect x="9" y="6" width="1" height="2" fill={EYE} />

      {/* black nose in the center of the face */}
      <rect x="6" y="7" width="2" height="1" fill={EYE} />

      {/* ------- body row 9-13 ------- */}
      <rect x="0" y="9" width="1" height="4" fill={PET_OUTLINE} />
      <rect x="13" y="9" width="1" height="4" fill={PET_OUTLINE} />
      <rect x="1" y="13" width="12" height="1" fill={PET_OUTLINE} />
      <rect x="1" y="9" width="12" height="4" fill={M} />
      {/* cream belly */}
      <rect x="3" y="9" width="8" height="4" fill={B} />
      {/* paws */}
      <rect x="2" y="13" width="2" height="1" fill={B} />
      <rect x="6" y="13" width="2" height="1" fill={B} />
      <rect x="10" y="13" width="2" height="1" fill={B} />
      {/* tail stub on the side */}
      <rect x="13" y="10" width="1" height="1" fill={M} />
    </g>
  );
}

// Hermes the pug — fawn body, black mask, flat face, curly tail.
function PugSprite() {
  const F = "#d4a574"; // fawn body
  const DK = "#a07548"; // darker fawn shading
  const BK = "#2a2018"; // black mask / ears
  const P = "#ffcba4"; // pink-ish muzzle
  const W = "#fff";
  return (
    <g>
      {/* small folded ears — dark, sitting tight against the head */}
      <rect x="1" y="1" width="3" height="2" fill={PET_OUTLINE} />
      <rect x="10" y="1" width="3" height="2" fill={PET_OUTLINE} />
      <rect x="2" y="1" width="2" height="1" fill={BK} />
      <rect x="10" y="1" width="2" height="1" fill={BK} />

      {/* round head — wider than tall (pug face) */}
      <rect x="1" y="3" width="12" height="1" fill={PET_OUTLINE} />
      <rect x="0" y="3" width="1" height="5" fill={PET_OUTLINE} />
      <rect x="13" y="3" width="1" height="5" fill={PET_OUTLINE} />
      <rect x="1" y="4" width="12" height="4" fill={F} />

      {/* black mask — around eyes + forehead wrinkle */}
      <rect x="2" y="4" width="10" height="2" fill={BK} />
      {/* wrinkle line across forehead */}
      <rect x="3" y="3" width="8" height="1" fill={DK} />

      {/* BIG round eyes — 2×2 white with black pupil. Pugs have
          wide-set, prominent eyes */}
      <rect x="3" y="5" width="2" height="2" fill={W} />
      <rect x="9" y="5" width="2" height="2" fill={W} />
      <rect x="3" y="5" width="1" height="2" fill={EYE} />
      <rect x="9" y="5" width="1" height="2" fill={EYE} />

      {/* flat muzzle — pinkish, wider than dog snout */}
      <rect x="5" y="7" width="4" height="1" fill={P} />
      {/* nostrils */}
      <rect x="6" y="7" width="1" height="1" fill={BK} />
      <rect x="7" y="7" width="1" height="1" fill={BK} />

      {/* bottom of head outline */}
      <rect x="1" y="8" width="12" height="1" fill={PET_OUTLINE} />

      {/* ------- body ------- */}
      <rect x="0" y="8" width="1" height="5" fill={PET_OUTLINE} />
      <rect x="13" y="8" width="1" height="5" fill={PET_OUTLINE} />
      <rect x="1" y="9" width="12" height="4" fill={F} />
      <rect x="1" y="13" width="12" height="1" fill={PET_OUTLINE} />

      {/* lighter belly */}
      <rect x="4" y="10" width="6" height="3" fill={P} />

      {/* paws */}
      <rect x="1" y="13" width="3" height="1" fill={DK} />
      <rect x="10" y="13" width="3" height="1" fill={DK} />

      {/* curly tail — pug signature! curves up and over */}
      <rect x="13" y="8" width="1" height="1" fill={F} />
      <rect x="13" y="7" width="1" height="1" fill={PET_OUTLINE} />
      <rect x="12" y="7" width="1" height="1" fill={F} />

      {/* subtle body shading */}
      <rect x="1" y="9" width="1" height="4" fill={DK} opacity="0.3" />
      <rect x="12" y="9" width="1" height="4" fill={DK} opacity="0.3" />
    </g>
  );
}

function BunnySprite() {
  const W = "#fafafa", G = "#bdbdbd", P = "#ffc4d8";
  return (
    <g>
      {/* tall ears */}
      <rect x="3" y="0" width="2" height="6" fill={PET_OUTLINE} />
      <rect x="8" y="0" width="2" height="6" fill={PET_OUTLINE} />
      <rect x="3" y="1" width="2" height="5" fill={W} />
      <rect x="8" y="1" width="2" height="5" fill={W} />
      <rect x="4" y="2" width="0.999" height="3" fill={P} />
      <rect x="8" y="2" width="1" height="3" fill={P} />
      {/* head */}
      <rect x="2" y="5" width="9" height="1" fill={PET_OUTLINE} />
      <rect x="1" y="6" width="11" height="1" fill={PET_OUTLINE} />
      <rect x="1" y="6" width="1" height="5" fill={PET_OUTLINE} />
      <rect x="11" y="6" width="1" height="5" fill={PET_OUTLINE} />
      <rect x="1" y="11" width="11" height="1" fill={PET_OUTLINE} />
      <rect x="2" y="6" width="9" height="5" fill={W} />
      {/* shading on right */}
      <rect x="9" y="7" width="2" height="3" fill={G} />
      {/* eyes */}
      <rect x="4" y="8" width="1" height="1" fill={EYE} />
      <rect x="8" y="8" width="1" height="1" fill={EYE} />
      {/* nose */}
      <rect x="6" y="9" width="1" height="1" fill={P} />
      {/* mouth */}
      <rect x="5" y="10" width="1" height="1" fill={PET_OUTLINE} />
      <rect x="7" y="10" width="1" height="1" fill={PET_OUTLINE} />
      {/* body / feet */}
      <rect x="2" y="12" width="9" height="1" fill={PET_OUTLINE} />
      <rect x="2" y="12" width="2" height="2" fill={W} />
      <rect x="9" y="12" width="2" height="2" fill={W} />
      <rect x="2" y="13" width="2" height="1" fill={PET_OUTLINE} />
      <rect x="9" y="13" width="2" height="1" fill={PET_OUTLINE} />
      {/* tail */}
      <rect x="11" y="10" width="2" height="2" fill={W} />
      <rect x="11" y="10" width="2" height="1" fill={PET_OUTLINE} />
      <rect x="13" y="11" width="1" height="1" fill={PET_OUTLINE} />
    </g>
  );
}

function HamsterSprite() {
  const G = "#deb887", D = "#a0522d", B = "#fff5e1", P = "#ffc4d8";
  return (
    <g>
      {/* small round ears */}
      <rect x="2" y="2" width="2" height="2" fill={PET_OUTLINE} />
      <rect x="10" y="2" width="2" height="2" fill={PET_OUTLINE} />
      <rect x="2" y="3" width="2" height="1" fill={G} />
      <rect x="10" y="3" width="2" height="1" fill={G} />
      {/* head outline (round) */}
      <rect x="2" y="3" width="10" height="1" fill={PET_OUTLINE} />
      <rect x="1" y="4" width="12" height="1" fill={PET_OUTLINE} />
      <rect x="0" y="5" width="1" height="6" fill={PET_OUTLINE} />
      <rect x="13" y="5" width="1" height="6" fill={PET_OUTLINE} />
      <rect x="1" y="11" width="12" height="1" fill={PET_OUTLINE} />
      <rect x="2" y="12" width="10" height="1" fill={PET_OUTLINE} />
      {/* body fill */}
      <rect x="1" y="5" width="12" height="6" fill={G} />
      <rect x="2" y="11" width="10" height="1" fill={G} />
      {/* belly */}
      <rect x="3" y="7" width="8" height="4" fill={B} />
      {/* eyes */}
      <rect x="4" y="6" width="1" height="1" fill={EYE} />
      <rect x="9" y="6" width="1" height="1" fill={EYE} />
      {/* nose */}
      <rect x="6" y="7" width="2" height="1" fill={P} />
      {/* cheek pouches (darker tufts) */}
      <rect x="1" y="8" width="1" height="2" fill={D} />
      <rect x="12" y="8" width="1" height="2" fill={D} />
      {/* feet */}
      <rect x="3" y="12" width="2" height="1" fill={D} />
      <rect x="9" y="12" width="2" height="1" fill={D} />
    </g>
  );
}

function FoxSprite() {
  const O = "#ef6c00", D = "#bf360c", B = "#fff5e1";
  return (
    <g>
      {/* tall pointy ears */}
      <rect x="1" y="0" width="3" height="1" fill={PET_OUTLINE} />
      <rect x="10" y="0" width="3" height="1" fill={PET_OUTLINE} />
      <rect x="0" y="1" width="1" height="2" fill={PET_OUTLINE} />
      <rect x="4" y="1" width="1" height="2" fill={PET_OUTLINE} />
      <rect x="9" y="1" width="1" height="2" fill={PET_OUTLINE} />
      <rect x="13" y="1" width="1" height="2" fill={PET_OUTLINE} />
      <rect x="1" y="1" width="3" height="2" fill={O} />
      <rect x="10" y="1" width="3" height="2" fill={O} />
      <rect x="2" y="2" width="1" height="1" fill={D} />
      <rect x="11" y="2" width="1" height="1" fill={D} />
      {/* head outline */}
      <rect x="1" y="3" width="12" height="1" fill={PET_OUTLINE} />
      <rect x="0" y="3" width="1" height="5" fill={PET_OUTLINE} />
      <rect x="13" y="3" width="1" height="5" fill={PET_OUTLINE} />
      <rect x="1" y="8" width="12" height="1" fill={PET_OUTLINE} />
      {/* head fill */}
      <rect x="1" y="4" width="12" height="4" fill={O} />
      {/* white face mask */}
      <rect x="4" y="5" width="6" height="3" fill={B} />
      <rect x="3" y="6" width="8" height="2" fill={B} />
      {/* eyes */}
      <rect x="4" y="5" width="1" height="1" fill={EYE} />
      <rect x="9" y="5" width="1" height="1" fill={EYE} />
      {/* nose */}
      <rect x="6" y="7" width="2" height="1" fill={EYE} />
      {/* body */}
      <rect x="2" y="9" width="10" height="1" fill={PET_OUTLINE} />
      <rect x="1" y="9" width="1" height="3" fill={PET_OUTLINE} />
      <rect x="12" y="9" width="1" height="3" fill={PET_OUTLINE} />
      <rect x="2" y="12" width="10" height="1" fill={PET_OUTLINE} />
      <rect x="2" y="10" width="10" height="2" fill={O} />
      <rect x="3" y="10" width="8" height="2" fill={B} />
      {/* feet */}
      <rect x="3" y="13" width="2" height="1" fill={PET_OUTLINE} />
      <rect x="9" y="13" width="2" height="1" fill={PET_OUTLINE} />
      {/* bushy tail */}
      <rect x="12" y="6" width="2" height="1" fill={PET_OUTLINE} />
      <rect x="13" y="7" width="1" height="2" fill={PET_OUTLINE} />
      <rect x="12" y="7" width="2" height="1" fill={O} />
      <rect x="13" y="8" width="1" height="1" fill={B} />
    </g>
  );
}

function PandaSprite() {
  const W = "#fafafa", D = "#1a1a1a", P = "#ffc4d8";
  return (
    <g>
      {/* black round ears */}
      <rect x="1" y="1" width="3" height="3" fill={D} />
      <rect x="10" y="1" width="3" height="3" fill={D} />
      {/* head */}
      <rect x="2" y="3" width="10" height="1" fill={PET_OUTLINE} />
      <rect x="1" y="4" width="12" height="1" fill={PET_OUTLINE} />
      <rect x="0" y="5" width="1" height="4" fill={PET_OUTLINE} />
      <rect x="13" y="5" width="1" height="4" fill={PET_OUTLINE} />
      <rect x="1" y="9" width="12" height="1" fill={PET_OUTLINE} />
      <rect x="1" y="5" width="12" height="4" fill={W} />
      {/* black eye patches */}
      <rect x="2" y="5" width="3" height="3" fill={D} />
      <rect x="9" y="5" width="3" height="3" fill={D} />
      {/* eyes */}
      <rect x="3" y="6" width="1" height="1" fill={W} />
      <rect x="10" y="6" width="1" height="1" fill={W} />
      {/* nose */}
      <rect x="6" y="7" width="2" height="1" fill={D} />
      {/* mouth */}
      <rect x="6" y="8" width="2" height="1" fill={P} />
      {/* body */}
      <rect x="1" y="10" width="12" height="1" fill={PET_OUTLINE} />
      <rect x="0" y="10" width="1" height="3" fill={PET_OUTLINE} />
      <rect x="13" y="10" width="1" height="3" fill={PET_OUTLINE} />
      <rect x="1" y="13" width="12" height="1" fill={PET_OUTLINE} />
      <rect x="1" y="11" width="12" height="2" fill={W} />
      {/* black arms */}
      <rect x="1" y="11" width="3" height="2" fill={D} />
      <rect x="10" y="11" width="3" height="2" fill={D} />
      {/* feet */}
      <rect x="3" y="13" width="3" height="1" fill={D} />
      <rect x="8" y="13" width="3" height="1" fill={D} />
    </g>
  );
}

export function PetGroup({ petId }: { petId: string }) {
  switch (petId) {
    case "cat":     return <CatSprite />;
    case "dog":     return <DogSprite />;
    case "pug":     return <PugSprite />;
    case "bunny":   return <BunnySprite />;
    case "hamster": return <HamsterSprite />;
    case "fox":     return <FoxSprite />;
    case "panda":   return <PandaSprite />;
    default:        return <CatSprite />;
  }
}

// Standalone pet sprite for picker tiles. Pure SVG, scales with parent.
export function PetSprite({ petId }: { petId: string }) {
  return (
    <svg
      viewBox="0 0 14 14"
      shapeRendering="crispEdges"
      className="w-full h-full"
      style={{ imageRendering: "pixelated" }}
    >
      <PetGroup petId={petId} />
    </svg>
  );
}

// =====================================================================
// OUTFIT SPRITES — pixel-art garments. Each ~14x14 SVG group.
// =====================================================================

const OUTLINE = "#3d2818";

function PufferJacket({ main, dark, hood }: { main: string; dark: string; hood: string }) {
  return (
    <g>
      {/* hood */}
      <rect x="4" y="0" width="6" height="1" fill={OUTLINE} />
      <rect x="3" y="1" width="8" height="1" fill={OUTLINE} />
      <rect x="4" y="1" width="6" height="1" fill={hood} />
      {/* shoulders */}
      <rect x="2" y="2" width="10" height="1" fill={OUTLINE} />
      {/* sleeves */}
      <rect x="0" y="3" width="1" height="6" fill={OUTLINE} />
      <rect x="13" y="3" width="1" height="6" fill={OUTLINE} />
      <rect x="0" y="2" width="2" height="1" fill={OUTLINE} />
      <rect x="12" y="2" width="2" height="1" fill={OUTLINE} />
      <rect x="1" y="3" width="1" height="6" fill={main} />
      <rect x="12" y="3" width="1" height="6" fill={main} />
      {/* cuffs */}
      <rect x="0" y="9" width="2" height="1" fill={OUTLINE} />
      <rect x="12" y="9" width="2" height="1" fill={OUTLINE} />
      {/* body */}
      <rect x="2" y="3" width="10" height="9" fill={main} />
      <rect x="1" y="3" width="1" height="9" fill={OUTLINE} />
      <rect x="12" y="3" width="1" height="9" fill={OUTLINE} />
      <rect x="2" y="12" width="10" height="1" fill={OUTLINE} />
      {/* quilted seams */}
      <rect x="2" y="6" width="10" height="1" fill={dark} />
      <rect x="2" y="9" width="10" height="1" fill={dark} />
      {/* zipper */}
      <rect x="6" y="3" width="1" height="9" fill={OUTLINE} />
      <rect x="7" y="3" width="1" height="9" fill={dark} />
      {/* highlight */}
      <rect x="3" y="3" width="3" height="1" fill="#fff" opacity="0.25" />
    </g>
  );
}

function RedPufferSprite()  { return <PufferJacket main="#ef5350" dark="#b71c1c" hood="#ef5350" />; }
function BluePufferSprite() { return <PufferJacket main="#5c6bc0" dark="#283593" hood="#5c6bc0" />; }

function DenimShirtSprite() {
  const B = "#5e84b0", DB = "#3a5680", W = "#fafafa";
  return (
    <g>
      {/* collar */}
      <rect x="5" y="0" width="2" height="1" fill={OUTLINE} />
      <rect x="7" y="0" width="2" height="1" fill={OUTLINE} />
      <rect x="4" y="1" width="2" height="1" fill={B} />
      <rect x="8" y="1" width="2" height="1" fill={B} />
      <rect x="4" y="1" width="1" height="1" fill={OUTLINE} />
      <rect x="9" y="1" width="1" height="1" fill={OUTLINE} />
      <rect x="6" y="1" width="2" height="1" fill={W} />
      {/* shoulders */}
      <rect x="2" y="2" width="10" height="1" fill={OUTLINE} />
      {/* sleeves */}
      <rect x="0" y="2" width="2" height="1" fill={OUTLINE} />
      <rect x="12" y="2" width="2" height="1" fill={OUTLINE} />
      <rect x="0" y="3" width="1" height="6" fill={OUTLINE} />
      <rect x="13" y="3" width="1" height="6" fill={OUTLINE} />
      <rect x="1" y="3" width="1" height="6" fill={B} />
      <rect x="12" y="3" width="1" height="6" fill={B} />
      <rect x="0" y="9" width="2" height="1" fill={OUTLINE} />
      <rect x="12" y="9" width="2" height="1" fill={OUTLINE} />
      {/* body */}
      <rect x="1" y="3" width="1" height="10" fill={OUTLINE} />
      <rect x="12" y="3" width="1" height="10" fill={OUTLINE} />
      <rect x="2" y="3" width="10" height="9" fill={B} />
      <rect x="2" y="12" width="10" height="1" fill={OUTLINE} />
      {/* shading */}
      <rect x="2" y="3" width="1" height="9" fill={DB} />
      <rect x="11" y="3" width="1" height="9" fill={DB} />
      {/* button placket */}
      <rect x="6" y="3" width="2" height="9" fill={DB} />
      <rect x="6" y="4" width="1" height="1" fill={W} />
      <rect x="6" y="6" width="1" height="1" fill={W} />
      <rect x="6" y="8" width="1" height="1" fill={W} />
      <rect x="6" y="10" width="1" height="1" fill={W} />
      {/* chest pocket */}
      <rect x="3" y="5" width="2" height="2" fill={DB} />
    </g>
  );
}

function HeartTeeSprite() {
  const W = "#fafafa", G = "#dcdcdc", R = "#ef5350";
  return (
    <g>
      {/* neckline */}
      <rect x="5" y="0" width="4" height="1" fill={OUTLINE} />
      <rect x="5" y="1" width="4" height="1" fill={G} />
      {/* shoulders */}
      <rect x="2" y="1" width="3" height="1" fill={OUTLINE} />
      <rect x="9" y="1" width="3" height="1" fill={OUTLINE} />
      {/* sleeves */}
      <rect x="0" y="2" width="2" height="1" fill={OUTLINE} />
      <rect x="12" y="2" width="2" height="1" fill={OUTLINE} />
      <rect x="0" y="3" width="1" height="3" fill={OUTLINE} />
      <rect x="13" y="3" width="1" height="3" fill={OUTLINE} />
      <rect x="1" y="3" width="1" height="3" fill={W} />
      <rect x="12" y="3" width="1" height="3" fill={W} />
      <rect x="0" y="6" width="2" height="1" fill={OUTLINE} />
      <rect x="12" y="6" width="2" height="1" fill={OUTLINE} />
      {/* body */}
      <rect x="1" y="2" width="1" height="11" fill={OUTLINE} />
      <rect x="12" y="2" width="1" height="11" fill={OUTLINE} />
      <rect x="2" y="2" width="10" height="10" fill={W} />
      <rect x="2" y="12" width="10" height="1" fill={OUTLINE} />
      {/* shading */}
      <rect x="2" y="2" width="1" height="10" fill={G} />
      {/* heart */}
      <rect x="5" y="5" width="1" height="1" fill={R} />
      <rect x="8" y="5" width="1" height="1" fill={R} />
      <rect x="4" y="6" width="6" height="2" fill={R} />
      <rect x="5" y="8" width="4" height="1" fill={R} />
      <rect x="6" y="9" width="2" height="1" fill={R} />
    </g>
  );
}

function LeatherJacketSprite() {
  const B = "#2a2a2a", DG = "#0a0a0a", S = "#9e9e9e";
  return (
    <g>
      {/* collar/lapels (popped) */}
      <rect x="3" y="1" width="3" height="2" fill={OUTLINE} />
      <rect x="8" y="1" width="3" height="2" fill={OUTLINE} />
      <rect x="3" y="2" width="2" height="1" fill={B} />
      <rect x="9" y="2" width="2" height="1" fill={B} />
      {/* shoulders */}
      <rect x="2" y="2" width="10" height="1" fill={OUTLINE} />
      {/* sleeves */}
      <rect x="0" y="2" width="2" height="1" fill={OUTLINE} />
      <rect x="12" y="2" width="2" height="1" fill={OUTLINE} />
      <rect x="0" y="3" width="1" height="6" fill={OUTLINE} />
      <rect x="13" y="3" width="1" height="6" fill={OUTLINE} />
      <rect x="1" y="3" width="1" height="6" fill={B} />
      <rect x="12" y="3" width="1" height="6" fill={B} />
      <rect x="0" y="9" width="2" height="1" fill={S} />
      <rect x="12" y="9" width="2" height="1" fill={S} />
      {/* body */}
      <rect x="1" y="3" width="1" height="10" fill={OUTLINE} />
      <rect x="12" y="3" width="1" height="10" fill={OUTLINE} />
      <rect x="2" y="3" width="10" height="9" fill={B} />
      <rect x="2" y="12" width="10" height="1" fill={OUTLINE} />
      {/* shoulder highlight */}
      <rect x="3" y="3" width="8" height="1" fill="#3d3d3d" />
      <rect x="3" y="3" width="3" height="1" fill={S} opacity="0.5" />
      {/* lapels */}
      <rect x="5" y="3" width="1" height="4" fill={DG} />
      <rect x="8" y="3" width="1" height="4" fill={DG} />
      {/* asymmetric zipper */}
      <rect x="8" y="4" width="1" height="8" fill={S} />
      {/* zipper teeth dots */}
      <rect x="8" y="5" width="1" height="1" fill={DG} />
      <rect x="8" y="7" width="1" height="1" fill={DG} />
      <rect x="8" y="9" width="1" height="1" fill={DG} />
      {/* belt */}
      <rect x="2" y="11" width="10" height="1" fill={DG} />
    </g>
  );
}

function DressSprite({ main, dark, light }: { main: string; dark: string; light: string }) {
  return (
    <g>
      {/* straps */}
      <rect x="4" y="0" width="2" height="2" fill={OUTLINE} />
      <rect x="8" y="0" width="2" height="2" fill={OUTLINE} />
      <rect x="4" y="0" width="2" height="2" fill={main} />
      <rect x="8" y="0" width="2" height="2" fill={main} />
      <rect x="4" y="0" width="1" height="2" fill={OUTLINE} />
      <rect x="9" y="0" width="1" height="2" fill={OUTLINE} />
      {/* bodice top */}
      <rect x="3" y="2" width="8" height="1" fill={OUTLINE} />
      <rect x="2" y="3" width="10" height="1" fill={OUTLINE} />
      <rect x="2" y="3" width="1" height="3" fill={OUTLINE} />
      <rect x="11" y="3" width="1" height="3" fill={OUTLINE} />
      <rect x="3" y="3" width="8" height="3" fill={main} />
      {/* bodice highlight */}
      <rect x="3" y="3" width="1" height="3" fill={light} />
      {/* waistband */}
      <rect x="2" y="6" width="10" height="1" fill={dark} />
      {/* skirt — A-line flare */}
      <rect x="2" y="7" width="10" height="1" fill={OUTLINE} />
      <rect x="1" y="7" width="1" height="1" fill={OUTLINE} />
      <rect x="12" y="7" width="1" height="1" fill={OUTLINE} />
      <rect x="1" y="8" width="12" height="3" fill={main} />
      <rect x="0" y="8" width="1" height="3" fill={OUTLINE} />
      <rect x="13" y="8" width="1" height="3" fill={OUTLINE} />
      <rect x="0" y="11" width="14" height="1" fill={OUTLINE} />
      <rect x="0" y="11" width="14" height="1" fill={dark} />
      <rect x="0" y="12" width="14" height="1" fill={OUTLINE} />
      {/* skirt highlight */}
      <rect x="1" y="8" width="2" height="3" fill={light} />
      {/* skirt shading */}
      <rect x="11" y="8" width="2" height="3" fill={dark} />
    </g>
  );
}

function PinkDressSprite()   { return <DressSprite main="#ff6b9d" dark="#c2185b" light="#ffb3cc" />; }
function YellowDressSprite() { return <DressSprite main="#ffd54f" dark="#f9a825" light="#fff59d" />; }

function OverallsSprite() {
  const B = "#4a6fa5", DB = "#283b6b", S = "#c2a878";
  return (
    <g>
      {/* shoulder straps */}
      <rect x="3" y="0" width="2" height="6" fill={OUTLINE} />
      <rect x="9" y="0" width="2" height="6" fill={OUTLINE} />
      <rect x="3" y="0" width="2" height="6" fill={B} />
      <rect x="9" y="0" width="2" height="6" fill={B} />
      <rect x="3" y="0" width="1" height="6" fill={DB} />
      <rect x="9" y="0" width="1" height="6" fill={DB} />
      {/* buckles */}
      <rect x="3" y="2" width="2" height="1" fill={S} />
      <rect x="9" y="2" width="2" height="1" fill={S} />
      {/* bib */}
      <rect x="4" y="3" width="6" height="1" fill={OUTLINE} />
      <rect x="4" y="4" width="6" height="3" fill={B} />
      <rect x="4" y="4" width="1" height="3" fill={DB} />
      {/* pocket on bib */}
      <rect x="6" y="5" width="2" height="1" fill={DB} />
      {/* waist */}
      <rect x="2" y="6" width="10" height="1" fill={OUTLINE} />
      <rect x="1" y="7" width="12" height="1" fill={OUTLINE} />
      {/* pants */}
      <rect x="1" y="8" width="12" height="4" fill={B} />
      <rect x="0" y="8" width="1" height="4" fill={OUTLINE} />
      <rect x="13" y="8" width="1" height="4" fill={OUTLINE} />
      {/* leg gap */}
      <rect x="6" y="8" width="2" height="4" fill={OUTLINE} />
      <rect x="7" y="8" width="1" height="4" fill={DB} />
      {/* cuffs */}
      <rect x="0" y="12" width="14" height="1" fill={OUTLINE} />
      {/* shading */}
      <rect x="1" y="8" width="1" height="4" fill={DB} />
      <rect x="12" y="8" width="1" height="4" fill={DB} />
    </g>
  );
}

function DenimShortsSprite() {
  const B = "#5e84b0", DB = "#3a5680", R = "#ef5350";
  return (
    <g>
      {/* waistband */}
      <rect x="1" y="2" width="12" height="1" fill={OUTLINE} />
      <rect x="1" y="3" width="12" height="2" fill={B} />
      <rect x="1" y="3" width="12" height="1" fill={DB} />
      {/* drawstring */}
      <rect x="6" y="2" width="2" height="1" fill={R} />
      <rect x="5" y="3" width="1" height="1" fill={R} />
      <rect x="8" y="3" width="1" height="1" fill={R} />
      <rect x="6" y="4" width="2" height="1" fill={R} />
      {/* shorts body */}
      <rect x="0" y="5" width="14" height="1" fill={OUTLINE} />
      <rect x="0" y="5" width="1" height="6" fill={OUTLINE} />
      <rect x="13" y="5" width="1" height="6" fill={OUTLINE} />
      <rect x="1" y="5" width="12" height="6" fill={B} />
      <rect x="0" y="11" width="14" height="1" fill={OUTLINE} />
      {/* leg split */}
      <rect x="6" y="6" width="2" height="6" fill={OUTLINE} />
      <rect x="7" y="6" width="1" height="5" fill={DB} />
      {/* shading */}
      <rect x="1" y="5" width="1" height="6" fill={DB} />
      <rect x="12" y="5" width="1" height="6" fill={DB} />
      {/* pockets */}
      <rect x="2" y="6" width="2" height="2" fill={DB} />
      <rect x="10" y="6" width="2" height="2" fill={DB} />
    </g>
  );
}

export function OutfitGroup({ outfitId }: { outfitId: string }) {
  switch (outfitId) {
    case "red_puffer":   return <RedPufferSprite />;
    case "blue_puffer":  return <BluePufferSprite />;
    case "denim_shirt":  return <DenimShirtSprite />;
    case "heart_tee":    return <HeartTeeSprite />;
    case "leather":      return <LeatherJacketSprite />;
    case "pink_dress":   return <PinkDressSprite />;
    case "yellow_dress": return <YellowDressSprite />;
    case "overalls":     return <OverallsSprite />;
    case "denim_shorts": return <DenimShortsSprite />;
    default:             return <RedPufferSprite />;
  }
}

// Standalone outfit sprite for picker tiles. Pure SVG, scales with parent.
export function OutfitSprite({ outfitId }: { outfitId: string }) {
  return (
    <svg
      viewBox="0 0 14 14"
      shapeRendering="crispEdges"
      className="w-full h-full"
      style={{ imageRendering: "pixelated" }}
    >
      <OutfitGroup outfitId={outfitId} />
    </svg>
  );
}

// =====================================================================
// LAYERED CHARACTER SYSTEM (inspired by Stardew Dressup)
//
// `CharacterBody` renders the base sprite (skin head with hair + face,
// neck, arms, torso, hips, legs, feet). It is drawn first.
//
// `WornOutfit` then renders an overlay that paints the garment colors
// onto the body's torso/legs/feet — collar, sleeves, shirt, pants/skirt,
// shoes. Skin shows through wherever the overlay leaves a hole (face,
// bare arms, legs under a dress, etc.).
//
// Total sprite is 10w × 24h, drawn from (0,0). The room positions it.
// =====================================================================

interface WornProps { skin: string }

// Body part rows (so overlays know where to paint):
//   0-2  hair top
//   2-7  face/head
//   7    chin
//   8    neck
//   9    shoulders
//   10-15 torso (arms at cols 0,9; body at cols 1-8)
//   16   hips
//   17-21 legs (split: legs at cols 2-3 and 6-7)
//   22   ankles
//   23   feet

// ---- BASE BODY (head + skin everywhere) ----------------------------------

export function CharacterBody({ characterId }: { characterId: string }) {
  const c = getCharacter(characterId);
  const { skin, hair, hairStyle } = c;
  return (
    <g>
      {/* hair top edge */}
      <rect x="2" y="0" width="6" height="1" fill={OUTLINE} />
      <rect x="1" y="1" width="8" height="1" fill={OUTLINE} />
      <rect x="1" y="1" width="8" height="1" fill={hair} />
      <rect x="0" y="2" width="10" height="1" fill={hair} />
      {/* head outline sides */}
      <rect x="0" y="2" width="1" height="5" fill={OUTLINE} />
      <rect x="9" y="2" width="1" height="5" fill={OUTLINE} />
      {/* hair sides framing the face */}
      <rect x="1" y="3" width="1" height="4" fill={hair} />
      <rect x="8" y="3" width="1" height="4" fill={hair} />
      {/* face skin */}
      <rect x="2" y="3" width="6" height="4" fill={skin} />
      {/* face shading bottom */}
      <rect x="2" y="6" width="6" height="1" fill="#000" opacity="0.1" />
      {/* eyes */}
      <rect x="3" y="4" width="1" height="1" fill="#1a1a1a" />
      <rect x="6" y="4" width="1" height="1" fill="#1a1a1a" />
      {/* mouth */}
      <rect x="4" y="6" width="2" height="1" fill="#c2185b" />
      {/* chin row 7 */}
      <rect x="1" y="7" width="1" height="1" fill={OUTLINE} />
      <rect x="8" y="7" width="1" height="1" fill={OUTLINE} />
      <rect x="2" y="7" width="6" height="1" fill={skin} />
      {/* neck row 8 */}
      <rect x="3" y="8" width="1" height="1" fill={OUTLINE} />
      <rect x="6" y="8" width="1" height="1" fill={OUTLINE} />
      <rect x="4" y="8" width="2" height="1" fill={skin} />
      {/* shoulders row 9 */}
      <rect x="0" y="9" width="10" height="1" fill={OUTLINE} />
      {/* torso fill rows 10-15 (arms at 0/9, body 1-8) */}
      <rect x="0" y="10" width="1" height="6" fill={OUTLINE} />
      <rect x="9" y="10" width="1" height="6" fill={OUTLINE} />
      <rect x="1" y="10" width="8" height="6" fill={skin} />
      {/* hips row 16 */}
      <rect x="1" y="16" width="8" height="1" fill={OUTLINE} />
      <rect x="2" y="16" width="6" height="1" fill={skin} />
      {/* legs rows 17-21 (split with outline gap at col 4-5) */}
      <rect x="1" y="17" width="1" height="5" fill={OUTLINE} />
      <rect x="8" y="17" width="1" height="5" fill={OUTLINE} />
      <rect x="4" y="17" width="2" height="5" fill={OUTLINE} />
      <rect x="2" y="17" width="2" height="5" fill={skin} />
      <rect x="6" y="17" width="2" height="5" fill={skin} />
      {/* ankles row 22 */}
      <rect x="1" y="22" width="8" height="1" fill={OUTLINE} />
      {/* feet row 23 */}
      <rect x="2" y="23" width="2" height="1" fill="#3d2818" />
      <rect x="6" y="23" width="2" height="1" fill="#3d2818" />

      {/* hair style variants */}
      {hairStyle === "long" && (
        <>
          <rect x="0" y="3" width="1" height="6" fill={hair} />
          <rect x="9" y="3" width="1" height="6" fill={hair} />
        </>
      )}
      {hairStyle === "curly" && (
        <>
          <rect x="-1" y="2" width="1" height="3" fill={hair} />
          <rect x="10" y="2" width="1" height="3" fill={hair} />
        </>
      )}
      {hairStyle === "spiky" && (
        <>
          <rect x="2" y="-1" width="1" height="1" fill={hair} />
          <rect x="4" y="-1" width="1" height="1" fill={hair} />
          <rect x="6" y="-1" width="1" height="1" fill={hair} />
          <rect x="8" y="-1" width="1" height="1" fill={hair} />
        </>
      )}
      {hairStyle === "bun" && (
        <>
          <rect x="3" y="-2" width="4" height="2" fill={hair} />
          <rect x="3" y="-2" width="4" height="1" fill={OUTLINE} />
        </>
      )}
      {hairStyle === "ponytail" && (
        <>
          <rect x="9" y="3" width="1" height="3" fill={hair} />
          <rect x="10" y="4" width="1" height="2" fill={hair} />
        </>
      )}
    </g>
  );
}

// ---- OUTFIT OVERLAYS — paint garment over the base body ----------------

// Reusable: simple long pants that cover rows 16-21 + shoes row 23.
function PantsOverlay({ main, dark, shoe = "#1a1a1a" }: { main: string; dark: string; shoe?: string }) {
  return (
    <g>
      {/* hip waistband */}
      <rect x="2" y="16" width="6" height="1" fill={dark} />
      {/* legs (cover skin from row 17-21, leaving outline at col 4-5) */}
      <rect x="2" y="17" width="2" height="5" fill={main} />
      <rect x="6" y="17" width="2" height="5" fill={main} />
      <rect x="2" y="17" width="1" height="5" fill={dark} />
      <rect x="6" y="17" width="1" height="5" fill={dark} />
      {/* shoes */}
      <rect x="2" y="23" width="2" height="1" fill={shoe} />
      <rect x="6" y="23" width="2" height="1" fill={shoe} />
    </g>
  );
}

// Simple sleeves + collar/torso block for shirts that fit a 10w × 7h slot
// (rows 9-15). main fills body, dark adds shading.
function ShirtBase({ main, dark }: { main: string; dark: string }) {
  return (
    <g>
      {/* shoulder line */}
      <rect x="0" y="9" width="10" height="1" fill={OUTLINE} />
      {/* torso fill rows 10-15 */}
      <rect x="1" y="10" width="8" height="6" fill={main} />
      {/* arm shading at edges */}
      <rect x="1" y="10" width="1" height="6" fill={dark} />
      <rect x="8" y="10" width="1" height="6" fill={dark} />
      {/* sleeve cuffs at row 14 (leave hands as skin in row 15) */}
      <rect x="0" y="14" width="1" height="1" fill={dark} />
      <rect x="9" y="14" width="1" height="1" fill={dark} />
      <rect x="0" y="14" width="1" height="1" fill={OUTLINE} />
      <rect x="9" y="14" width="1" height="1" fill={OUTLINE} />
    </g>
  );
}

function WornRedPuffer({ skin }: WornProps) {
  const M = "#ef5350", D = "#b71c1c", H = "#ff8a80";
  return (
    <g>
      {/* hood collar */}
      <rect x="3" y="8" width="4" height="1" fill={D} />
      <rect x="2" y="8" width="1" height="1" fill={OUTLINE} />
      <rect x="7" y="8" width="1" height="1" fill={OUTLINE} />
      <ShirtBase main={M} dark={D} />
      {/* quilted seams */}
      <rect x="1" y="11" width="8" height="1" fill={D} />
      <rect x="1" y="13" width="8" height="1" fill={D} />
      {/* center zipper */}
      <rect x="4" y="10" width="1" height="6" fill={D} />
      <rect x="5" y="10" width="1" height="6" fill={OUTLINE} />
      {/* highlight */}
      <rect x="2" y="10" width="2" height="1" fill={H} />
      {/* hem */}
      <rect x="1" y="15" width="8" height="1" fill={OUTLINE} />
      {/* hands stay skin (overlay didn't paint cols 0,9 row 15) */}
      <rect x="0" y="15" width="1" height="1" fill={skin} />
      <rect x="9" y="15" width="1" height="1" fill={skin} />
      <PantsOverlay main="#3d3d4f" dark="#1f1f33" />
    </g>
  );
}

function WornBluePuffer({ skin }: WornProps) {
  const M = "#5c6bc0", D = "#283593", H = "#9fa8da";
  return (
    <g>
      <rect x="3" y="8" width="4" height="1" fill={D} />
      <rect x="2" y="8" width="1" height="1" fill={OUTLINE} />
      <rect x="7" y="8" width="1" height="1" fill={OUTLINE} />
      <ShirtBase main={M} dark={D} />
      <rect x="1" y="11" width="8" height="1" fill={D} />
      <rect x="1" y="13" width="8" height="1" fill={D} />
      <rect x="4" y="10" width="1" height="6" fill={D} />
      <rect x="5" y="10" width="1" height="6" fill={OUTLINE} />
      <rect x="2" y="10" width="2" height="1" fill={H} />
      <rect x="1" y="15" width="8" height="1" fill={OUTLINE} />
      <rect x="0" y="15" width="1" height="1" fill={skin} />
      <rect x="9" y="15" width="1" height="1" fill={skin} />
      <PantsOverlay main="#3d3d4f" dark="#1f1f33" />
    </g>
  );
}

function WornDenimShirt({ skin }: WornProps) {
  const M = "#5e84b0", D = "#3a5680", W = "#fafafa";
  return (
    <g>
      {/* collar V */}
      <rect x="4" y="8" width="2" height="1" fill={W} />
      <rect x="3" y="8" width="1" height="1" fill={OUTLINE} />
      <rect x="6" y="8" width="1" height="1" fill={OUTLINE} />
      <ShirtBase main={M} dark={D} />
      {/* button placket */}
      <rect x="4" y="10" width="2" height="6" fill={D} />
      <rect x="4" y="11" width="1" height="1" fill={W} />
      <rect x="4" y="13" width="1" height="1" fill={W} />
      <rect x="4" y="15" width="1" height="1" fill={W} />
      {/* chest pocket */}
      <rect x="6" y="11" width="2" height="2" fill={D} />
      {/* hem */}
      <rect x="1" y="15" width="8" height="1" fill={OUTLINE} />
      <rect x="0" y="15" width="1" height="1" fill={skin} />
      <rect x="9" y="15" width="1" height="1" fill={skin} />
      <PantsOverlay main={M} dark={D} shoe="#5d2f0a" />
    </g>
  );
}

function WornHeartTee({ skin }: WornProps) {
  const W = "#fafafa", G = "#dcdcdc", R = "#ef5350", J = "#5e84b0", DJ = "#3a5680";
  return (
    <g>
      {/* round neckline */}
      <rect x="4" y="8" width="2" height="1" fill={G} />
      <rect x="3" y="8" width="1" height="1" fill={OUTLINE} />
      <rect x="6" y="8" width="1" height="1" fill={OUTLINE} />
      <ShirtBase main={W} dark={G} />
      {/* heart in center */}
      <rect x="3" y="11" width="1" height="1" fill={R} />
      <rect x="6" y="11" width="1" height="1" fill={R} />
      <rect x="2" y="12" width="6" height="2" fill={R} />
      <rect x="3" y="14" width="4" height="1" fill={R} />
      <rect x="4" y="15" width="2" height="1" fill={R} />
      {/* short sleeves — leave lower arms as skin */}
      <rect x="0" y="11" width="1" height="5" fill={skin} />
      <rect x="9" y="11" width="1" height="5" fill={skin} />
      <rect x="0" y="11" width="1" height="5" fill="#000" opacity="0.12" />
      <rect x="9" y="11" width="1" height="5" fill="#000" opacity="0.12" />
      {/* sleeve cap */}
      <rect x="0" y="10" width="1" height="1" fill={W} />
      <rect x="9" y="10" width="1" height="1" fill={W} />
      <PantsOverlay main={J} dark={DJ} shoe={W} />
    </g>
  );
}

function WornLeather({ skin }: WornProps) {
  const M = "#2a2a2a", D = "#0a0a0a", S = "#9e9e9e";
  return (
    <g>
      {/* popped collar */}
      <rect x="2" y="8" width="2" height="1" fill={M} />
      <rect x="6" y="8" width="2" height="1" fill={M} />
      <rect x="2" y="8" width="1" height="1" fill={OUTLINE} />
      <rect x="7" y="8" width="1" height="1" fill={OUTLINE} />
      <ShirtBase main={M} dark={D} />
      {/* shoulder highlight */}
      <rect x="2" y="10" width="6" height="1" fill="#3d3d3d" />
      {/* lapels V */}
      <rect x="4" y="10" width="1" height="3" fill={D} />
      <rect x="5" y="10" width="1" height="3" fill={D} />
      {/* asymmetric zipper */}
      <rect x="5" y="11" width="1" height="4" fill={S} />
      <rect x="5" y="12" width="1" height="1" fill={D} />
      <rect x="5" y="14" width="1" height="1" fill={D} />
      {/* belt */}
      <rect x="1" y="15" width="8" height="1" fill={D} />
      {/* hands */}
      <rect x="0" y="15" width="1" height="1" fill={skin} />
      <rect x="9" y="15" width="1" height="1" fill={skin} />
      <PantsOverlay main={M} dark={D} />
    </g>
  );
}

function DressOverlay({ main, dark, light, skin }: { main: string; dark: string; light: string; skin: string }) {
  return (
    <g>
      {/* straps */}
      <rect x="3" y="8" width="1" height="1" fill={main} />
      <rect x="6" y="8" width="1" height="1" fill={main} />
      <ShirtBase main={main} dark={dark} />
      {/* bodice highlight */}
      <rect x="2" y="10" width="1" height="5" fill={light} />
      {/* waist band */}
      <rect x="1" y="15" width="8" height="1" fill={dark} />
      {/* short sleeves — bare arms */}
      <rect x="0" y="11" width="1" height="5" fill={skin} />
      <rect x="9" y="11" width="1" height="5" fill={skin} />
      {/* sleeve caps */}
      <rect x="0" y="10" width="1" height="1" fill={main} />
      <rect x="9" y="10" width="1" height="1" fill={main} />
      {/* skirt rows 16-19 (flares wider) */}
      <rect x="0" y="16" width="10" height="1" fill={OUTLINE} />
      <rect x="0" y="17" width="10" height="3" fill={main} />
      <rect x="0" y="17" width="1" height="3" fill={dark} />
      <rect x="9" y="17" width="1" height="3" fill={dark} />
      <rect x="1" y="17" width="1" height="3" fill={light} />
      <rect x="0" y="20" width="10" height="1" fill={dark} />
      {/* skirt hem dots */}
      <rect x="2" y="19" width="1" height="1" fill={light} />
      <rect x="5" y="19" width="1" height="1" fill={light} />
      <rect x="8" y="19" width="1" height="1" fill={light} />
      {/* bare legs rows 20-22 (skin) */}
      <rect x="2" y="20" width="2" height="2" fill={skin} />
      <rect x="6" y="20" width="2" height="2" fill={skin} />
      <rect x="2" y="20" width="1" height="2" fill="#000" opacity="0.12" />
      <rect x="6" y="20" width="1" height="2" fill="#000" opacity="0.12" />
      {/* matching shoes */}
      <rect x="2" y="23" width="2" height="1" fill={dark} />
      <rect x="6" y="23" width="2" height="1" fill={dark} />
    </g>
  );
}

function WornPinkDress({ skin }: WornProps)   { return <DressOverlay main="#ff6b9d" dark="#c2185b" light="#ffb3cc" skin={skin} />; }
function WornYellowDress({ skin }: WornProps) { return <DressOverlay main="#ffd54f" dark="#f9a825" light="#fff59d" skin={skin} />; }

function WornOveralls({ skin }: WornProps) {
  const M = "#4a6fa5", D = "#283b6b", S = "#c2a878", W = "#fafafa";
  return (
    <g>
      {/* white t-shirt under */}
      <rect x="0" y="9" width="10" height="1" fill={OUTLINE} />
      <rect x="1" y="10" width="8" height="6" fill={W} />
      <rect x="1" y="10" width="1" height="6" fill="#dcdcdc" />
      <rect x="8" y="10" width="1" height="6" fill="#dcdcdc" />
      {/* short sleeves — bare arms below */}
      <rect x="0" y="11" width="1" height="5" fill={skin} />
      <rect x="9" y="11" width="1" height="5" fill={skin} />
      <rect x="0" y="10" width="1" height="1" fill={W} />
      <rect x="9" y="10" width="1" height="1" fill={W} />
      {/* shoulder straps */}
      <rect x="2" y="10" width="2" height="6" fill={M} />
      <rect x="6" y="10" width="2" height="6" fill={M} />
      <rect x="2" y="10" width="1" height="6" fill={D} />
      <rect x="6" y="10" width="1" height="6" fill={D} />
      {/* buckles */}
      <rect x="2" y="11" width="2" height="1" fill={S} />
      <rect x="6" y="11" width="2" height="1" fill={S} />
      {/* bib */}
      <rect x="3" y="12" width="4" height="3" fill={M} />
      <rect x="3" y="12" width="1" height="3" fill={D} />
      {/* bib pocket */}
      <rect x="4" y="13" width="2" height="1" fill={D} />
      {/* hands */}
      <rect x="0" y="15" width="1" height="1" fill={skin} />
      <rect x="9" y="15" width="1" height="1" fill={skin} />
      <PantsOverlay main={M} dark={D} shoe="#5d2f0a" />
    </g>
  );
}

function WornDenimShorts({ skin }: WornProps) {
  const P = "#ff6b9d", DP = "#c2185b", J = "#5e84b0", DJ = "#3a5680", R = "#ef5350", W = "#fafafa";
  return (
    <g>
      {/* pink crop top */}
      <ShirtBase main={P} dark={DP} />
      {/* short sleeves — bare arms */}
      <rect x="0" y="11" width="1" height="5" fill={skin} />
      <rect x="9" y="11" width="1" height="5" fill={skin} />
      <rect x="0" y="10" width="1" height="1" fill={P} />
      <rect x="9" y="10" width="1" height="1" fill={P} />
      {/* exposed midriff (skin) */}
      <rect x="1" y="14" width="8" height="2" fill={skin} />
      <rect x="1" y="14" width="1" height="2" fill="#000" opacity="0.1" />
      <rect x="8" y="14" width="1" height="2" fill="#000" opacity="0.1" />
      {/* denim shorts waistband + drawstring */}
      <rect x="1" y="16" width="8" height="1" fill={DJ} />
      <rect x="4" y="16" width="2" height="1" fill={R} />
      {/* shorts (only rows 17-18) */}
      <rect x="2" y="17" width="2" height="2" fill={J} />
      <rect x="6" y="17" width="2" height="2" fill={J} />
      <rect x="2" y="17" width="1" height="2" fill={DJ} />
      <rect x="6" y="17" width="1" height="2" fill={DJ} />
      {/* bare legs rows 19-21 */}
      <rect x="2" y="19" width="2" height="3" fill={skin} />
      <rect x="6" y="19" width="2" height="3" fill={skin} />
      <rect x="2" y="19" width="1" height="3" fill="#000" opacity="0.12" />
      <rect x="6" y="19" width="1" height="3" fill="#000" opacity="0.12" />
      {/* white sneakers */}
      <rect x="2" y="23" width="2" height="1" fill={W} />
      <rect x="6" y="23" width="2" height="1" fill={W} />
    </g>
  );
}

export function WornOutfit({ outfitId, skin }: { outfitId: string; skin: string }) {
  switch (outfitId) {
    case "red_puffer":   return <WornRedPuffer skin={skin} />;
    case "blue_puffer":  return <WornBluePuffer skin={skin} />;
    case "denim_shirt":  return <WornDenimShirt skin={skin} />;
    case "heart_tee":    return <WornHeartTee skin={skin} />;
    case "leather":      return <WornLeather skin={skin} />;
    case "pink_dress":   return <WornPinkDress skin={skin} />;
    case "yellow_dress": return <WornYellowDress skin={skin} />;
    case "overalls":     return <WornOveralls skin={skin} />;
    case "denim_shorts": return <WornDenimShorts skin={skin} />;
    default:             return <WornRedPuffer skin={skin} />;
  }
}

// Reusable head-only sprite for picker tiles. Pure SVG, scales with parent.
export function CharacterHead({ characterId }: { characterId: string }) {
  const c = getCharacter(characterId);
  const { skin, hair, hairStyle } = c;
  return (
    <svg
      viewBox="-2 -3 10 10"
      shapeRendering="crispEdges"
      className="w-full h-full"
      style={{ imageRendering: "pixelated" }}
    >
      {/* long hair sides */}
      {hairStyle === "long" && (
        <>
          <rect x="-1" y="2" width="1" height="5" fill={hair} />
          <rect x="6" y="2" width="1" height="5" fill={hair} />
        </>
      )}
      {/* hair top */}
      <rect x="0" y="0" width="6" height="2" fill={hair} />
      {hairStyle === "spiky" && (
        <>
          <rect x="0" y="-1" width="1" height="1" fill={hair} />
          <rect x="2" y="-1" width="1" height="1" fill={hair} />
          <rect x="4" y="-1" width="1" height="1" fill={hair} />
        </>
      )}
      {hairStyle === "bun" && <rect x="2" y="-2" width="2" height="2" fill={hair} />}
      {hairStyle === "ponytail" && <rect x="6" y="2" width="1" height="3" fill={hair} />}
      {hairStyle === "curly" && (
        <>
          <rect x="-1" y="0" width="1" height="2" fill={hair} />
          <rect x="6" y="0" width="1" height="2" fill={hair} />
        </>
      )}
      {/* head */}
      <rect x="0" y="2" width="6" height="4" fill={skin} />
      {/* side hair */}
      <rect x="0" y="2" width="1" height="1" fill={hair} />
      <rect x="5" y="2" width="1" height="1" fill={hair} />
      {/* eyes */}
      <rect x="1" y="3" width="1" height="1" fill="#1a1a1a" />
      <rect x="4" y="3" width="1" height="1" fill="#1a1a1a" />
      {/* mouth */}
      <rect x="2" y="5" width="2" height="1" fill="#ef5350" />
    </svg>
  );
}

interface PixelRoomProps {
  themeId: string;
  petId: string;
  gender: "male" | "female";
  hairIdx: number;
  shirtIdx: number;
  pantsIdx: number;
  hatIdx: number;
  playerName: string;
  isMe?: boolean;
  /** Optional short word shown in a speech bubble above the character. */
  speechText?: string | null;
  /** "match" → pink/happy, "miss" → purple/sad. Defaults to neutral dark. */
  speechTone?: "match" | "miss" | null;
  /** When true the in-room name tag is hidden — caller renders the name externally. */
  hideNameTag?: boolean;
  /** 0–100 love-journey score. Drives milestone-unlocked room assets. */
  heartScore?: number;
  /** Starter decor pieces the player has chosen to hide: any of
   *  "window", "painting", "bookshelf", "bed", "desk", "rug". */
  hiddenDecor?: string[];
  /** Edit mode — if provided, each starter decor group becomes tappable
   *  and calling the callback with its id toggles visibility. */
  onStarterClick?: (id: string) => void;
}

// 80x70 viewBox — each unit is one "pixel"; image-rendering: pixelated keeps it crisp.
export default function PixelRoom({
  themeId, petId, gender, hairIdx, shirtIdx, pantsIdx, hatIdx, playerName, isMe, speechText, speechTone, hideNameTag, heartScore = 0, hiddenDecor = [], onStarterClick,
}: PixelRoomProps) {
  const theme = getRoomTheme(themeId);
  const dark = "#3d2818";
  const hidden = new Set(hiddenDecor);
  const show = (id: string) => !hidden.has(id);
  const starterProps = (id: string) =>
    onStarterClick
      ? {
          onClick: () => onStarterClick(id),
          style: { cursor: "pointer" as const },
        }
      : {};

  // Milestone unlocks — each tier reveals a new decoration in the room.
  // heart_score is 0..100, which maps to 0..1000 "Love Journey points".
  // Milestone-based auto-decor was removed — every gift now flows
  // through the player's inventory or the treasure chest, so they
  // decide where it lives in the room.

  // Speech bubble width scales with text length so short and long words both
  // look balanced. Bubble sits above the character at translate(32, 32).
  const bubbleWidth = speechText ? Math.max(12, speechText.length * 3 + 6) : 0;
  const bubbleX = 40 - bubbleWidth / 2;
  const bubbleY = 22;
  const bubbleStroke =
    speechTone === "match" ? "#e84578" : speechTone === "miss" ? "#9b59b6" : dark;
  const bubbleTextColor =
    speechTone === "match" ? "#e84578" : speechTone === "miss" ? "#9b59b6" : dark;

  return (
    <div
      className={`relative pixel-border-sm rounded-lg overflow-hidden ${
        isMe ? "ring-2 ring-pink-dark ring-offset-2 ring-offset-white/40" : ""
      }`}
    >
      <svg
        viewBox="0 0 80 70"
        shapeRendering="crispEdges"
        className="block w-full h-auto"
        style={{ imageRendering: "pixelated" }}
      >
        {/* WALL */}
        <rect x="0" y="0" width="80" height="28" fill={theme.wall} />
        {Array.from({ length: 20 }).map((_, i) => (
          <rect key={`ws-${i}`} x={i * 4 + 1} y="0" width="1" height="28" fill={theme.wallStripe} />
        ))}

        {/* WALL/FLOOR BORDER */}
        <rect x="0" y="28" width="80" height="2" fill={dark} />

        {/* FLOOR */}
        <rect x="0" y="30" width="80" height="40" fill={theme.floor} />
        {[38, 46, 54, 62].map((y) => (
          <rect key={`fp-${y}`} x="0" y={y} width="80" height="1" fill={theme.floorPlank} />
        ))}

        {/* WINDOW */}
        {show("window") && <g {...starterProps("window")}>
          {/* sky */}
          <rect x="14" y="4" width="20" height="14" fill="#6dc1ed" />
          {/* grass strip */}
          <rect x="14" y="18" width="20" height="6" fill="#7ac74f" />
          {/* clouds */}
          <rect x="16" y="6" width="3" height="1" fill="#fff" />
          <rect x="15" y="7" width="5" height="1" fill="#fff" />
          <rect x="27" y="9" width="4" height="1" fill="#fff" />
          <rect x="26" y="10" width="6" height="1" fill="#fff" />
          {/* sun */}
          <rect x="29" y="5" width="3" height="3" fill="#ffe66d" />
          <rect x="28" y="6" width="1" height="1" fill="#ffe66d" />
          <rect x="32" y="6" width="1" height="1" fill="#ffe66d" />
          {/* tree */}
          <rect x="17" y="14" width="2" height="4" fill="#5d2f0a" />
          <rect x="15" y="11" width="6" height="4" fill="#3d8b3d" />
          {/* frame */}
          <rect x="13" y="3" width="22" height="2" fill={dark} />
          <rect x="13" y="23" width="22" height="2" fill={dark} />
          <rect x="13" y="3" width="2" height="22" fill={dark} />
          <rect x="33" y="3" width="2" height="22" fill={dark} />
          <rect x="23" y="3" width="2" height="22" fill={dark} />
          <rect x="13" y="13" width="22" height="2" fill={dark} />
        </g>}

        {/* HEART PICTURE FRAME */}
        {show("painting") && <g {...starterProps("painting")}>
          <rect x="42" y="6" width="14" height="12" fill="#8b4513" />
          <rect x="43" y="7" width="12" height="10" fill="#fff5e1" />
          <rect x="46" y="9" width="2" height="1" fill="#ff6b9d" />
          <rect x="50" y="9" width="2" height="1" fill="#ff6b9d" />
          <rect x="45" y="10" width="4" height="1" fill="#ff6b9d" />
          <rect x="49" y="10" width="4" height="1" fill="#ff6b9d" />
          <rect x="45" y="11" width="8" height="1" fill="#ff6b9d" />
          <rect x="46" y="12" width="6" height="1" fill="#ff6b9d" />
          <rect x="47" y="13" width="4" height="1" fill="#ff6b9d" />
          <rect x="48" y="14" width="2" height="1" fill="#ff6b9d" />
        </g>}

        {/* BOOKSHELF */}
        {show("bookshelf") && <g {...starterProps("bookshelf")}>
          <rect x="62" y="4" width="14" height="22" fill="#5d2f0a" />
          <rect x="62" y="9" width="14" height="1" fill="#3d1a05" />
          <rect x="62" y="15" width="14" height="1" fill="#3d1a05" />
          <rect x="62" y="21" width="14" height="1" fill="#3d1a05" />
          {/* row 1 books */}
          <rect x="63" y="5" width="2" height="4" fill="#ef5350" />
          <rect x="65" y="5" width="2" height="4" fill="#42a5f5" />
          <rect x="67" y="5" width="2" height="4" fill="#ffe66d" />
          <rect x="69" y="6" width="2" height="3" fill="#66bb6a" />
          <rect x="71" y="5" width="2" height="4" fill="#c084fc" />
          <rect x="73" y="5" width="2" height="4" fill="#ff6b9d" />
          {/* row 2 */}
          <rect x="63" y="11" width="2" height="4" fill="#42a5f5" />
          <rect x="65" y="11" width="2" height="4" fill="#ff6b9d" />
          <rect x="67" y="12" width="2" height="3" fill="#ffe66d" />
          <rect x="69" y="11" width="2" height="4" fill="#ef5350" />
          <rect x="71" y="11" width="2" height="4" fill="#66bb6a" />
          <rect x="73" y="11" width="2" height="4" fill="#c084fc" />
          {/* row 3 */}
          <rect x="63" y="17" width="2" height="4" fill="#66bb6a" />
          <rect x="65" y="18" width="2" height="3" fill="#c084fc" />
          <rect x="67" y="17" width="2" height="4" fill="#ef5350" />
          <rect x="69" y="17" width="2" height="4" fill="#42a5f5" />
          <rect x="71" y="17" width="2" height="4" fill="#ffe66d" />
          <rect x="73" y="17" width="2" height="4" fill="#ff6b9d" />
          {/* shelf base */}
          <rect x="62" y="25" width="14" height="1" fill={dark} />
        </g>}

        {/* BED */}
        {show("bed") && <g {...starterProps("bed")}>
          {/* frame */}
          <rect x="4" y="32" width="26" height="26" fill={theme.bedFrame} />
          {/* mattress */}
          <rect x="5" y="33" width="24" height="24" fill={theme.bedSheet} />
          {/* pillow */}
          <rect x="7" y="35" width="12" height="6" fill={theme.bedFrame} />
          <rect x="8" y="36" width="10" height="4" fill={theme.bedPillow} />
          {/* quilt */}
          <rect x="5" y="44" width="24" height="13" fill={theme.bedQuilt} />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <rect
                key={`q-${r}-${c}`}
                x={6 + c * 6}
                y={45 + r * 4}
                width="4"
                height="2"
                fill={theme.bedSheet}
                opacity="0.55"
              />
            ))
          )}
          {/* edge highlight */}
          <rect x="4" y="32" width="26" height="1" fill="#fff" opacity="0.2" />
        </g>}

        {/* DESK */}
        {show("desk") && <g {...starterProps("desk")}>
          {/* monitor */}
          <rect x="56" y="28" width="14" height="10" fill="#1a1a1a" />
          <rect x="57" y="29" width="12" height="8" fill="#5fa8d3" />
          <rect x="58" y="30" width="3" height="2" fill="#fff" opacity="0.6" />
          <rect x="62" y="38" width="2" height="2" fill="#1a1a1a" />
          <rect x="59" y="40" width="8" height="1" fill="#1a1a1a" />
          {/* desk top */}
          <rect x="50" y="41" width="26" height="3" fill="#a0522d" />
          <rect x="50" y="44" width="26" height="6" fill="#8b4513" />
          {/* keyboard */}
          <rect x="55" y="42" width="14" height="2" fill="#ddd" />
          {/* legs */}
          <rect x="51" y="50" width="2" height="6" fill="#5d2f0a" />
          <rect x="73" y="50" width="2" height="6" fill="#5d2f0a" />
          {/* lamp */}
          <rect x="71" y="38" width="3" height="3" fill="#8b4513" />
          <rect x="72" y="34" width="1" height="4" fill="#8b4513" />
          <rect x="69" y="31" width="6" height="4" fill="#ffe66d" />
          <rect x="70" y="32" width="4" height="2" fill="#fff5a3" />
        </g>}

        {/* RUG */}
        {show("rug") && <g {...starterProps("rug")}>
          <rect x="30" y="55" width="24" height="14" fill={theme.rug} />
          <rect x="32" y="56" width="20" height="12" fill={theme.rugAccent} />
          <rect x="33" y="57" width="18" height="10" fill={theme.rug} opacity="0.4" />
          {/* diamond pattern */}
          <rect x="41" y="59" width="2" height="1" fill={theme.rugAccent} />
          <rect x="40" y="60" width="4" height="1" fill={theme.rugAccent} />
          <rect x="39" y="61" width="6" height="2" fill={theme.rugAccent} />
          <rect x="40" y="63" width="4" height="1" fill={theme.rugAccent} />
          <rect x="41" y="64" width="2" height="1" fill={theme.rugAccent} />
        </g>}

        {/* CHARACTER — sprite-sheet avatar (16w × 32h native) sized 16×32 in room units */}
        <SpriteAvatarSvg
          gender={gender}
          hairIdx={hairIdx}
          shirtIdx={shirtIdx}
          pantsIdx={pantsIdx}
          hatIdx={hatIdx}
          x={32}
          y={32}
        />

        {/* PET — smaller than the character (~8 units), beside them on the rug */}
        <svg x="46" y="60" width="8" height="8" viewBox="0 0 14 14" shapeRendering="crispEdges">
          <PetGroup petId={petId} />
        </svg>

        {/* SPEECH BUBBLE — appears above the character's head when speechText is set */}
        {speechText && (
          <g className="speech-pop">
            <rect
              x={bubbleX}
              y={bubbleY}
              width={bubbleWidth}
              height="8"
              fill="#fff"
              stroke={bubbleStroke}
              strokeWidth="0.6"
              rx="1.5"
            />
            <path
              d={`M ${39} ${bubbleY + 8} L ${40} ${bubbleY + 11} L ${41} ${bubbleY + 8} Z`}
              fill="#fff"
              stroke={bubbleStroke}
              strokeWidth="0.6"
            />
            <text
              x="40"
              y={bubbleY + 6}
              textAnchor="middle"
              fontSize="5"
              fill={bubbleTextColor}
              fontFamily="'PixelFont', monospace"
              fontWeight="bold"
            >
              {speechText}
            </text>
          </g>
        )}

        {/* DOOR (bottom edge, peeking) */}
        <g>
          <rect x="2" y="62" width="10" height="8" fill="#5d2f0a" />
          <rect x="3" y="63" width="8" height="7" fill="#8b4513" />
          <rect x="9" y="66" width="1" height="1" fill="#ffd700" />
        </g>

        {/* Milestone unlocks (couple photo, console, trophy + sparkles)
            removed from the auto-room — gifts now flow through the
            inventory + treasure-chest system instead, so players choose
            where to place them. */}
      </svg>

      {/* Name tag — hidden when caller renders the name externally */}
      {!hideNameTag && (
        <div className="absolute top-1 left-1 pixel-border-sm bg-white/90 px-1.5 py-0.5 rounded text-[7px] tracking-wide z-10">
          {playerName || "..."}
        </div>
      )}
    </div>
  );
}
