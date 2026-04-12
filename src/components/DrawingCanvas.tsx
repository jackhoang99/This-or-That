"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

export interface DrawingCanvasHandle {
  toDataURL: () => string;
  clear: () => void;
  isEmpty: () => boolean;
}

interface Props {
  width?: number;
  height?: number;
  disabled?: boolean;
}

// Minimal freehand sketching surface. Uses pointer events so it works on
// mouse, touch, and stylus. Strokes are stored as connected line segments
// on a plain 2D context — we don't need anything fancier than pencil +
// clear for charades-style prompts.
const DrawingCanvas = forwardRef<DrawingCanvasHandle, Props>(function DrawingCanvas(
  { width = 280, height = 200, disabled = false },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const emptyRef = useRef(true);
  const [, setTick] = useState(0);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "#4a3548";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, [width, height]);

  useImperativeHandle(ref, () => ({
    toDataURL: () => canvasRef.current?.toDataURL("image/png") ?? "",
    clear: () => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, c.width, c.height);
      emptyRef.current = true;
      setTick((t) => t + 1);
    },
    isEmpty: () => emptyRef.current,
  }));

  const pointAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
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
    const p = pointAt(e);
    drawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || disabled) return;
    const ctx = canvasRef.current!.getContext("2d")!;
    const p = pointAt(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    emptyRef.current = false;
  };

  const onUp = () => {
    drawingRef.current = false;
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
