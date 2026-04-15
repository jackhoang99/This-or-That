"use client";

// Spectator view of a versus room. Read-only — sees the same room state
// the players see, but only the reveal phase shows actual answers (no
// peeking during answering). Reactions are sent over realtime broadcast
// (not postgres) so they're ephemeral and instant.

import type { User } from "@supabase/supabase-js";
import type { Question } from "@/lib/questions";
import { fillOptionNames } from "@/lib/questions";
import ReactionBar from "./ReactionBar";
import {
  getRoundType,
  challengePoolIndex,
  getChallengeDef,
  VersusChallengeType,
} from "@/lib/versusChallenges";

interface VersusRoomLike {
  id: string;
  player1_name: string;
  player2_name?: string | null;
  player3_name?: string | null;
  player4_name?: string | null;
  status: string;
  versus_score?: { coupleA: number; coupleB: number };
  current_question?: number;
  challenge_pool?: VersusChallengeType[];
  challenge_state?: Record<string, unknown>;
}

interface Props {
  room: VersusRoomLike;
  currentQ: Question | null;
  roundAnswers: Map<number, string | null>;
  countdown: number | null;
  revealBanner: "A" | "B" | "tie" | null;
  user: User | null;
  myName: string;
  onLeave: () => void;
}

export default function SpectatorView({
  room,
  currentQ,
  roundAnswers,
  countdown,
  revealBanner,
  user,
  myName,
  onLeave,
}: Props) {
  const score = room.versus_score ?? { coupleA: 0, coupleB: 0 };
  const showAnswers = room.status === "revealing";
  // Round-type awareness for the spectator — hide the AB question
  // body on challenge/finale rounds, show an abstract "in progress"
  // card instead. Phase 1: just the challenge name + tagline + "who
  // solved it" banner when one couple completes. Detailed progress
  // indicators (moves count, color distance, etc.) are Phase 5 polish.
  const qIdx = room.current_question ?? 0;
  const roundType = getRoundType(qIdx);
  const poolIdx = challengePoolIndex(qIdx);
  const activeType: VersusChallengeType | undefined =
    poolIdx != null ? room.challenge_pool?.[poolIdx] : undefined;
  const activeDef = activeType ? getChallengeDef(activeType) : undefined;
  const cs = room.challenge_state ?? {};
  const solvedA = cs.completed_A as string | null;
  const solvedB = cs.completed_B as string | null;

  return (
    <div className="w-full max-w-3xl mx-auto z-10 space-y-3">
      <div className="pixel-border-sm bg-white/90 rounded px-3 py-2 flex items-center justify-between text-[9px] lg:text-[11px]">
        <span className="pixel-border-sm bg-coral/20 rounded px-2 py-0.5 text-[8px]">👁 watching</span>
        <span className="font-bold">
          {room.player1_name} & {room.player2_name ?? "?"} vs {room.player3_name ?? "?"} & {room.player4_name ?? "?"}
        </span>
        <span className="tabular-nums">{score.coupleA} — {score.coupleB}</span>
      </div>

      {room.status === "countdown" && (
        <div className="pixel-border bg-white/90 rounded p-6 text-center">
          <div className="text-7xl font-bold" style={{ color: "var(--pink-dark)" }}>
            {countdown ?? 3}
          </div>
        </div>
      )}

      {/* Challenge round: abstract "in progress" card. Spectators
          don't see live challenge state (that'd be a spoiler) — just
          the challenge name + which couple solved it, if any. */}
      {roundType === "challenge" && room.status !== "customizing" && (
        <div className="pixel-border bg-white/95 rounded-lg p-4 space-y-3 text-center">
          <p className="text-[8px] tracking-wider" style={{ color: "#ef9f27" }}>
            ⚡ CHALLENGE ROUND · 2 PTS
          </p>
          <p className="text-[11px] font-bold">{activeDef?.name ?? "Challenge"}</p>
          {activeDef?.tagline && (
            <p className="text-[9px] opacity-70">{activeDef.tagline}</p>
          )}
          <div className="grid grid-cols-2 gap-2 text-[9px]">
            <div className={`pixel-border-sm rounded p-2 ${solvedA ? "bg-pink text-white" : "bg-pink-light/30"}`}>
              {room.player1_name} & {room.player2_name ?? "?"}
              <div className="text-[8px] opacity-80 mt-1">{solvedA ? "✓ solved it!" : "solving…"}</div>
            </div>
            <div className={`pixel-border-sm rounded p-2 ${solvedB ? "bg-purple text-white" : "bg-purple/10"}`}>
              {room.player3_name ?? "?"} & {room.player4_name ?? "?"}
              <div className="text-[8px] opacity-80 mt-1">{solvedB ? "✓ solved it!" : "solving…"}</div>
            </div>
          </div>
        </div>
      )}

      {/* AB + Finale round: question body as before. */}
      {currentQ && roundType !== "challenge" && room.status !== "customizing" && (
        <div className="pixel-border bg-white/95 rounded-lg p-4 space-y-3">
          {roundType === "finale" && (
            <p className="text-center text-[8px] tracking-wider" style={{ color: "#ef9f27" }}>
              👑 FINALE · 3 PTS
            </p>
          )}
          <p className="text-[10px] text-center">{fillOptionNames(currentQ.question, room.player1_name, room.player2_name ?? null)}</p>
          <div className="grid grid-cols-2 gap-3">
            <SpecCouple
              label={`${room.player1_name} & ${room.player2_name ?? "?"}`}
              answers={[roundAnswers.get(1), roundAnswers.get(2)]}
              showAnswers={showAnswers}
              tint="pink"
            />
            <SpecCouple
              label={`${room.player3_name ?? "?"} & ${room.player4_name ?? "?"}`}
              answers={[roundAnswers.get(3), roundAnswers.get(4)]}
              showAnswers={showAnswers}
              tint="purple"
            />
          </div>
          {revealBanner && (
            <div className="pixel-border-sm bg-cream rounded p-2 text-center text-[10px] font-bold">
              {revealBanner === "tie"
                ? "Tied round"
                : revealBanner === "A"
                ? "← Couple A wins"
                : "Couple B wins →"}
            </div>
          )}
        </div>
      )}

      <ReactionBar roomId={room.id} userId={user?.id ?? null} myName={myName} asPlayer={false} side="center" />

      <button onClick={onLeave} className="pixel-btn w-full py-2 text-[9px] bg-cream rounded">
        Stop watching
      </button>
    </div>
  );
}

function SpecCouple({
  label,
  answers,
  showAnswers,
  tint,
}: {
  label: string;
  answers: [string | null | undefined, string | null | undefined];
  showAnswers: boolean;
  tint: "pink" | "purple";
}) {
  const ring = tint === "pink" ? "border-pink" : "border-purple";
  return (
    <div className={`pixel-border-sm rounded p-2 ${ring} bg-white/80`}>
      <div className="text-[9px] font-bold text-center truncate">{label}</div>
      <div className="grid grid-cols-2 gap-1 mt-2">
        {[0, 1].map((i) => (
          <div key={i} className="pixel-border-sm bg-cream rounded h-10 flex items-center justify-center text-[9px]">
            {showAnswers ? (answers[i] == null ? "—" : answers[i]) : answers[i] != null ? "✓" : "…"}
          </div>
        ))}
      </div>
    </div>
  );
}
