"use client";

// Routes to the specific challenge component based on the active
// challenge type. Phase 1 ships Treasure Vision + Word Sync; unshipped
// types render a friendly placeholder that says "coming in a later
// phase" so a mis-seeded pool doesn't hard-break the game.

import { VersusChallengeType, getChallengeDef, ChallengeRole } from "@/lib/versusChallenges";
import TreasureVision from "./TreasureVision";
import WordSync from "./WordSync";
import StopwatchSync from "./StopwatchSync";
import HotColdNavigate from "./HotColdNavigate";
import PasswordCrack from "./PasswordCrack";

interface Props {
  type: VersusChallengeType;
  roomId: string;
  myPlayerNumber: 1 | 2 | 3 | 4;
  myCouple: "A" | "B";
  myRole: ChallengeRole;
  challengeState: Record<string, unknown>;
  hardMode: boolean;
  roundStartedAt?: string | null;
}

export default function ChallengeArena(props: Props) {
  const def = getChallengeDef(props.type);

  if (!def?.shipped) {
    return (
      <div className="pixel-border bg-cream rounded p-4 text-center space-y-2 max-w-md mx-auto">
        <p className="text-[11px] font-bold" style={{ color: "var(--pink-dark)" }}>
          {def?.name ?? "Challenge"}
        </p>
        <p className="text-[9px] opacity-70">
          This challenge type isn&apos;t shipped yet. Phase 1 only uses
          Treasure Vision and Word Sync — this round will auto-advance.
        </p>
      </div>
    );
  }

  // ----- Shipped types -----
  if (props.type === "treasure") {
    return (
      <TreasureVision
        roomId={props.roomId}
        myPlayerNumber={props.myPlayerNumber}
        myCouple={props.myCouple}
        myRole={props.myRole}
        challengeState={props.challengeState}
        hardMode={props.hardMode}
      />
    );
  }
  if (props.type === "wordsync") {
    return (
      <WordSync
        roomId={props.roomId}
        myPlayerNumber={props.myPlayerNumber}
        myCouple={props.myCouple}
        challengeState={props.challengeState}
        hardMode={props.hardMode}
      />
    );
  }
  if (props.type === "stopwatch") {
    return (
      <StopwatchSync
        roomId={props.roomId}
        myPlayerNumber={props.myPlayerNumber}
        myCouple={props.myCouple}
        challengeState={props.challengeState}
        roundStartedAt={props.roundStartedAt}
      />
    );
  }
  if (props.type === "hotcold") {
    return (
      <HotColdNavigate
        roomId={props.roomId}
        myCouple={props.myCouple}
        myRole={props.myRole}
        challengeState={props.challengeState}
        hardMode={props.hardMode}
      />
    );
  }
  if (props.type === "password") {
    return (
      <PasswordCrack
        roomId={props.roomId}
        myCouple={props.myCouple}
        myRole={props.myRole}
        challengeState={props.challengeState}
      />
    );
  }
  return null;
}
