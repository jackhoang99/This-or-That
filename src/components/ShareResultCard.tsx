"use client";

// Shareable 1080×1080 result card rendered on an offscreen canvas,
// then offered up via the Web Share API (with a download fallback).
// Zero external deps — uses Canvas 2D so we don't pay for html-to-image
// and don't have to worry about cross-browser DOM-to-pixel quirks.
//
// One component, three shapes:
//   classic  — "N / 8 matches" + names + heart row
//   versus   — "Couple A 6 — 3 Couple B" + crown on winner
//   group    — winner + ranked leaderboard
//
// The image keeps the Soulbond pink/cream palette and a pixel border
// so the share matches the app's visual identity. Text is system-sans
// rather than Press Start 2P (the pixel font renders poorly at small
// paragraph sizes on some devices).

import { useState } from "react";

type ShareProps =
  | {
      mode: "classic";
      player1: string;
      player2: string;
      matches: number;
      total: number;
    }
  | {
      mode: "versus";
      coupleA: string; // "Alice & Bob"
      coupleB: string;
      scoreA: number;
      scoreB: number;
    }
  | {
      mode: "group";
      winner: string;
      ranked: Array<{ name: string; score: number }>;
    };

// Palette — mirrors globals.css CSS variables.
const PALETTE = {
  cream: "#fef1f5",
  bg: "#fdeaf0",
  pinkDark: "#e84578",
  purple: "#9b59b6",
  coral: "#ff6b6b",
  border: "#4a3548",
  text: "#1f1126",
  muted: "#8a6578",
};

const SIZE = 1080;

function drawPixelBorder(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, width = 14) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, width); // top
  ctx.fillRect(x, y + h - width, w, width); // bottom
  ctx.fillRect(x, y, width, h); // left
  ctx.fillRect(x + w - width, y, width, h); // right
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Pixel heart glyph drawn directly on the canvas (8×7 pixel grid scaled
// up). Avoids needing an image asset.
const HEART_SHAPE = [
  "0110110",
  "1111111",
  "1111111",
  "1111111",
  "0111110",
  "0011100",
  "0001000",
];
function drawPixelHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number, color: string) {
  ctx.fillStyle = color;
  const w = HEART_SHAPE[0].length * scale;
  const h = HEART_SHAPE.length * scale;
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  for (let ry = 0; ry < HEART_SHAPE.length; ry++) {
    for (let rx = 0; rx < HEART_SHAPE[ry].length; rx++) {
      if (HEART_SHAPE[ry][rx] === "1") {
        ctx.fillRect(x0 + rx * scale, y0 + ry * scale, scale, scale);
      }
    }
  }
}

function drawPixelHeartOutline(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, scale * 0.5);
  const w = HEART_SHAPE[0].length * scale;
  const h = HEART_SHAPE.length * scale;
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  ctx.strokeRect(x0 + scale, y0 + 3 * scale, w - 2 * scale, scale); // approx outline
}

function drawCard(props: ShareProps): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;

  // ---- Background ----
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Soft inner card
  const margin = 56;
  ctx.fillStyle = PALETTE.cream;
  drawRoundedRect(ctx, margin, margin, SIZE - margin * 2, SIZE - margin * 2, 24);
  ctx.fill();

  // Pixel border frame
  drawPixelBorder(ctx, margin, margin, SIZE - margin * 2, SIZE - margin * 2, PALETTE.border, 12);

  // ---- Header ----
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Wordmark row
  drawPixelHeart(ctx, SIZE / 2 - 230, margin + 120, 7, PALETTE.pinkDark);
  drawPixelHeart(ctx, SIZE / 2 + 230, margin + 120, 7, PALETTE.pinkDark);
  ctx.fillStyle = PALETTE.pinkDark;
  ctx.font = "900 86px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("SOULBOND", SIZE / 2, margin + 120);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = "500 28px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("how well do you know each other?", SIZE / 2, margin + 190);

  // Divider
  ctx.fillStyle = PALETTE.pinkDark;
  ctx.fillRect(SIZE / 2 - 150, margin + 230, 300, 4);

  // ---- Body ----
  if (props.mode === "classic") drawClassic(ctx, props);
  else if (props.mode === "versus") drawVersus(ctx, props);
  else drawGroup(ctx, props);

  // ---- Footer ----
  ctx.fillStyle = PALETTE.pinkDark;
  ctx.fillRect(SIZE / 2 - 200, SIZE - margin - 160, 400, 4);

  ctx.fillStyle = PALETTE.text;
  ctx.font = "700 30px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("⚔ challenge us", SIZE / 2, SIZE - margin - 110);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = "600 26px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("soulbond.netlify.app", SIZE / 2, SIZE - margin - 70);

  return canvas;
}

function drawClassic(ctx: CanvasRenderingContext2D, p: { mode: "classic"; player1: string; player2: string; matches: number; total: number }) {
  // Couple label
  ctx.fillStyle = PALETTE.text;
  ctx.font = "700 40px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText(`${p.player1} & ${p.player2}`, SIZE / 2, 380);

  // Big score
  ctx.fillStyle = PALETTE.pinkDark;
  ctx.font = "900 220px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText(`${p.matches}`, SIZE / 2 - 70, 560);
  drawPixelHeart(ctx, SIZE / 2 + 110, 555, 18, PALETTE.pinkDark);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = "500 36px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText(`matches out of ${p.total}`, SIZE / 2, 660);

  // Heart row — filled up to matches count
  const heartRowY = 760;
  const heartSpacing = 90;
  const totalWidth = p.total * heartSpacing;
  const startX = SIZE / 2 - totalWidth / 2 + heartSpacing / 2;
  for (let i = 0; i < p.total; i++) {
    const cx = startX + i * heartSpacing;
    if (i < p.matches) {
      drawPixelHeart(ctx, cx, heartRowY, 6, PALETTE.pinkDark);
    } else {
      ctx.strokeStyle = PALETTE.pinkDark;
      ctx.globalAlpha = 0.3;
      drawPixelHeart(ctx, cx, heartRowY, 6, PALETTE.pinkDark);
      ctx.globalAlpha = 1;
    }
  }
}

function drawVersus(ctx: CanvasRenderingContext2D, p: { mode: "versus"; coupleA: string; coupleB: string; scoreA: number; scoreB: number }) {
  const winner = p.scoreA > p.scoreB ? "A" : p.scoreB > p.scoreA ? "B" : "tie";

  // Big VS score
  ctx.font = "900 180px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillStyle = PALETTE.pinkDark;
  ctx.fillText(`${p.scoreA}`, SIZE / 2 - 220, 520);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = "700 100px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("—", SIZE / 2, 510);
  ctx.fillStyle = PALETTE.purple;
  ctx.font = "900 180px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText(`${p.scoreB}`, SIZE / 2 + 220, 520);

  // Couple names + crown
  ctx.textBaseline = "middle";
  ctx.font = "700 32px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillStyle = winner === "A" ? PALETTE.pinkDark : PALETTE.muted;
  ctx.fillText(`${winner === "A" ? "👑 " : ""}${truncate(p.coupleA, 22)}`, SIZE / 2 - 220, 620);
  ctx.fillStyle = winner === "B" ? PALETTE.purple : PALETTE.muted;
  ctx.fillText(`${winner === "B" ? "👑 " : ""}${truncate(p.coupleB, 22)}`, SIZE / 2 + 220, 620);

  // Verdict
  ctx.fillStyle = PALETTE.text;
  ctx.font = "900 56px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  const verdict = winner === "tie" ? "IT'S A TIE!" : winner === "A" ? "COUPLE A WINS" : "COUPLE B WINS";
  ctx.fillText(verdict, SIZE / 2, 770);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = "500 30px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("Couple vs Couple · 8 rounds", SIZE / 2, 820);
}

function drawGroup(ctx: CanvasRenderingContext2D, p: { mode: "group"; winner: string; ranked: Array<{ name: string; score: number }> }) {
  // Crown + winner
  ctx.fillStyle = PALETTE.pinkDark;
  ctx.font = "900 90px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText(`👑 ${truncate(p.winner, 18)}`, SIZE / 2, 400);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = "500 32px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("took the crown in Friend Group", SIZE / 2, 470);

  // Leaderboard
  const list = p.ranked.slice(0, 6);
  const startY = 540;
  const rowH = 58;
  const listWidth = 680;
  const listX = SIZE / 2 - listWidth / 2;
  ctx.textAlign = "left";
  for (let i = 0; i < list.length; i++) {
    const r = list[i];
    const y = startY + i * rowH;
    // Row background
    ctx.fillStyle = i === 0 ? "#fde8ef" : "#fff8fb";
    drawRoundedRect(ctx, listX, y - rowH / 2 + 4, listWidth, rowH - 8, 8);
    ctx.fill();
    // Rank + name
    ctx.fillStyle = i === 0 ? PALETTE.pinkDark : PALETTE.text;
    ctx.font = "700 30px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
    const prefix = i === 0 ? "👑" : `#${i + 1}`;
    ctx.fillText(`${prefix}  ${truncate(r.name, 18)}`, listX + 24, y);
    // Score (right-aligned)
    ctx.textAlign = "right";
    ctx.fillStyle = PALETTE.pinkDark;
    ctx.font = "700 32px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
    ctx.fillText(`${r.score}`, listX + listWidth - 24, y);
    ctx.textAlign = "left";
  }
  ctx.textAlign = "center";
}

function truncate(s: string, n: number): string {
  if (s.length <= n) return s;
  return s.slice(0, n - 1) + "…";
}

export default function ShareResultCard(props: ShareProps) {
  const [working, setWorking] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const share = async () => {
    setWorking(true);
    setStatus(null);
    try {
      const canvas = drawCard(props);
      const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/png", 0.95));
      if (!blob) throw new Error("Couldn't render image.");
      const file = new File([blob], "soulbond-result.png", { type: "image/png" });

      // Web Share with files — iOS + modern Android support this with
      // a system share sheet (iMessage, Instagram, etc). Feature-check
      // canShare() because some desktop browsers ship share() but not
      // file uploads through it.
      interface WindowShareShim {
        canShare?: (d: { files: File[] }) => boolean;
        share?: (d: { files?: File[]; title?: string; text?: string }) => Promise<void>;
      }
      const nav = navigator as unknown as WindowShareShim;
      if (nav.share && nav.canShare && nav.canShare({ files: [file] })) {
        try {
          await nav.share({
            files: [file],
            title: "Soulbond result",
            text: "We played Soulbond! Challenge us at soulbond.netlify.app",
          });
          setStatus("Shared!");
          return;
        } catch (err) {
          // User cancelled share sheet — fall through to download as a
          // silent fallback. Don't treat as an error.
          if (err instanceof Error && err.name === "AbortError") {
            setWorking(false);
            return;
          }
        }
      }

      // Download fallback — desktop + anywhere canShare returns false.
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "soulbond-result.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatus("Downloaded!");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Share failed");
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="space-y-1">
      <button
        onClick={share}
        disabled={working}
        className="pixel-btn w-full py-2 text-[10px] bg-purple text-white rounded disabled:opacity-50"
      >
        {working ? "…rendering" : "📸 Share result"}
      </button>
      {status && (
        <p className="text-[8px] text-center opacity-60">{status}</p>
      )}
    </div>
  );
}
