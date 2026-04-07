"use client";

import { useEffect, useState } from "react";

const COLORS = ["#ff6b9d", "#c084fc", "#ffe66d", "#a8e6cf", "#ffcba4", "#ff8a80", "#a8d8ea"];

export default function Confetti({ active }: { active: boolean }) {
  const [pieces, setPieces] = useState<{ id: number; left: number; color: string; delay: number; duration: number; size: number; shape: string }[]>([]);

  useEffect(() => {
    if (active) {
      const p = Array.from({ length: 40 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        delay: Math.random() * 0.5,
        duration: 2 + Math.random() * 2,
        size: 6 + Math.random() * 10,
        shape: Math.random() > 0.5 ? "■" : "♥",
      }));
      setPieces(p);
    }
  }, [active]);

  if (!active) return null;

  return (
    <>
      {pieces.map((p) => (
        <div
          key={p.id}
          className="confetti"
          style={{
            left: `${p.left}%`,
            color: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            fontSize: `${p.size}px`,
          }}
        >
          {p.shape}
        </div>
      ))}
    </>
  );
}
