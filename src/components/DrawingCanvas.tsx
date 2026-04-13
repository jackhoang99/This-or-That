"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

export interface DrawingCanvasHandle {
  toDataURL: () => string;
  clear: () => void;
  undo: () => void;
  isEmpty: () => boolean;
  hasStrokes: () => boolean;
}

interface Props {
  width?: number;
  height?: number;
  disabled?: boolean;
}

interface Point {
  x: number;
  y: number;
}

// Freehand sketching surface. Each completed stroke is kept in memory as
// an array of points so we can support an undo (drop the latest stroke
// and redraw everything from scratch) instead of just a destructive
// "clear all". A thinner brush + slightly larger canvas makes finer
// drawings easier than the original 3px / 280×200 setup.
const DrawingCanvas = forwardRef<DrawingCanvasHandle, Props>(function DrawingCanvas(
  { width = 320, height = 220, disabled = false },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const strokesRef = useRef<Point[][]>([]);
  const currentStrokeRef = useRef<Point[]>([]);
  const [, setTick] = useState(0);

  const setupCtx = (ctx: CanvasRenderingContext2D) => {
    ctx.strokeStyle = "#4a3548";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  };

  const paintBackground = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
  };

  const redrawAll = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    paintBackground(ctx, c.width, c.height);
    setupCtx(ctx);
    for (const stroke of strokesRef.current) {
      if (stroke.length === 0) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length; i++) ctx.lineTo(stroke[i].x, stroke[i].y);
      // Single-tap dot — give it a visible nub.
      if (stroke.length === 1) ctx.lineTo(stroke[0].x + 0.1, stroke[0].y + 0.1);
      ctx.stroke();
    }
  };

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    paintBackground(ctx, c.width, c.height);
    setupCtx(ctx);
  }, [width, height]);

  useImperativeHandle(ref, () => ({
    toDataURL: () => canvasRef.current?.toDataURL("image/png") ?? "",
    clear: () => {
      strokesRef.current = [];
      currentStrokeRef.current = [];
      redrawAll();
      setTick((t) => t + 1);
    },
    undo: () => {
      if (strokesRef.current.length === 0) return;
      strokesRef.current.pop();
      redrawAll();
      setTick((t) => t + 1);
    },
    isEmpty: () => strokesRef.current.length === 0,
    hasStrokes: () => strokesRef.current.length > 0,
  }));

  const pointAt = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.preventDefault();
    const c = canvasRef.current!;
    c.setPointerCapture(e.pointerId);
    const ctx = c.getContext("2d")!;
    setupCtx(ctx);
    const p = pointAt(e);
    drawingRef.current = true;
    currentStrokeRef.current = [p];
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || disabled) return;
    const ctx = canvasRef.current!.getContext("2d")!;
    const p = pointAt(e);
    currentStrokeRef.current.push(p);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const onUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (currentStrokeRef.current.length > 0) {
      strokesRef.current.push(currentStrokeRef.current);
      currentStrokeRef.current = [];
      // Re-render once so single-tap dots become visible nubs.
      redrawAll();
    }
    setTick((t) => t + 1);
  };

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerLeave={onUp}
      onPointerCancel={onUp}
      className={`pixel-border-sm rounded bg-white w-full ${disabled ? "opacity-70 pointer-events-none" : "cursor-crosshair"}`}
      style={{ touchAction: "none", aspectRatio: `${width} / ${height}` }}
    />
  );
});

export default DrawingCanvas;
