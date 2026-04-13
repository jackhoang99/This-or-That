"use client";

import { useEffect, useRef, useState } from "react";

const SHEET_URL = "/GamerPixelPack.png";
const TILE = 16;

interface Props {
  onClose: () => void;
}

// Dev-only tile inspector. Opens the sprite sheet at native size with a
// 16-px grid overlay; click any tile to read off its (col, row) and copy
// a ready-to-paste SHEET_TILES entry to the clipboard.
export default function SpriteSheetPicker({ onClose }: Props) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [scale, setScale] = useState(2);
  const [hover, setHover] = useState<{ col: number; row: number } | null>(null);
  const [picked, setPicked] = useState<{ col: number; row: number } | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = SHEET_URL;
    img.onload = () => setSize({ w: img.naturalWidth, h: img.naturalHeight });
  }, []);

  const tileFromEvent = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    return {
      col: Math.floor(x / (TILE * scale)),
      row: Math.floor(y / (TILE * scale)),
    };
  };

  const snippet = picked
    ? `{ col: ${picked.col}, row: ${picked.row}, cols: 1, rows: 1 },`
    : "click a tile to copy";

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="pixel-border bg-white rounded-lg p-3 max-w-[95vw] max-h-[90vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-2 text-[10px] gap-3">
          <div className="font-bold" style={{ color: "var(--pink-dark)" }}>
            Sprite Sheet Picker
          </div>
          <div className="flex items-center gap-2">
            <label>Zoom</label>
            <input
              type="range"
              min={1}
              max={6}
              step={1}
              value={scale}
              onChange={(e) => setScale(parseInt(e.target.value))}
            />
            <span>{scale}×</span>
          </div>
          <button onClick={onClose} className="opacity-60 hover:opacity-100">close</button>
        </div>

        <div className="text-[9px] mb-2">
          {hover && <span>Hover: col {hover.col}, row {hover.row}</span>}
          {picked && (
            <span className="ml-3">
              Picked: <code className="bg-cream px-1 rounded">{snippet}</code>{" "}
              <button
                onClick={() => navigator.clipboard.writeText(snippet)}
                className="ml-2 px-2 py-0.5 bg-pink text-white rounded"
              >
                copy
              </button>
            </span>
          )}
        </div>

        {size && (
          <div
            className="relative inline-block cursor-crosshair"
            style={{
              width: size.w * scale,
              height: size.h * scale,
              backgroundImage: `url(${SHEET_URL})`,
              backgroundSize: `${size.w * scale}px ${size.h * scale}px`,
              backgroundRepeat: "no-repeat",
              imageRendering: "pixelated",
            }}
            onMouseMove={(e) => setHover(tileFromEvent(e))}
            onMouseLeave={() => setHover(null)}
            onClick={(e) => setPicked(tileFromEvent(e))}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={imgRef} src={SHEET_URL} alt="" style={{ display: "none" }} />
            {/* Grid overlay */}
            <svg
              width={size.w * scale}
              height={size.h * scale}
              className="absolute inset-0 pointer-events-none"
            >
              {Array.from({ length: Math.ceil(size.w / TILE) + 1 }, (_, i) => (
                <line
                  key={`v-${i}`}
                  x1={i * TILE * scale}
                  y1={0}
                  x2={i * TILE * scale}
                  y2={size.h * scale}
                  stroke="rgba(255,0,128,0.35)"
                  strokeWidth={1}
                />
              ))}
              {Array.from({ length: Math.ceil(size.h / TILE) + 1 }, (_, i) => (
                <line
                  key={`h-${i}`}
                  x1={0}
                  y1={i * TILE * scale}
                  x2={size.w * scale}
                  y2={i * TILE * scale}
                  stroke="rgba(255,0,128,0.35)"
                  strokeWidth={1}
                />
              ))}
              {hover && (
                <rect
                  x={hover.col * TILE * scale}
                  y={hover.row * TILE * scale}
                  width={TILE * scale}
                  height={TILE * scale}
                  fill="rgba(255,255,0,0.25)"
                  stroke="yellow"
                  strokeWidth={2}
                />
              )}
              {picked && (
                <rect
                  x={picked.col * TILE * scale}
                  y={picked.row * TILE * scale}
                  width={TILE * scale}
                  height={TILE * scale}
                  fill="none"
                  stroke="lime"
                  strokeWidth={2}
                />
              )}
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
