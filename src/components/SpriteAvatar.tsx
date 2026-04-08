"use client";

import { useEffect, useState } from "react";
import {
  SHEETS,
  BODY_W, BODY_H,
  HAIR_W, HAIR_H, HAIR_OFFSET_Y_MALE, HAIR_OFFSET_Y_FEMALE,
  SHIRT_W, SHIRT_H, SHIRT_OFFSET_X, SHIRT_OFFSET_Y_MALE, SHIRT_OFFSET_Y_FEMALE,
  PANTS_W, PANTS_H,
  HAT_W, HAT_H, HAT_OFFSET_X, HAT_OFFSET_Y,
  ARM_FRAME_X,
  hairFrame, shirtFrame, pantsFrame, hatFrame,
  getStardewCharacter, getStardewOutfit,
  StardewCharacter, StardewOutfit,
} from "./SpriteData";

interface AvatarProps {
  characterId: string;
  outfitId: string;
  scale?: number;
}

interface RawProps {
  character: StardewCharacter;
  outfit: StardewOutfit;
  scale: number;
}

// HTML version: layered <div>s with background-image. Used by picker tiles.
export default function SpriteAvatar({ characterId, outfitId, scale = 2 }: AvatarProps) {
  const character = getStardewCharacter(characterId);
  const outfit = getStardewOutfit(outfitId);
  return <SpriteAvatarRaw character={character} outfit={outfit} scale={scale} />;
}

function SpriteAvatarRaw({ character, outfit, scale }: RawProps) {
  const isFemale = character.gender === "female";
  const bodySheet = isFemale ? SHEETS.body_female : SHEETS.body_male;
  const shirtY = isFemale ? SHIRT_OFFSET_Y_FEMALE : SHIRT_OFFSET_Y_MALE;
  const hairY = isFemale ? HAIR_OFFSET_Y_FEMALE : HAIR_OFFSET_Y_MALE;

  const hf = hairFrame(character.hairIdx);
  const sf = shirtFrame(outfit.shirtIdx);
  const pf = pantsFrame(outfit.pantsIdx, isFemale);
  const hatf = outfit.hatIdx !== undefined ? hatFrame(outfit.hatIdx) : null;

  const layer = (
    sheet: { url: string; w: number; h: number },
    frameX: number,
    frameY: number,
    layerX: number,
    layerY: number,
    layerW: number,
    layerH: number,
  ): React.CSSProperties => ({
    position: "absolute",
    left: layerX * scale,
    top: layerY * scale,
    width: layerW * scale,
    height: layerH * scale,
    backgroundImage: `url(${sheet.url})`,
    backgroundPosition: `${-frameX * scale}px ${-frameY * scale}px`,
    backgroundSize: `${sheet.w * scale}px ${sheet.h * scale}px`,
    backgroundRepeat: "no-repeat",
    imageRendering: "pixelated",
  });

  return (
    <div
      className="relative"
      style={{ width: BODY_W * scale, height: BODY_H * scale, overflow: "visible" }}
    >
      <div style={layer(bodySheet, 0, 0, 0, 0, BODY_W, BODY_H)} />
      <div style={layer(SHEETS.pants, pf.x, pf.y, 0, 0, PANTS_W, PANTS_H)} />
      <div style={layer(SHEETS.shirts, sf.x, sf.y, SHIRT_OFFSET_X, shirtY, SHIRT_W, SHIRT_H)} />
      {/* arm overlay (gives visible hands at the sides of the body) */}
      <div style={layer(bodySheet, ARM_FRAME_X, 0, 0, 0, BODY_W, BODY_H)} />
      <div style={layer(SHEETS.hairstyle, hf.x, hf.y, 0, hairY, HAIR_W, HAIR_H)} />
      {hatf && (
        <div style={layer(SHEETS.hats, hatf.x, hatf.y, HAT_OFFSET_X, HAT_OFFSET_Y, HAT_W, HAT_H)} />
      )}
    </div>
  );
}

// SVG version: nested <svg>+<image> elements. Used inside the room's
// PixelRoom SVG. Returns a `<g>` so it can be transformed by the caller.
// Adds a subtle breathing animation + occasional blink for liveliness.
export function SpriteAvatarSvg({
  characterId,
  outfitId,
  x,
  y,
}: { characterId: string; outfitId: string; x: number; y: number }) {
  const character = getStardewCharacter(characterId);
  const outfit = getStardewOutfit(outfitId);
  const isFemale = character.gender === "female";
  const bodySheet = isFemale ? SHEETS.body_female : SHEETS.body_male;
  const shirtY = isFemale ? SHIRT_OFFSET_Y_FEMALE : SHIRT_OFFSET_Y_MALE;
  const hairY = isFemale ? HAIR_OFFSET_Y_FEMALE : HAIR_OFFSET_Y_MALE;

  const hf = hairFrame(character.hairIdx);
  const sf = shirtFrame(outfit.shirtIdx);
  const pf = pantsFrame(outfit.pantsIdx, isFemale);
  const hatf = outfit.hatIdx !== undefined ? hatFrame(outfit.hatIdx) : null;

  // Blink: every 3-5s flash a 150ms eye-closed overlay.
  const [blinking, setBlinking] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      setBlinking(true);
      setTimeout(() => {
        if (!cancelled) setBlinking(false);
      }, 150);
      const next = 2500 + Math.random() * 2500;
      setTimeout(tick, next);
    };
    const startTimer = setTimeout(tick, 1500 + Math.random() * 2000);
    return () => {
      cancelled = true;
      clearTimeout(startTimer);
    };
  }, []);

  // Nested <svg> with viewBox = frame rect crops to just the desired tile.
  const tile = (
    sheet: { url: string; w: number; h: number },
    frameX: number,
    frameY: number,
    layerX: number,
    layerY: number,
    layerW: number,
    layerH: number,
    key: string,
  ) => (
    <svg
      key={key}
      x={layerX}
      y={layerY}
      width={layerW}
      height={layerH}
      viewBox={`${frameX} ${frameY} ${layerW} ${layerH}`}
      overflow="visible"
    >
      <image
        href={sheet.url}
        x="0"
        y="0"
        width={sheet.w}
        height={sheet.h}
        style={{ imageRendering: "pixelated" }}
      />
    </svg>
  );

  // Approximate eye positions on the front-idle 16×32 body — used to draw a
  // tiny "blink" overlay that briefly hides the eyes.
  const skin = "#f0c8a0";

  return (
    <g transform={`translate(${x},${y})`}>
      <g className="sprite-breathe">
        {tile(bodySheet, 0, 0, 0, 0, BODY_W, BODY_H, "body")}
        {tile(SHEETS.pants, pf.x, pf.y, 0, 0, PANTS_W, PANTS_H, "pants")}
        {tile(SHEETS.shirts, sf.x, sf.y, SHIRT_OFFSET_X, shirtY, SHIRT_W, SHIRT_H, "shirt")}
        {tile(bodySheet, ARM_FRAME_X, 0, 0, 0, BODY_W, BODY_H, "arm")}
        {tile(SHEETS.hairstyle, hf.x, hf.y, 0, hairY, HAIR_W, HAIR_H, "hair")}
        {hatf && tile(SHEETS.hats, hatf.x, hatf.y, HAT_OFFSET_X, HAT_OFFSET_Y, HAT_W, HAT_H, "hat")}
        {/* Blink: cover the two eye pixels with skin tone for ~150ms */}
        {blinking && (
          <>
            <rect x="5" y="11" width="2" height="1" fill={skin} />
            <rect x="9" y="11" width="2" height="1" fill={skin} />
          </>
        )}
      </g>
    </g>
  );
}
