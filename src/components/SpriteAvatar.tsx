"use client";

import { useEffect, useState } from "react";
import {
  SHEETS,
  BODY_W, BODY_H,
  HAIR_W, HAIR_H, HAIR_OFFSET_Y_MALE, HAIR_OFFSET_Y_FEMALE,
  SHIRT_W, SHIRT_H, SHIRT_OFFSET_X, SHIRT_OFFSET_Y_MALE, SHIRT_OFFSET_Y_FEMALE,
  PANTS_W, PANTS_H,
  HAT_W, HAT_H, HAT_OFFSET_X, HAT_OFFSET_Y, HAT_NONE,
  ARM_FRAME_X,
  hairFrame, shirtFrame, pantsFrame, hatFrame,
} from "./SpriteData";

export interface AvatarProps {
  gender: "male" | "female";
  hairIdx: number;
  shirtIdx: number;
  pantsIdx: number;
  hatIdx: number;
  scale?: number;
}

// =====================================================================
// SpriteAvatar (HTML) — composes the full character with layered <div>s.
// Used by picker tiles that show "preview of me with this outfit on".
// =====================================================================

export default function SpriteAvatar({
  gender, hairIdx, shirtIdx, pantsIdx, hatIdx, scale = 2,
}: AvatarProps) {
  const isFemale = gender === "female";
  const bodySheet = isFemale ? SHEETS.body_female : SHEETS.body_male;
  const shirtY = isFemale ? SHIRT_OFFSET_Y_FEMALE : SHIRT_OFFSET_Y_MALE;
  const hairY = isFemale ? HAIR_OFFSET_Y_FEMALE : HAIR_OFFSET_Y_MALE;

  const hf = hairFrame(hairIdx);
  const sf = shirtFrame(shirtIdx);
  const pf = pantsFrame(pantsIdx, isFemale);
  const hatf = hatIdx !== HAT_NONE ? hatFrame(hatIdx) : null;

  return (
    <div
      className="relative"
      style={{ width: BODY_W * scale, height: BODY_H * scale, overflow: "visible" }}
    >
      <div style={layerStyle(bodySheet, 0, 0, 0, 0, BODY_W, BODY_H, scale)} />
      <div style={layerStyle(SHEETS.pants, pf.x, pf.y, 0, 0, PANTS_W, PANTS_H, scale)} />
      <div style={layerStyle(SHEETS.shirts, sf.x, sf.y, SHIRT_OFFSET_X, shirtY, SHIRT_W, SHIRT_H, scale)} />
      <div style={layerStyle(bodySheet, ARM_FRAME_X, 0, 0, 0, BODY_W, BODY_H, scale)} />
      <div style={layerStyle(SHEETS.hairstyle, hf.x, hf.y, 0, hairY, HAIR_W, HAIR_H, scale)} />
      {hatf && (
        <div style={layerStyle(SHEETS.hats, hatf.x, hatf.y, HAT_OFFSET_X, HAT_OFFSET_Y, HAT_W, HAT_H, scale)} />
      )}
    </div>
  );
}

function layerStyle(
  sheet: { url: string; w: number; h: number },
  frameX: number,
  frameY: number,
  layerX: number,
  layerY: number,
  layerW: number,
  layerH: number,
  scale: number,
): React.CSSProperties {
  return {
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
  };
}

// =====================================================================
// SpriteAvatarSvg — same composition rendered with nested <svg>+<image>
// for embedding inside the room scene. Wraps in a breathing-animated <g>
// and overlays an occasional blink for liveliness.
// =====================================================================

export function SpriteAvatarSvg({
  gender, hairIdx, shirtIdx, pantsIdx, hatIdx, x, y,
}: AvatarProps & { x: number; y: number }) {
  const isFemale = gender === "female";
  const bodySheet = isFemale ? SHEETS.body_female : SHEETS.body_male;
  const shirtY = isFemale ? SHIRT_OFFSET_Y_FEMALE : SHIRT_OFFSET_Y_MALE;
  const hairY = isFemale ? HAIR_OFFSET_Y_FEMALE : HAIR_OFFSET_Y_MALE;

  const hf = hairFrame(hairIdx);
  const sf = shirtFrame(shirtIdx);
  const pf = pantsFrame(pantsIdx, isFemale);
  const hatf = hatIdx !== HAT_NONE ? hatFrame(hatIdx) : null;

  // Blink: every 2.5–5s flash a 150ms eye-closed overlay.
  const [blinking, setBlinking] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      setBlinking(true);
      setTimeout(() => { if (!cancelled) setBlinking(false); }, 150);
      setTimeout(tick, 2500 + Math.random() * 2500);
    };
    const startTimer = setTimeout(tick, 1500 + Math.random() * 2000);
    return () => { cancelled = true; clearTimeout(startTimer); };
  }, []);

  const skin = "#f0c8a0";

  return (
    <g transform={`translate(${x},${y})`}>
      <g className="sprite-breathe">
        {svgTile(bodySheet, 0, 0, 0, 0, BODY_W, BODY_H, "body")}
        {svgTile(SHEETS.pants, pf.x, pf.y, 0, 0, PANTS_W, PANTS_H, "pants")}
        {svgTile(SHEETS.shirts, sf.x, sf.y, SHIRT_OFFSET_X, shirtY, SHIRT_W, SHIRT_H, "shirt")}
        {svgTile(bodySheet, ARM_FRAME_X, 0, 0, 0, BODY_W, BODY_H, "arm")}
        {svgTile(SHEETS.hairstyle, hf.x, hf.y, 0, hairY, HAIR_W, HAIR_H, "hair")}
        {hatf && svgTile(SHEETS.hats, hatf.x, hatf.y, HAT_OFFSET_X, HAT_OFFSET_Y, HAT_W, HAT_H, "hat")}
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

function svgTile(
  sheet: { url: string; w: number; h: number },
  frameX: number,
  frameY: number,
  layerX: number,
  layerY: number,
  layerW: number,
  layerH: number,
  key: string,
) {
  // NOTE: do NOT set overflow="visible" here. A nested <svg>'s viewBox only
  // clips when overflow is hidden (the default). Setting overflow="visible"
  // exposes the entire underlying sprite sheet — every body frame, every
  // pants frame, etc. — instead of just the desired tile.
  return (
    <svg
      key={key}
      x={layerX}
      y={layerY}
      width={layerW}
      height={layerH}
      viewBox={`${frameX} ${frameY} ${layerW} ${layerH}`}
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
}

// =====================================================================
// Picker tiles — small static previews of a single sprite category.
// =====================================================================

function bgStyle(
  sheet: { url: string; w: number; h: number },
  frameX: number,
  frameY: number,
  w: number,
  h: number,
  scale: number,
): React.CSSProperties {
  return {
    width: w * scale,
    height: h * scale,
    backgroundImage: `url(${sheet.url})`,
    backgroundPosition: `${-frameX * scale}px ${-frameY * scale}px`,
    backgroundSize: `${sheet.w * scale}px ${sheet.h * scale}px`,
    backgroundRepeat: "no-repeat",
    imageRendering: "pixelated",
  };
}

export function HairTile({ hairIdx, scale = 2 }: { hairIdx: number; scale?: number }) {
  const f = hairFrame(hairIdx);
  return <div style={bgStyle(SHEETS.hairstyle, f.x, f.y, HAIR_W, HAIR_H, scale)} />;
}

export function ShirtTile({ shirtIdx, scale = 4 }: { shirtIdx: number; scale?: number }) {
  const f = shirtFrame(shirtIdx);
  return <div style={bgStyle(SHEETS.shirts, f.x, f.y, SHIRT_W, SHIRT_H, scale)} />;
}

// Pants are 16×32 in the sheet but only the legs portion (rows 16–31)
// has the actual pants pixels. Slice just that lower half so the tile is
// square-ish and the pattern is recognizable.
export function PantsTile({ pantsIdx, gender = "male", scale = 2 }: {
  pantsIdx: number;
  gender?: "male" | "female";
  scale?: number;
}) {
  const f = pantsFrame(pantsIdx, gender === "female");
  return (
    <div
      style={bgStyle(SHEETS.pants, f.x, f.y + 16, PANTS_W, PANTS_H - 16, scale)}
    />
  );
}

export function HatTile({ hatIdx, scale = 2 }: { hatIdx: number; scale?: number }) {
  if (hatIdx === HAT_NONE) {
    return (
      <div
        style={{
          width: HAT_W * scale,
          height: HAT_H * scale,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 9,
          color: "#888",
        }}
      >
        none
      </div>
    );
  }
  const f = hatFrame(hatIdx);
  return <div style={bgStyle(SHEETS.hats, f.x, f.y, HAT_W, HAT_H, scale)} />;
}
