"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  count: number;
}

// Star wallet pill with reactive animations:
//   • count went up   → pulse + brief "+N" floater that drifts upward
//   • count went down → shake + brief "-N" floater
//   • idle            → gentle twinkle on the star icon
export default function StarsPill({ count }: Props) {
  const prev = useRef(count);
  const [delta, setDelta] = useState<number | null>(null);
  const [anim, setAnim] = useState<"" | "stars-pop" | "stars-shake">("");

  useEffect(() => {
    if (prev.current === count) return;
    const change = count - prev.current;
    prev.current = count;
    setDelta(change);
    setAnim(change > 0 ? "stars-pop" : "stars-shake");
    const t = setTimeout(() => {
      setDelta(null);
      setAnim("");
    }, 900);
    return () => clearTimeout(t);
  }, [count]);

  return (
    <div
      className={`pixel-border-sm bg-white/95 rounded h-7 px-2 flex items-center gap-1 text-[10px] lg:text-xs ${anim}`}
      title={`${count} stars`}
    >
      <span className="inline-block animate-[twinkle_2.4s_ease-in-out_infinite] origin-center">⭐</span>
      <span className="font-bold tabular-nums" style={{ color: "var(--pink-dark)" }}>{count}</span>
      {delta !== null && (
        <span
          className={`absolute pointer-events-none text-[10px] font-bold ${
            delta > 0 ? "text-green-600" : "text-coral"
          } stars-floater`}
          style={{ marginTop: "-22px" }}
        >
          {delta > 0 ? `+${delta}` : `${delta}`}
        </span>
      )}
    </div>
  );
}
