"use client";

// Full-screen "CHALLENGE ROUND!" splash that fires for ~2 seconds before
// each challenge + finale round. Shows the name, one-line tagline, and
// a 3-2-1 countdown synchronized to round_started_at so all 4 players +
// spectators see the same numbers at the same time.

import { useEffect, useState } from "react";
import { getChallengeDef, VersusChallengeType } from "@/lib/versusChallenges";

interface Props {
  kind: "challenge" | "finale";
  challengeType?: VersusChallengeType;
  roundStartedAt: string | null | undefined;
  // Splash is visible for this many seconds after roundStartedAt.
  durationMs?: number;
  onDone?: () => void;
}

export default function ChallengeAnnouncement({
  kind,
  challengeType,
  roundStartedAt,
  durationMs = 3500,
  onDone,
}: Props) {
  const startedMs = roundStartedAt ? new Date(roundStartedAt).getTime() : Date.now();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 120);
    return () => clearInterval(id);
  }, []);

  const elapsed = now - startedMs;
  const remaining = Math.max(0, durationMs - elapsed);
  const visible = remaining > 0;
  const countdown = Math.max(0, Math.ceil((durationMs - elapsed) / 1000));

  // Call onDone once the splash finishes — caller uses this to transition
  // the phase from "announce" → "playing". Guarded so it only fires once.
  useEffect(() => {
    if (!visible && onDone) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!visible) return null;

  const def = challengeType ? getChallengeDef(challengeType) : undefined;
  const title = kind === "finale" ? "FINALE ROUND" : "CHALLENGE ROUND";
  const name = kind === "finale" ? "The last question — 3 points on the line." : def?.name ?? "Challenge";
  const tagline = kind === "finale" ? "Winner takes the round. Finale wins matches." : def?.tagline ?? "";

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center px-6 text-center"
      style={{
        background: kind === "finale" ? "#2d1a2e" : "rgba(45,26,46,0.92)",
        color: "#fff",
      }}
    >
      <div className="pixel-border bg-white/10 rounded-lg p-6 max-w-md w-full space-y-4">
        <p
          className="text-[9px] lg:text-[10px] tracking-[0.3em]"
          style={{ color: kind === "finale" ? "#ef9f27" : "#ef9f27" }}
        >
          ⚡ {title} ⚡
        </p>
        <h2 className="text-[16px] lg:text-[18px] font-bold leading-tight">
          {name}
        </h2>
        {tagline && (
          <p className="text-[9px] lg:text-[10px] opacity-80 leading-relaxed">
            {tagline}
          </p>
        )}
        <div
          className="text-6xl lg:text-7xl font-bold tabular-nums"
          style={{ color: "#ef9f27" }}
        >
          {countdown}
        </div>
      </div>
    </div>
  );
}
