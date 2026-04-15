"use client";

// Couple-vs-couple game flow. Lives entirely outside the classic
// Game.tsx state machine — Game.tsx delegates to this component when
// room.mode === 'versus' and a room exists. Classic 2-player code is
// untouched.
//
// Phases (driven off room columns):
//   customizing → all 4 ready → countdown → playing → revealing → loop → finished
//
// Couple A = players 1+2 (host couple). Couple B = players 3+4 (joiners
// via challenge link). A round is won by the couple with more in-couple
// matches that question; ties leave the score unchanged but advance.
//
// Drawing challenges: not forked here — versus rooms only draw from the
// regular question pool. The 2x2 drawing gallery is a follow-up.

import { useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { getRandomQuestions, fillOptionNames, topics, Question } from "@/lib/questions";
import Confetti from "./Confetti";
import SpectatorView from "./SpectatorView";
import ReactionBar from "./ReactionBar";
import SpriteAvatar from "./SpriteAvatar";
import sfx from "@/lib/sfx";

// Double-points rounds — a versus-only strategic twist. Classic rounds
// count for 1 point per couple; these rounds count for 2. Picked at
// fixed indexes (3 and 6) so players can plan around them.
const DOUBLE_POINTS_ROUNDS = new Set<number>([2, 5]); // 0-indexed

export type PlayerSlot = 1 | 2 | 3 | 4;

interface VersusRoom {
  id: string;
  room_code: string;
  challenge_token?: string | null;
  status: string;
  mode?: string | null;
  player1_name: string;
  player2_name: string | null;
  player3_name?: string | null;
  player4_name?: string | null;
  player1_ready?: boolean;
  player2_ready?: boolean;
  player3_ready?: boolean;
  player4_ready?: boolean;
  selected_topics?: string[];
  questions?: Question[];
  current_question?: number;
  versus_score?: { coupleA: number; coupleB: number };
  versus_rounds?: Array<{ questionIndex: number; winner: "A" | "B" | "tie"; matchesA: number; matchesB: number }>;
  round_phase?: "answering" | "voting" | "reveal";
  round_started_at?: string | null;
  host_user_id?: string | null;
  joiner_user_id?: string | null;
  player3_id?: string | null;
  player4_id?: string | null;
  pending_swap?: { from: number; to: number; by: string } | null;
}

interface SlotProfile {
  user_id: string;
  gender: "male" | "female";
  hair: number;
  shirt: number;
  pants: number;
  hat: number;
}

interface AnswerRow {
  player_number: number;
  question_id: number;
  answer: string | null;
}

interface Props {
  user: User | null;
  initialRoom: VersusRoom;
  myPlayerNumber: PlayerSlot | null; // null = spectator
  myName: string;
  onLeave: () => void;
}

const TOTAL_ROUNDS = 8;
const ANSWER_TIMEOUT_MS = 30_000;
const COUNTDOWN_FROM = 3;

export default function VersusGame({ user, initialRoom, myPlayerNumber: propPlayerNumber, myName, onLeave }: Props) {
  const [room, setRoom] = useState<VersusRoom>(initialRoom);
  // Re-derive my slot from the room each render so that a slot move/swap
  // (which only updates the DB) is reflected immediately in the UI. We
  // match by user_id when signed in; guests fall back to the prop.
  const myPlayerNumber: PlayerSlot | null = (() => {
    if (propPlayerNumber === null) return null;
    if (user) {
      if (room.host_user_id === user.id) return 1;
      if (room.joiner_user_id === user.id) return 2;
      if (room.player3_id === user.id) return 3;
      if (room.player4_id === user.id) return 4;
    }
    // Guest fallback: match by name in the slot. Less robust if two
    // guests share a name, but acceptable for the lobby.
    const names = [room.player1_name, room.player2_name, room.player3_name, room.player4_name];
    const idx = names.findIndex((n) => n === myName);
    if (idx >= 0) return (idx + 1) as PlayerSlot;
    return propPlayerNumber;
  })();
  const [answers, setAnswers] = useState<AnswerRow[]>([]);
  const [myAnswer, setMyAnswer] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [revealBanner, setRevealBanner] = useState<"A" | "B" | "tie" | null>(null);
  const [topicsDraft, setTopicsDraft] = useState<string[]>(initialRoom.selected_topics ?? []);
  const isSpectator = myPlayerNumber === null;
  const isHost = !!user && room.host_user_id === user.id;
  const roomRef = useRef(room);
  useEffect(() => { roomRef.current = room; }, [room]);

  // Realtime: subscribe to room + answers row changes for live sync.
  // Versus uses postgres_changes for room-state (status, scores) since
  // those mutate authoritatively in DB; reactions use broadcast (see
  // ReactionBar). Spectators consume the same room channel.
  useEffect(() => {
    const ch = supabase
      .channel(`versus:${room.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "game_rooms", filter: `id=eq.${room.id}` },
        (payload) => {
          const next = payload.new as Partial<VersusRoom>;
          setRoom((prev) => ({ ...prev, ...next }));
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "answers", filter: `room_id=eq.${room.id}` },
        (payload) => {
          const row = payload.new as AnswerRow;
          setAnswers((prev) => {
            const filtered = prev.filter(
              (a) => !(a.question_id === row.question_id && a.player_number === row.player_number),
            );
            return [...filtered, row];
          });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [room.id]);

  // Refetch answers whenever the question index changes — the realtime
  // stream only catches inserts after subscription, so a late-joining
  // spectator needs a one-shot pull.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("answers")
        .select("player_number, question_id, answer")
        .eq("room_id", room.id);
      if (!cancelled) setAnswers((data as AnswerRow[]) ?? []);
    })();
    return () => {
      cancelled = true;
    };
  }, [room.id, room.current_question]);

  // Reset my local answer draft each round.
  useEffect(() => {
    setMyAnswer(null);
  }, [room.current_question]);

  const allReady =
    !!room.player1_ready && !!room.player2_ready && !!room.player3_ready && !!room.player4_ready;
  const hasAllPlayers =
    !!room.player1_name && !!room.player2_name && !!room.player3_name && !!room.player4_name;

  // When everyone's customized + ready and we're still in customizing,
  // the host kicks off the synchronized countdown. Only the host writes
  // to avoid 4 concurrent updates racing.
  useEffect(() => {
    if (!isHost) return;
    if (room.status !== "customizing") return;
    if (!allReady || !hasAllPlayers) return;
    (async () => {
      const picked = topicsDraft.length ? topicsDraft : ["food", "lifestyle", "scenarios", "dreams"];
      const qs = getRandomQuestions(picked, TOTAL_ROUNDS, []);
      await supabase
        .from("game_rooms")
        .update({
          status: "countdown",
          selected_topics: picked,
          questions: qs,
          current_question: 0,
          round_phase: "answering",
          versus_score: { coupleA: 0, coupleB: 0 },
          versus_rounds: [],
        })
        .eq("id", room.id);
    })();
  }, [isHost, allReady, hasAllPlayers, room.status, room.id, topicsDraft]);

  // Run the local countdown when status flips to "countdown". Any
  // client can advance the status to "playing" once the counter hits
  // zero — the `.eq("status", "countdown")` guard makes the write
  // idempotent so whichever client fires first wins and the rest are
  // no-ops. This prevents getting stuck at 0 when the host's tab is
  // backgrounded and its timers stall.
  useEffect(() => {
    if (room.status !== "countdown") {
      setCountdown(null);
      return;
    }
    console.log("[versus] countdown started, room.id=", room.id);
    setCountdown(COUNTDOWN_FROM);
    const startedAt = Date.now();
    let advanced = false;
    const tryAdvance = async (source: string) => {
      if (advanced) return;
      advanced = true;
      console.log("[versus] advancing countdown → playing via", source);
      const { data, error } = await supabase
        .from("game_rooms")
        .update({ status: "playing", round_started_at: new Date().toISOString() })
        .eq("id", room.id)
        .eq("status", "countdown")
        .select();
      if (error) {
        console.error("[versus] countdown update failed", error);
        advanced = false; // allow retry
      } else {
        console.log("[versus] countdown update result rows=", data?.length, data);
      }
    };
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const remaining = COUNTDOWN_FROM - elapsed;
      setCountdown(Math.max(0, remaining));
      if (remaining <= 0) {
        clearInterval(interval);
        tryAdvance("interval");
      }
    }, 200);
    // Safety fallback: if we're still stuck in countdown 5s after
    // starting, force another advance attempt. Covers the case where
    // the interval's write was dropped or the host tab was backgrounded.
    const safety = setTimeout(() => {
      tryAdvance("safety-5s");
    }, 5000);
    return () => {
      clearInterval(interval);
      clearTimeout(safety);
    };
  }, [room.status, room.id]);

  // Current question + per-player answers for this round.
  const qIdx = room.current_question ?? 0;
  const currentQ = room.questions?.[qIdx] ?? null;
  const roundAnswers = useMemo(() => {
    if (!currentQ) return new Map<number, string | null>();
    const m = new Map<number, string | null>();
    for (const a of answers) {
      if (a.question_id === currentQ.id) m.set(a.player_number, a.answer);
    }
    return m;
  }, [answers, currentQ]);

  const submittedSet = new Set<number>();
  for (const [pn] of roundAnswers) submittedSet.add(pn);
  const allFour = submittedSet.size >= 4;

  // Submit my answer (or auto-submit null on timeout).
  const submitAnswer = async (choice: string | null) => {
    if (isSpectator || !currentQ || !myPlayerNumber) return;
    if (myAnswer != null) return;
    setMyAnswer(choice);
    await supabase.from("answers").upsert(
      {
        room_id: room.id,
        question_id: currentQ.id,
        player_number: myPlayerNumber,
        answer: choice,
      },
      { onConflict: "room_id,question_id,player_number" },
    );
    // Touch — answer submission is a "live" activity event.
    supabase
      .from("game_rooms")
      .update({ last_active_at: new Date().toISOString() })
      .eq("id", room.id)
      .then();
  };

  // 30-second auto-submit guard. Anchored on round_started_at so all
  // clients agree on the deadline regardless of when they joined.
  useEffect(() => {
    if (room.status !== "playing" || isSpectator || !currentQ) return;
    if (myAnswer != null) return;
    const startedAtMs = room.round_started_at
      ? new Date(room.round_started_at).getTime()
      : Date.now();
    const deadline = startedAtMs + ANSWER_TIMEOUT_MS;
    const remaining = Math.max(0, deadline - Date.now());
    const t = setTimeout(() => {
      submitAnswer(null);
    }, remaining);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.status, room.round_started_at, currentQ?.id, myAnswer, isSpectator]);

  // Once all 4 have answered (or timed out), host advances to reveal.
  useEffect(() => {
    if (!isHost) return;
    if (room.status !== "playing") return;
    if (!allFour) return;
    supabase.from("game_rooms").update({ status: "revealing", round_phase: "reveal" }).eq("id", room.id);
  }, [isHost, allFour, room.status, room.id]);

  // Reveal: compute winner once, then host writes back the score + log.
  // Double-points rounds (indexes in DOUBLE_POINTS_ROUNDS) award 2
  // points to the winning couple instead of 1. Tie rounds award 0.
  useEffect(() => {
    if (room.status !== "revealing" || !currentQ) return;
    const a1 = roundAnswers.get(1);
    const a2 = roundAnswers.get(2);
    const a3 = roundAnswers.get(3);
    const a4 = roundAnswers.get(4);
    const matchesA = a1 != null && a2 != null && a1 === a2 ? 1 : 0;
    const matchesB = a3 != null && a4 != null && a3 === a4 ? 1 : 0;
    const winner: "A" | "B" | "tie" = matchesA > matchesB ? "A" : matchesB > matchesA ? "B" : "tie";
    setRevealBanner(winner);

    // Audio feedback for my couple's outcome. Match sound if my couple
    // won or tied with a match; miss if my couple lost or missed.
    const myCouple = myPlayerNumber != null && myPlayerNumber <= 2 ? "A" : "B";
    const myMatches = myCouple === "A" ? matchesA : matchesB;
    if (myMatches > 0) sfx.match();
    else sfx.miss();

    if (!isHost) return;
    // Host writes the scores + round log exactly once per round. Guard
    // against double-write by checking versus_rounds length.
    const alreadyLogged = (room.versus_rounds ?? []).some((r) => r.questionIndex === qIdx);
    if (alreadyLogged) return;
    const multiplier = DOUBLE_POINTS_ROUNDS.has(qIdx) ? 2 : 1;
    const score = room.versus_score ?? { coupleA: 0, coupleB: 0 };
    const nextScore = {
      coupleA: score.coupleA + (winner === "A" ? multiplier : 0),
      coupleB: score.coupleB + (winner === "B" ? multiplier : 0),
    };
    const nextRounds = [...(room.versus_rounds ?? []), { questionIndex: qIdx, winner, matchesA, matchesB }];
    supabase
      .from("game_rooms")
      .update({ versus_score: nextScore, versus_rounds: nextRounds })
      .eq("id", room.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.status, currentQ?.id]);

  // After 5 seconds of reveal, host advances to next question or to
  // the finished podium.
  useEffect(() => {
    if (!isHost) return;
    if (room.status !== "revealing") return;
    const t = setTimeout(async () => {
      const nextIdx = qIdx + 1;
      if (nextIdx >= TOTAL_ROUNDS) {
        // Versus rooms have no return-to-play surface — archive on
        // finish so they drop out of the active YOUR ROOMS list and
        // appear only under "View all" → Archived.
        await supabase
          .from("game_rooms")
          .update({ status: "finished", archived: true })
          .eq("id", room.id);
      } else {
        // Reset answers for the next round? No — we keyed by question_id,
        // so old rows naturally don't collide. Just advance + restart timer.
        await supabase
          .from("game_rooms")
          .update({
            status: "playing",
            current_question: nextIdx,
            round_phase: "answering",
            round_started_at: new Date().toISOString(),
          })
          .eq("id", room.id);
        setRevealBanner(null);
      }
    }, 5000);
    return () => clearTimeout(t);
  }, [isHost, room.status, qIdx, room.id]);

  // ----- Render branches -----
  if (room.status === "finished") {
    return <Podium room={room} onLeave={onLeave} user={user} myPlayerNumber={myPlayerNumber} />;
  }

  if (isSpectator) {
    return (
      <SpectatorView
        room={room}
        currentQ={currentQ}
        roundAnswers={roundAnswers}
        countdown={countdown}
        revealBanner={revealBanner}
        user={user}
        myName={myName}
        onLeave={onLeave}
      />
    );
  }

  if (room.status === "customizing") {
    return (
      <CustomizeScreen
        room={room}
        myPlayerNumber={myPlayerNumber!}
        myName={myName}
        topicsDraft={topicsDraft}
        onTopicsChange={setTopicsDraft}
        isHost={isHost}
      />
    );
  }

  if (room.status === "countdown") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60dvh] gap-4 z-10">
        <div className="text-[10px] opacity-70">Get ready...</div>
        <div className="text-7xl lg:text-9xl font-bold" style={{ color: "var(--pink-dark)" }}>
          {countdown ?? COUNTDOWN_FROM}
        </div>
      </div>
    );
  }

  // Playing or revealing — same scaffold, different center content.
  return (
    <div className="w-full max-w-4xl mx-auto z-10 space-y-3">
      <VersusHeader room={room} qIdx={qIdx} />

      <div className="grid grid-cols-2 gap-3">
        <CoupleColumn
          label={`${room.player1_name} & ${room.player2_name ?? "?"}`}
          isMine={myPlayerNumber === 1 || myPlayerNumber === 2}
          submitted={[submittedSet.has(1), submittedSet.has(2)]}
          revealed={room.status === "revealing"}
          answers={[roundAnswers.get(1), roundAnswers.get(2)]}
          color="pink"
        />
        <CoupleColumn
          label={`${room.player3_name ?? "?"} & ${room.player4_name ?? "?"}`}
          isMine={myPlayerNumber === 3 || myPlayerNumber === 4}
          submitted={[submittedSet.has(3), submittedSet.has(4)]}
          revealed={room.status === "revealing"}
          answers={[roundAnswers.get(3), roundAnswers.get(4)]}
          color="purple"
        />
      </div>

      {currentQ && (
        <div className="pixel-border bg-white/95 rounded-lg p-4 text-center space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] lg:text-xs flex-1">
              {fillOptionNames(currentQ.question, room.player1_name, room.player2_name)}
            </p>
            {room.status === "playing" && (
              <AnswerTimer roundStartedAt={room.round_started_at} />
            )}
          </div>
          {room.status === "playing" && myPlayerNumber && myAnswer == null && (
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => submitAnswer("A")}
                className="pixel-btn py-3 text-[10px] bg-pink text-white rounded"
              >
                {fillOptionNames(currentQ.optionA, room.player1_name, room.player2_name)}
              </button>
              <button
                onClick={() => submitAnswer("B")}
                className="pixel-btn py-3 text-[10px] bg-purple text-white rounded"
              >
                {fillOptionNames(currentQ.optionB, room.player1_name, room.player2_name)}
              </button>
            </div>
          )}
          {room.status === "playing" && myAnswer != null && !allFour && (
            <WaitingForOthers room={room} submittedSet={submittedSet} />
          )}
        </div>
      )}

      {room.status === "revealing" && revealBanner && (
        <RevealBanner winner={revealBanner} score={room.versus_score} />
      )}

      <ReactionBar roomId={room.id} userId={user?.id ?? null} myName={myName} asPlayer />
    </div>
  );
}

// ---------- Subcomponents ----------

function VersusHeader({ room, qIdx }: { room: VersusRoom; qIdx: number }) {
  const score = room.versus_score ?? { coupleA: 0, coupleB: 0 };
  const doublePoints = DOUBLE_POINTS_ROUNDS.has(qIdx);
  return (
    <div className="pixel-border-sm bg-white/90 rounded px-3 py-2 flex items-center justify-between text-[9px] lg:text-[11px]">
      <div className="flex items-center gap-2">
        <span className="font-bold" style={{ color: "var(--pink-dark)" }}>
          {room.player1_name} & {room.player2_name ?? "?"}
        </span>
        <span className="opacity-50">vs</span>
        <span className="font-bold text-purple">
          {room.player3_name ?? "?"} & {room.player4_name ?? "?"}
        </span>
      </div>
      <div className="flex items-center gap-2 tabular-nums">
        <span>{score.coupleA}</span>
        <span className="opacity-40">—</span>
        <span>{score.coupleB}</span>
        <span className="opacity-50 ml-2">Q {qIdx + 1}/{TOTAL_ROUNDS}</span>
        {doublePoints && (
          <span className="pixel-border-sm bg-coral text-white rounded px-1.5 py-0.5 text-[7px] lg:text-[8px] tracking-wider animate-pulse">
            2× POINTS
          </span>
        )}
      </div>
    </div>
  );
}

function CoupleColumn({
  label,
  isMine,
  submitted,
  revealed,
  answers,
  color,
}: {
  label: string;
  isMine: boolean;
  submitted: [boolean, boolean];
  revealed: boolean;
  answers: [string | null | undefined, string | null | undefined];
  color: "pink" | "purple";
}) {
  const tint = color === "pink" ? "border-pink" : "border-purple";
  const bg = color === "pink" ? "bg-pink-light/30" : "bg-purple/10";
  return (
    <div className={`pixel-border-sm rounded p-2 ${tint} ${bg} ${isMine ? "ring-2 ring-offset-1" : ""}`}>
      <div className="text-[9px] lg:text-[10px] font-bold text-center truncate">{label}</div>
      <div className="grid grid-cols-2 gap-1 mt-2">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="pixel-border-sm bg-white/80 rounded h-12 flex items-center justify-center text-[10px]"
          >
            {revealed
              ? answers[i] == null
                ? "—"
                : answers[i]
              : submitted[i]
              ? "✓"
              : "…"}
          </div>
        ))}
      </div>
    </div>
  );
}

// Small shared timer chip for the answering phase. Re-renders every
// 250ms; anchor timestamp comes from the room (so clients agree on
// the deadline regardless of when they subscribed).
function AnswerTimer({ roundStartedAt }: { roundStartedAt: string | null | undefined }) {
  const startedAtMs = roundStartedAt ? new Date(roundStartedAt).getTime() : Date.now();
  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  const remaining = Math.max(0, Math.ceil((startedAtMs + ANSWER_TIMEOUT_MS - nowMs) / 1000));
  return (
    <span
      className={`pixel-border-sm rounded px-2 py-1 tabular-nums text-[10px] shrink-0 ${
        remaining <= 5 ? "bg-coral text-white animate-pulse" : "bg-cream"
      }`}
      title="Time remaining this round"
    >
      ⏱ {remaining}s
    </span>
  );
}

function WaitingForOthers({
  room,
  submittedSet,
}: {
  room: VersusRoom;
  submittedSet: Set<number>;
}) {
  const missing: string[] = [];
  if (!submittedSet.has(1) && room.player1_name) missing.push(room.player1_name);
  if (!submittedSet.has(2) && room.player2_name) missing.push(room.player2_name);
  if (!submittedSet.has(3) && room.player3_name) missing.push(room.player3_name);
  if (!submittedSet.has(4) && room.player4_name) missing.push(room.player4_name);

  // Live countdown — anchored to round_started_at so every client
  // agrees on the deadline. ANSWER_TIMEOUT_MS is the window (30s).
  const startedAtMs = room.round_started_at
    ? new Date(room.round_started_at).getTime()
    : Date.now();
  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  const remaining = Math.max(0, Math.ceil((startedAtMs + ANSWER_TIMEOUT_MS - nowMs) / 1000));

  return (
    <p className="text-[9px] opacity-70 flex items-center justify-center gap-2">
      <span>
        Waiting for <b>{missing.join(", ") || "others"}</b>…
      </span>
      <span
        className={`pixel-border-sm rounded px-1.5 py-0.5 tabular-nums ${
          remaining <= 5 ? "bg-coral text-white animate-pulse" : "bg-cream"
        }`}
        title="Auto-submits at 0"
      >
        ⏱ {remaining}s
      </span>
    </p>
  );
}

function RevealBanner({
  winner,
  score,
}: {
  winner: "A" | "B" | "tie";
  score?: { coupleA: number; coupleB: number };
}) {
  const label = winner === "tie" ? "Tied round!" : winner === "A" ? "Couple A wins the round!" : "Couple B wins the round!";
  return (
    <div className="pixel-border bg-cream rounded p-3 text-center text-[11px] relative overflow-hidden">
      {winner !== "tie" && <Confetti active />}
      <div className="font-bold" style={{ color: "var(--pink-dark)" }}>{label}</div>
      {score && (
        <div className="text-[9px] opacity-70 mt-1 tabular-nums">
          {score.coupleA} — {score.coupleB}
        </div>
      )}
    </div>
  );
}

function CustomizeScreen({
  room,
  myPlayerNumber,
  myName,
  topicsDraft,
  onTopicsChange,
  isHost,
}: {
  room: VersusRoom;
  myPlayerNumber: PlayerSlot;
  myName: string;
  topicsDraft: string[];
  onTopicsChange: (next: string[]) => void;
  isHost: boolean;
}) {
  const ready = (
    [room.player1_ready, room.player2_ready, room.player3_ready, room.player4_ready] as Array<boolean | undefined>
  )[myPlayerNumber - 1];

  const toggleReady = async () => {
    const col = `player${myPlayerNumber}_ready`;
    await supabase.from("game_rooms").update({ [col]: !ready }).eq("id", room.id);
  };

  const slotName = (n: PlayerSlot): string =>
    ((
      [room.player1_name, room.player2_name, room.player3_name, room.player4_name] as Array<string | null | undefined>
    )[n - 1] ?? "—") || "—";
  const slotReady = (n: PlayerSlot): boolean =>
    !!(
      [room.player1_ready, room.player2_ready, room.player3_ready, room.player4_ready] as Array<boolean | undefined>
    )[n - 1];

  // Pull each slot's user_id so we can fetch their saved avatar from
  // user_profiles. Slot 1=host, 2=joiner, 3+4=challenge link joiners.
  const slotUserIds: Array<string | null | undefined> = [
    room.host_user_id,
    room.joiner_user_id,
    room.player3_id,
    room.player4_id,
  ];
  const [avatars, setAvatars] = useState<Record<string, SlotProfile>>({});
  useEffect(() => {
    const ids = slotUserIds.filter((x): x is string => !!x);
    if (ids.length === 0) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("user_profiles")
        .select("user_id, gender, hair, shirt, pants, hat")
        .in("user_id", ids);
      if (cancelled || !data) return;
      const map: Record<string, SlotProfile> = {};
      for (const row of data as SlotProfile[]) map[row.user_id] = row;
      setAvatars(map);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.host_user_id, room.joiner_user_id, room.player3_id, room.player4_id]);

  // Build the share URL: ?challenge=<token>
  const shareUrl =
    typeof window !== "undefined" && room.challenge_token
      ? `${window.location.origin}/?challenge=${room.challenge_token}`
      : "";

  const [moveError, setMoveError] = useState<string | null>(null);

  // ----- Slot move / swap -----
  // Move into an empty slot (no confirm needed — empty slots are free
  // game). The DB update copies all my player-row fields to the target
  // slot and clears mine. Because we keyed off slot number throughout,
  // ready/avatar/name follow me automatically.
  const moveToEmptySlot = async (target: PlayerSlot) => {
    setMoveError(null);
    console.log("[versus] click empty slot", { target, my: myPlayerNumber });
    if (target === myPlayerNumber) {
      setMoveError(`already in slot ${target}`);
      return;
    }
    if (slotName(target) !== "—") {
      setMoveError(`slot ${target} not empty (name=${JSON.stringify(slotName(target))})`);
      return;
    }
    const my = myPlayerNumber;
    // Resolve my user_id from whichever pointer column my slot uses.
    const myId =
      my === 1 ? room.host_user_id
      : my === 2 ? room.joiner_user_id
      : my === 3 ? room.player3_id
      : room.player4_id;
    const myCurrentName = ([room.player1_name, room.player2_name, room.player3_name, room.player4_name] as Array<string | null | undefined>)[my - 1] ?? null;

    const idCol = (slot: PlayerSlot) =>
      slot === 1 ? "host_user_id" : slot === 2 ? "joiner_user_id" : `player${slot}_id`;

    const updates: Record<string, unknown> = {
      // Move me to the target slot
      [`player${target}_name`]: myCurrentName,
      [`player${target}_ready`]: ready ?? false,
      [idCol(target)]: myId ?? null,
      // Vacate my old slot
      [`player${my}_name`]: null,
      [`player${my}_ready`]: false,
      [idCol(my)]: null,
    };
    const { error } = await supabase
      .from("game_rooms")
      .update(updates)
      .eq("id", room.id);
    if (error) {
      setMoveError(`Move failed: ${error.message}`);
      return;
    }
  };

  // Request a swap with another occupied slot. Writes pending_swap;
  // the target sees a confirm banner and accepts/declines.
  const requestSwap = async (target: PlayerSlot) => {
    if (target === myPlayerNumber) return;
    await supabase
      .from("game_rooms")
      .update({ pending_swap: { from: myPlayerNumber, to: target, by: myName } })
      .eq("id", room.id);
  };

  // Accept the pending swap (only the target may do this). Reads all 4
  // player fields, swaps them, writes back atomically in one update.
  const acceptSwap = async () => {
    const sw = room.pending_swap;
    if (!sw) return;
    if (sw.to !== myPlayerNumber) return;
    const a = sw.from;
    const b = sw.to;
    const fields = ["name", "id", "ready"] as const;
    const updates: Record<string, unknown> = { pending_swap: null };
    for (const f of fields) {
      const ka = f === "id"
        ? (a === 1 ? "host_user_id" : a === 2 ? "joiner_user_id" : `player${a}_id`)
        : `player${a}_${f}`;
      const kb = f === "id"
        ? (b === 1 ? "host_user_id" : b === 2 ? "joiner_user_id" : `player${b}_id`)
        : `player${b}_${f}`;
      updates[ka] = (room as unknown as Record<string, unknown>)[kb];
      updates[kb] = (room as unknown as Record<string, unknown>)[ka];
    }
    await supabase.from("game_rooms").update(updates).eq("id", room.id);
  };

  const declineSwap = async () => {
    await supabase.from("game_rooms").update({ pending_swap: null }).eq("id", room.id);
  };

  const sw = room.pending_swap;
  const incomingSwap = sw && sw.to === myPlayerNumber;

  return (
    <div className="w-full max-w-md mx-auto z-10 space-y-3">
      <div className="pixel-border bg-white/90 rounded-lg p-4 space-y-3">
        <div className="text-center text-[10px] font-bold" style={{ color: "var(--pink-dark)" }}>
          ⚔️ Couple vs Couple
        </div>

        {moveError && (
          <div className="pixel-border-sm bg-coral/30 rounded p-2 text-[8px] text-center break-words">
            {moveError}
          </div>
        )}

        {incomingSwap && (
          <div className="pixel-border-sm bg-pink-light/60 rounded p-2 text-center text-[9px] space-y-1">
            <div>
              <b>{sw.by}</b> wants to swap slots with you.
            </div>
            <div className="flex gap-1 justify-center">
              <button
                onClick={acceptSwap}
                className="pixel-border-sm bg-pink text-white rounded px-3 py-1 text-[9px]"
              >
                Accept
              </button>
              <button
                onClick={declineSwap}
                className="pixel-border-sm bg-cream rounded px-3 py-1 text-[9px]"
              >
                Decline
              </button>
            </div>
          </div>
        )}
        {sw && sw.from === myPlayerNumber && (
          <div className="pixel-border-sm bg-cream rounded p-2 text-center text-[9px]">
            Waiting on P{sw.to} to confirm swap…{" "}
            <button onClick={declineSwap} className="underline opacity-70">
              cancel
            </button>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          {([1, 2, 3, 4] as PlayerSlot[]).map((n) => {
            const uid = slotUserIds[n - 1];
            const av = uid ? avatars[uid] : undefined;
            const name = slotName(n);
            const filled = name !== "—";
            const isMe = n === myPlayerNumber;
            // Empty slot: tap to move myself there. Occupied (not me):
            // tap to request a confirmed swap. My own slot: no action.
            const onClick = isMe
              ? undefined
              : filled
              ? () => requestSwap(n)
              : () => moveToEmptySlot(n);
            return (
              <button
                key={n}
                type="button"
                onClick={onClick}
                disabled={isMe}
                className={`pixel-border-sm rounded p-2 text-center text-[9px] flex flex-col items-center gap-1 ${
                  isMe ? "bg-pink-light/40 ring-2 ring-pink" : "bg-cream"
                } ${!isMe ? "hover:bg-pink-light/30 cursor-pointer" : "cursor-default"}`}
                title={
                  isMe
                    ? "You"
                    : filled
                    ? `Request swap with ${name}`
                    : "Move to this slot"
                }
              >
                <div className="opacity-50">{n <= 2 ? "Couple A" : "Couple B"} · P{n}</div>
                <div className="h-14 flex items-center justify-center">
                  {av ? (
                    <SpriteAvatar
                      gender={av.gender}
                      hairIdx={av.hair}
                      shirtIdx={av.shirt}
                      pantsIdx={av.pants}
                      hatIdx={av.hat}
                      scale={1.5}
                    />
                  ) : filled ? (
                    <span className="text-[18px] opacity-60">👤</span>
                  ) : (
                    <span className="text-[18px] opacity-30">＋</span>
                  )}
                </div>
                <div className="font-bold truncate w-full">{name}</div>
                <div className="text-[8px]">{slotReady(n) ? "✅ ready" : filled ? "…" : "open"}</div>
              </button>
            );
          })}
        </div>

        {/* Room code — short joinable handle. The full challenge URL
            still appears below for one-tap share, but a typed code is
            handy when sharing in person. */}
        <div className="pixel-border-sm bg-cream rounded p-2 text-center">
          <p className="text-[8px] opacity-60">ROOM CODE</p>
          <button
            onClick={() => navigator.clipboard?.writeText(room.room_code)}
            className="text-[18px] tracking-[0.3em] font-bold hover:opacity-70"
            style={{ color: "var(--pink-dark)" }}
            title="Tap to copy"
          >
            {room.room_code}
          </button>
        </div>

        {shareUrl && (
          <div className="text-center space-y-1">
            <p className="text-[8px] opacity-60">…or share the link</p>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(shareUrl);
              }}
              className="pixel-border-sm bg-cream rounded px-2 py-1 text-[9px] tracking-wide w-full truncate"
              title="Copy challenge link"
            >
              {shareUrl}
            </button>
          </div>
        )}

        {isHost && (
          <TopicPicker selected={topicsDraft} onChange={onTopicsChange} />
        )}

        <button
          onClick={toggleReady}
          className={`pixel-btn w-full py-2 text-[10px] rounded ${
            ready ? "bg-purple text-white" : "bg-pink text-white"
          }`}
        >
          {ready ? "Cancel ready" : `I'm ready, ${myName}!`}
        </button>
      </div>
    </div>
  );
}

function TopicPicker({ selected, onChange }: { selected: string[]; onChange: (next: string[]) => void }) {
  const toggle = (id: string) => {
    if (selected.includes(id)) onChange(selected.filter((s) => s !== id));
    else onChange([...selected, id]);
  };
  return (
    <div className="space-y-1">
      <div className="text-[8px] opacity-60 text-center">HOST PICKS TOPICS</div>
      <div className="grid grid-cols-2 gap-1">
        {topics.filter((t) => t.id !== "adult18").map((t) => (
          <button
            key={t.id}
            onClick={() => toggle(t.id)}
            className={`pixel-border-sm rounded py-1 text-[8px] ${
              selected.includes(t.id) ? "bg-pink text-white" : "bg-cream"
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function Podium({
  room,
  onLeave,
  user,
  myPlayerNumber,
}: {
  room: VersusRoom;
  onLeave: () => void;
  user: User | null;
  myPlayerNumber: PlayerSlot | null;
}) {
  const score = room.versus_score ?? { coupleA: 0, coupleB: 0 };
  const winner = score.coupleA > score.coupleB ? "A" : score.coupleB > score.coupleA ? "B" : "tie";
  const wroteRef = useRef(false);

  // Persist W/L on user_profiles + append to game_history so this
  // match shows up in the user's past-rooms record like classic games.
  // One-shot per user per finished room.
  useEffect(() => {
    if (wroteRef.current) return;
    if (!user || myPlayerNumber == null) return;
    wroteRef.current = true;
    sfx.tierUp();
    const myCouple: "A" | "B" = myPlayerNumber <= 2 ? "A" : "B";
    const won = winner !== "tie" && myCouple === winner;
    (async () => {
      // W/L (only bump when there's a decided winner — ties don't move
      // the record).
      if (winner !== "tie") {
        const { data } = await supabase
          .from("user_profiles")
          .select("versus_wins, versus_losses")
          .eq("user_id", user.id)
          .single();
        const w = (data?.versus_wins ?? 0) + (won ? 1 : 0);
        const l = (data?.versus_losses ?? 0) + (won ? 0 : 1);
        await supabase
          .from("user_profiles")
          .update({ versus_wins: w, versus_losses: l })
          .eq("user_id", user.id);
      }
      // History parity with classic: log the match so "past rooms" can
      // show versus outcomes too. final_score stores coupleA − coupleB
      // (positive = couple A won, negative = couple B won, 0 = tie).
      await supabase.from("game_history").insert({
        room_id: room.id,
        room_code: room.room_code,
        player1_name: `${room.player1_name ?? "?"} & ${room.player2_name ?? "?"}`,
        player2_name: `${room.player3_name ?? "?"} & ${room.player4_name ?? "?"}`,
        final_score: score.coupleA - score.coupleB,
        questions_count: TOTAL_ROUNDS,
      });
    })();
  }, [user, myPlayerNumber, winner, room.id, room.room_code, room.player1_name, room.player2_name, room.player3_name, room.player4_name, score.coupleA, score.coupleB]);

  return (
    <div className="w-full max-w-md mx-auto z-10 space-y-3 text-center">
      <div className="pixel-border bg-white/95 rounded-lg p-5 relative overflow-hidden">
        <Confetti active />
        <div className="text-[12px] font-bold mb-2" style={{ color: "var(--pink-dark)" }}>
          🏆 {winner === "tie" ? "It's a tie!" : winner === "A" ? "Couple A wins!" : "Couple B wins!"}
        </div>
        <div className="grid grid-cols-2 gap-3 my-4">
          <PodiumCol label={`${room.player1_name} & ${room.player2_name ?? "?"}`} score={score.coupleA} crown={winner === "A"} />
          <PodiumCol label={`${room.player3_name ?? "?"} & ${room.player4_name ?? "?"}`} score={score.coupleB} crown={winner === "B"} />
        </div>

        {/* Round-by-round ribbon — each cell is tinted for the winner
            and shows a "2×" badge on double-points rounds so you can
            see the match arc at a glance. */}
        <div className="pixel-border-sm bg-cream rounded p-2 mb-3">
          <div className="text-[8px] opacity-60 tracking-wide mb-1">ROUNDS</div>
          <div className="grid grid-cols-8 gap-0.5">
            {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => {
              const r = (room.versus_rounds ?? []).find((x) => x.questionIndex === i);
              const tint =
                r?.winner === "A" ? "bg-pink text-white"
                : r?.winner === "B" ? "bg-purple text-white"
                : r?.winner === "tie" ? "bg-gray-300"
                : "bg-white";
              return (
                <div key={i} className={`relative rounded pixel-border-sm ${tint} h-6 flex items-center justify-center text-[7px] tabular-nums`}>
                  {i + 1}
                  {DOUBLE_POINTS_ROUNDS.has(i) && (
                    <span className="absolute -top-1 -right-1 bg-coral text-white rounded-full w-3 h-3 flex items-center justify-center text-[6px]">
                      2
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <button
            onClick={async () => {
              // Rematch: reset scores and rounds, bounce back to customizing.
              await supabase
                .from("game_rooms")
                .update({
                  status: "customizing",
                  current_question: 0,
                  versus_score: { coupleA: 0, coupleB: 0 },
                  versus_rounds: [],
                  player1_ready: false,
                  player2_ready: false,
                  player3_ready: false,
                  player4_ready: false,
                })
                .eq("id", room.id);
            }}
            className="pixel-btn w-full py-2 text-[10px] bg-pink text-white rounded"
          >
            ↻ Rematch
          </button>
          <button
            onClick={onLeave}
            className="pixel-btn w-full py-2 text-[10px] bg-cream rounded"
          >
            Challenge a new couple
          </button>
        </div>
      </div>
    </div>
  );
}

function PodiumCol({ label, score, crown }: { label: string; score: number; crown: boolean }) {
  return (
    <div className={`pixel-border-sm rounded p-3 ${crown ? "bg-pink-light/50" : "bg-cream"}`}>
      <div className="text-[20px]">{crown ? "👑" : "🎖"}</div>
      <div className="text-[9px] truncate font-bold">{label}</div>
      <div className="text-[16px] tabular-nums" style={{ color: "var(--pink-dark)" }}>{score}</div>
    </div>
  );
}
