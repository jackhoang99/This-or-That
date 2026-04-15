"use client";

// Ephemeral spectator/player reactions for versus rooms. Uses Supabase
// realtime *broadcast* (not postgres_changes) so reactions don't hit
// the DB — they're purely transient eye-candy that floats up + fades.
//
// Cap is enforced app-side at the join site (spectators table); this
// component only sends/displays.

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

const REACTIONS = [
  { id: "heart",  emoji: "❤️" },
  { id: "laugh",  emoji: "😂" },
  { id: "shock",  emoji: "😱" },
  { id: "fire",   emoji: "🔥" },
] as const;

interface FloatingReaction {
  key: number;
  emoji: string;
  x: number; // 0-100
  from: string;
}

interface Props {
  roomId: string;
  userId: string | null;
  myName: string;
  // Players see the bar too, but it's labeled differently.
  asPlayer: boolean;
  // Sender side — used to route the float origin (Change 3 in the
  // Vs Mode polish spec). "left" = Couple A, "right" = Couple B,
  // "center" = spectator / unknown.
  side?: "left" | "right" | "center";
}

export default function ReactionBar({ roomId, userId, myName, asPlayer, side = "center" }: Props) {
  const [floating, setFloating] = useState<FloatingReaction[]>([]);
  const counterRef = useRef(0);

  useEffect(() => {
    const ch = supabase
      .channel(`react:${roomId}`, { config: { broadcast: { self: true } } })
      .on("broadcast", { event: "reaction" }, (msg) => {
        const payload = msg.payload as {
          emoji?: string;
          from?: string;
          side?: "left" | "right" | "center";
        };
        if (!payload?.emoji) return;
        counterRef.current += 1;
        // Float origin depends on sender's side:
        //   left   → 5%–35%   (Couple A side of screen)
        //   right  → 65%–90%  (Couple B side)
        //   center → 35%–55%  (spectators)
        const originSide = payload.side ?? "center";
        const x =
          originSide === "left" ? 5 + Math.random() * 30
          : originSide === "right" ? 65 + Math.random() * 25
          : 35 + Math.random() * 20;
        const item: FloatingReaction = {
          key: counterRef.current,
          emoji: payload.emoji,
          x,
          from: payload.from ?? "?",
        };
        setFloating((prev) => [...prev, item]);
        // Remove after the float animation completes.
        setTimeout(() => {
          setFloating((prev) => prev.filter((r) => r.key !== item.key));
        }, 2200);
      })
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [roomId]);

  const send = (emoji: string) => {
    supabase
      .channel(`react:${roomId}`)
      .send({ type: "broadcast", event: "reaction", payload: { emoji, from: myName, userId, side } });
  };

  return (
    <div className="relative">
      {/* Floating layer — pinned above the bar, doesn't push layout. */}
      <div className="pointer-events-none absolute inset-x-0 -top-24 h-24 overflow-hidden">
        {floating.map((r) => (
          <span
            key={r.key}
            className="absolute text-2xl react-float"
            style={{ left: `${r.x}%`, bottom: 0 }}
            title={r.from}
          >
            {r.emoji}
          </span>
        ))}
      </div>

      <div
        className="pixel-border-sm rounded flex items-center justify-between gap-2 px-3"
        style={{
          // Two-tone gradient split — left half team-A tint, right half
          // team-B tint. Reads as "shared court" between the couples
          // instead of a generic white strip.
          background: "linear-gradient(90deg, #fff0f5 0%, #fff0f5 48%, #f5f0ff 52%, #f5f0ff 100%)",
          borderTop: "2px solid #ffc8da",
          padding: "8px 12px",
          minHeight: 64,
        }}
      >
        {/* Spectator count on the left. Static 0 for now — wiring a
            live count would require a new query/subscription outside
            this visual pass. */}
        <span
          className="pixel-border-sm rounded px-2 py-1"
          style={{
            background: "rgba(255,255,255,0.7)",
            fontSize: 8,
            color: "#993556",
            fontWeight: 700,
          }}
        >
          👁 0 watching
        </span>

        <span className="flex items-center gap-1.5">
          {REACTIONS.map((r) => (
            <button
              key={r.id}
              onClick={() => send(r.emoji)}
              className="pixel-border-sm bg-white rounded hover:scale-110 transition-transform flex items-center justify-center"
              style={{ width: 48, height: 48, fontSize: 22 }}
              title={r.id}
            >
              {r.emoji}
            </button>
          ))}
        </span>

        {/* Label on the right — mirrors the watching chip for balance. */}
        <span
          className="pixel-border-sm rounded px-2 py-1"
          style={{
            background: "rgba(255,255,255,0.7)",
            fontSize: 8,
            color: "#534ab7",
            fontWeight: 700,
          }}
        >
          {asPlayer ? "REACT" : "CHEER"}
        </span>
      </div>

      <style jsx>{`
        :global(.react-float) {
          animation: floatUp 2.2s ease-out forwards;
        }
        @keyframes floatUp {
          0%   { transform: translateY(0)    scale(0.8); opacity: 0; }
          15%  { transform: translateY(-10px) scale(1.1); opacity: 1; }
          100% { transform: translateY(-90px) scale(1);   opacity: 0; }
        }
      `}</style>
    </div>
  );
}
