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
import ShareResultCard from "./ShareResultCard";
import ChallengeAnnouncement from "./challenges/ChallengeAnnouncement";
import ChallengeArena from "./challenges/ChallengeArena";
import {
  TOTAL_ROUNDS as CHALLENGE_TOTAL_ROUNDS,
  getRoundType,
  challengePoolIndex,
  pointsForRound,
  pickChallengePool,
  assignRoles,
  initialStateFor,
  getRoleForPlayer,
  ChallengeRoles,
  VersusChallengeType,
} from "@/lib/versusChallenges";
import sfx from "@/lib/sfx";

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
  // Avatar fields already stored on game_rooms (seeded from
  // user_profiles on join). Read directly for the room-corner render —
  // no new query needed.
  player1_gender?: "male" | "female" | null;
  player2_gender?: "male" | "female" | null;
  player3_gender?: "male" | "female" | null;
  player4_gender?: "male" | "female" | null;
  player1_hair?: number | null; player2_hair?: number | null; player3_hair?: number | null; player4_hair?: number | null;
  player1_shirt?: number | null; player2_shirt?: number | null; player3_shirt?: number | null; player4_shirt?: number | null;
  player1_pants?: number | null; player2_pants?: number | null; player3_pants?: number | null; player4_pants?: number | null;
  player1_hat?: number | null; player2_hat?: number | null; player3_hat?: number | null; player4_hat?: number | null;
  selected_topics?: string[];
  questions?: Question[];
  current_question?: number;
  versus_score?: { coupleA: number; coupleB: number };
  versus_rounds?: Array<{
    questionIndex: number;
    winner: "A" | "B" | "tie";
    matchesA: number;
    matchesB: number;
    // Phase 1 additions — optional so legacy rows without these stay valid.
    type?: "ab" | "challenge" | "finale";
    challengeType?: VersusChallengeType;
    challengeCompletedAt?: { A: string | null; B: string | null };
    challengeWinner?: "A" | "B" | "timeout";
  }>;
  round_phase?: "answering" | "voting" | "reveal" | "challenge" | "finale";
  round_started_at?: string | null;
  host_user_id?: string | null;
  joiner_user_id?: string | null;
  player3_id?: string | null;
  player4_id?: string | null;
  pending_swap?: { from: number; to: number; by: string } | null;
  // Phase 1 challenge columns (jsonb defaults on the DB side).
  challenge_pool?: VersusChallengeType[];
  challenge_state?: Record<string, unknown>;
  challenge_roles?: ChallengeRoles;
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

// Match structure — see src/lib/versusChallenges.ts for the round-type
// layout. 9 rounds total: 6 A/B + 2 challenges (rounds 4, 8) + 1 finale.
const TOTAL_ROUNDS = CHALLENGE_TOTAL_ROUNDS;
const ANSWER_TIMEOUT_MS = 7_000;
const CHALLENGE_TIMEOUT_MS = 60_000;
const COUNTDOWN_FROM = 3;
// Challenge splash shows for 3.5s before the challenge starts. Kept in
// sync with ChallengeAnnouncement's default.
const CHALLENGE_SPLASH_MS = 3500;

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
  // Visual polish state — all ephemeral, no DB side-effects.
  const [roundResult, setRoundResult] = useState<
    null | "match-A" | "miss-A" | "match-B" | "miss-B"
  >(null);
  const [scorePopSide, setScorePopSide] = useState<null | "A" | "B">(null);
  const [revealedB, setRevealedB] = useState(false);
  const [speechBubble, setSpeechBubble] = useState<null | { couple: "A" | "B"; text: string }>(null);
  // Ambient + burst particle layer. Each particle is a one-shot DOM
  // element keyed by id; they self-remove after their animation ends.
  const [particles, setParticles] = useState<
    Array<{ id: number; left: number; color: string; size: number; duration: number }>
  >([]);
  const particleIdRef = useRef(0);
  const spawnParticle = (left: number, color: string, size = 4, duration = 1.4) => {
    particleIdRef.current += 1;
    const id = particleIdRef.current;
    setParticles((prev) => [...prev, { id, left, color, size, duration }]);
    setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.id !== id));
    }, duration * 1000 + 100);
  };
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

  // Auto-recover if we landed in a playing round with no questions
  // loaded. Happens for legacy rooms (pre-9-round schema) or a rare
  // race where the initialRoom prop predates the game-start write.
  // Re-pull the full row once then let realtime take over.
  useEffect(() => {
    if (room.status !== "playing") return;
    if (room.questions && room.questions.length > 0) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("game_rooms")
        .select("*")
        .eq("id", room.id)
        .single();
      if (!cancelled && data) {
        setRoom((prev) => ({ ...prev, ...(data as Partial<VersusRoom>) }));
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.status, room.id, room.questions?.length]);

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

  // Reset my local answer draft each round. Keyed on the actual
  // question id (not current_question) so a restart mid-round — which
  // keeps current_question at 0 but regenerates questions — still
  // triggers the reset. Also clear any lingering reveal banner and
  // per-round polish state.
  const currentQId = room.questions?.[room.current_question ?? 0]?.id ?? -1;
  useEffect(() => {
    setMyAnswer(null);
    setRevealBanner(null);
    setRoundResult(null);
    setRevealedB(false);
    setSpeechBubble(null);
  }, [currentQId]);

  // Staggered reveal — Couple A's tiles show immediately when status
  // flips to "revealing"; Couple B's are held for 500ms so the match
  // outcome lands with a beat instead of all at once.
  useEffect(() => {
    if (room.status !== "revealing") {
      setRevealedB(false);
      return;
    }
    const t = setTimeout(() => setRevealedB(true), 500);
    return () => clearTimeout(t);
  }, [room.status, currentQId]);

  // Post-reveal visual beats (run client-side only — no DB writes).
  // Watches versus_rounds for a new log entry matching current qIdx
  // and fires: roundResult flash on rooms, score pop on winner, burst
  // particles, and a randomized speech bubble above the winning couple.
  const polishFiredForRef = useRef<number | null>(null);
  useEffect(() => {
    if (room.status !== "revealing") return;
    const lastRound = (room.versus_rounds ?? []).find((r) => r.questionIndex === (room.current_question ?? 0));
    if (!lastRound) return;
    if (polishFiredForRef.current === lastRound.questionIndex) return;
    polishFiredForRef.current = lastRound.questionIndex;

    // Couple-A room flash: match (both picked same) → green, else gray.
    // Same independently for Couple B.
    const aMatched = lastRound.matchesA > 0;
    const bMatched = lastRound.matchesB > 0;
    // Only fire the A-side flash after the A tiles have revealed (0ms),
    // and the B-side flash after the B tiles have revealed (500ms).
    setTimeout(() => setRoundResult(aMatched ? "match-A" : "miss-A"), 0);
    setTimeout(() => setRoundResult(bMatched ? "match-B" : "miss-B"), 500);
    // Clear after 600ms so the rooms return to resting state.
    setTimeout(() => setRoundResult(null), 1100);

    // Score-pop on the winning couple's number.
    if (lastRound.winner === "A" || lastRound.winner === "B") {
      setScorePopSide(lastRound.winner);
      setTimeout(() => setScorePopSide(null), 300);
    }

    // Burst particles (8 pixels from the winner's room corner).
    if (lastRound.winner !== "tie") {
      const leftZone = lastRound.winner === "A" ? () => Math.random() * 30 + 5 : () => Math.random() * 25 + 65;
      const color = lastRound.winner === "A" ? "#d4537e" : "#7f77dd";
      for (let i = 0; i < 8; i++) {
        setTimeout(() => spawnParticle(leftZone(), color, 6, 0.9), i * 50);
      }
    }

    // Speech bubble — winner's side celebrates, or the losing side
    // talks trash if they're down by 3+. Tie = no bubble.
    const scoreA = room.versus_score?.coupleA ?? 0;
    const scoreB = room.versus_score?.coupleB ?? 0;
    if (lastRound.winner === "A" || lastRound.winner === "B") {
      const winLines = [
        "WE READ MINDS!",
        "TOO EASY!",
        "PERFECT SYNC ✓",
        "UNSTOPPABLE!",
        "CALLED IT!",
        "THAT'S US! ♥",
      ];
      const comebackLines = [
        "NOT DONE YET!",
        "WATCH THE COMEBACK!",
        "OUR ROUND NEXT!",
        "WE'RE JUST WARMING UP",
      ];
      // Priority: if losing couple is down by 3+ pick from their side.
      const deficit = Math.abs(scoreA - scoreB);
      const leader: "A" | "B" = scoreA >= scoreB ? "A" : "B";
      const loser: "A" | "B" = leader === "A" ? "B" : "A";
      if (deficit >= 3) {
        const text = comebackLines[Math.floor(Math.random() * comebackLines.length)];
        setSpeechBubble({ couple: loser, text });
      } else {
        const text = winLines[Math.floor(Math.random() * winLines.length)];
        setSpeechBubble({ couple: lastRound.winner as "A" | "B", text });
      }
      setTimeout(() => setSpeechBubble(null), 2500);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.status, room.versus_rounds?.length, currentQId]);

  // Ambient particles — tiny drifts from the leading couple's side.
  // Fires every 1200ms while a match is in a playing/reveal state.
  useEffect(() => {
    if (room.status !== "playing" && room.status !== "revealing") return;
    const id = setInterval(() => {
      const scoreA = room.versus_score?.coupleA ?? 0;
      const scoreB = room.versus_score?.coupleB ?? 0;
      let left: number;
      let color: string;
      if (scoreA > scoreB) {
        left = Math.random() * 40;
        color = "#d4537e";
      } else if (scoreB > scoreA) {
        left = 60 + Math.random() * 40;
        color = "#7f77dd";
      } else {
        left = Math.random() * 100;
        color = "#d4537e";
      }
      spawnParticle(left, color);
    }, 1200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.status, room.versus_score?.coupleA, room.versus_score?.coupleB]);

  const allReady =
    !!room.player1_ready && !!room.player2_ready && !!room.player3_ready && !!room.player4_ready;
  const hasAllPlayers =
    !!room.player1_name && !!room.player2_name && !!room.player3_name && !!room.player4_name;

  // When everyone's customized + ready and we're still in customizing,
  // the host kicks off the synchronized countdown. Only the host writes
  // to avoid 4 concurrent updates racing.
  //
  // This is where the full 9-round match gets provisioned:
  //   - 6 A/B questions for rounds 1, 2, 3, 5, 6, 7 (plus the finale at
  //     position 8). Challenge rounds (indices 3 and 7) get placeholder
  //     Q entries so the questions array has a stable length of 9 —
  //     those slots are never read (ChallengeArena takes over).
  //   - challenge_pool: 2 distinct shipped challenge types
  //   - challenge_roles: sender/receiver per player per challenge round,
  //     flipped between round 4 and round 8
  //   - challenge_state: initial state for the round-4 challenge so the
  //     arena renders immediately when the round starts
  useEffect(() => {
    if (!isHost) return;
    if (room.status !== "customizing") return;
    if (!allReady || !hasAllPlayers) return;
    (async () => {
      const picked = topicsDraft.length ? topicsDraft : ["food", "lifestyle", "scenarios", "dreams"];
      // 10-round arc: 5 AB at even indices, 5 challenges at odd
      // indices. Use a placeholder Question at every challenge slot —
      // never rendered (getRoundType() returns "challenge"), but keeps
      // the array dense so questions[i] access stays safe.
      const abQuestions = getRandomQuestions(picked, 5, []);
      const placeholder: Question = abQuestions[0] ?? {
        id: -1,
        topic: "placeholder",
        question: "(challenge round)",
        optionA: "",
        optionB: "",
      };
      const questions10: Question[] = [
        abQuestions[0] ?? placeholder, // 0 AB
        placeholder,                    // 1 challenge[0]
        abQuestions[1] ?? placeholder, // 2 AB
        placeholder,                    // 3 challenge[1]
        abQuestions[2] ?? placeholder, // 4 AB
        placeholder,                    // 5 challenge[2]
        abQuestions[3] ?? placeholder, // 6 AB
        placeholder,                    // 7 challenge[3]
        abQuestions[4] ?? placeholder, // 8 AB
        placeholder,                    // 9 challenge[4]
      ];
      const pool = pickChallengePool();
      const roles = assignRoles(pool);
      await supabase
        .from("game_rooms")
        .update({
          status: "countdown",
          selected_topics: picked,
          questions: questions10,
          current_question: 0,
          round_phase: "answering",
          versus_score: { coupleA: 0, coupleB: 0 },
          versus_rounds: [],
          challenge_pool: pool,
          challenge_roles: roles,
          // Round 0 is AB, so no challenge state needed yet. The
          // advance-to-next-round effect seeds challenge_state when
          // we cross into each challenge round (1, 3, 5, 7, 9).
          challenge_state: {},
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

  // Submit my answer (or auto-submit null on timeout). Optimistically
  // updates local `answers` state so my tile flips to ✓ immediately
  // without waiting on realtime echo (some Supabase configs don't
  // echo the submitter's own writes reliably).
  const submitAnswer = async (choice: string | null) => {
    if (isSpectator || !currentQ || !myPlayerNumber) return;
    if (myAnswer != null) return;
    setMyAnswer(choice);
    setAnswers((prev) => {
      const filtered = prev.filter(
        (a) => !(a.question_id === currentQ.id && a.player_number === myPlayerNumber),
      );
      return [...filtered, { question_id: currentQ.id, player_number: myPlayerNumber, answer: choice }];
    });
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

  // 30-second auto-submit guard for my own answer. Anchored on
  // round_started_at so all clients agree on the deadline regardless
  // of when they joined. Skipped for challenge rounds — they have
  // their own completion mechanic + a separate 60s timeout effect.
  useEffect(() => {
    if (room.status !== "playing" || isSpectator || !currentQ) return;
    if (getRoundType(qIdx) === "challenge") return;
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
  }, [room.status, room.round_started_at, currentQ?.id, myAnswer, isSpectator, qIdx]);

  // Auto-ready bots whenever they're sitting unready — covers
  // rematch (which resets all ready flags), restart, or any other
  // state where the bot slot got de-readied. Host-only write to avoid
  // races between clients. Detection: name like "Bot N" + null id.
  useEffect(() => {
    if (!isHost) return;
    if (room.status !== "customizing") return;
    const updates: Record<string, unknown> = {};
    const slotInfo: Array<{
      n: 1 | 2 | 3 | 4;
      name: string | null | undefined;
      id: string | null | undefined;
      ready: boolean | undefined;
    }> = [
      { n: 1, name: room.player1_name, id: room.host_user_id, ready: room.player1_ready },
      { n: 2, name: room.player2_name, id: room.joiner_user_id, ready: room.player2_ready },
      { n: 3, name: room.player3_name, id: room.player3_id, ready: room.player3_ready },
      { n: 4, name: room.player4_name, id: room.player4_id, ready: room.player4_ready },
    ];
    for (const s of slotInfo) {
      const isBot = !!s.name && !s.id && /^Bot\s/i.test(s.name);
      if (isBot && !s.ready) {
        updates[`player${s.n}_ready`] = true;
      }
    }
    if (Object.keys(updates).length === 0) return;
    supabase.from("game_rooms").update(updates).eq("id", room.id).then();
  }, [
    isHost,
    room.status,
    room.id,
    room.player1_name, room.player2_name, room.player3_name, room.player4_name,
    room.host_user_id, room.joiner_user_id, room.player3_id, room.player4_id,
    room.player1_ready, room.player2_ready, room.player3_ready, room.player4_ready,
  ]);

  // ----- Bot brain (testing) -----
  // Detect bot slots (name like "Bot N" with a null id pointer) and
  // auto-submit a random A/B answer 800–1800ms after the round starts.
  // Only the host's client runs this — bots are placeholders, not
  // real clients, and we don't want each player firing duplicate bot
  // submissions. Idempotent via the answers upsert onConflict.
  useEffect(() => {
    if (!isHost) return;
    if (room.status !== "playing" || !currentQ) return;
    if (getRoundType(qIdx) === "challenge") return;
    const isBot = (n: 1 | 2 | 3 | 4): boolean => {
      const name =
        n === 1 ? room.player1_name
        : n === 2 ? room.player2_name
        : n === 3 ? room.player3_name
        : room.player4_name;
      const id =
        n === 1 ? room.host_user_id
        : n === 2 ? room.joiner_user_id
        : n === 3 ? room.player3_id
        : room.player4_id;
      return !!name && !id && /^Bot\s/i.test(name);
    };
    const botSlots = ([1, 2, 3, 4] as const).filter(isBot);
    if (botSlots.length === 0) return;
    const qId = currentQ.id;
    const timeouts: ReturnType<typeof setTimeout>[] = [];
    botSlots.forEach((slot) => {
      // Spread bot submissions over the first ~2s of the round so they
      // don't all fire on the same tick.
      const delay = 800 + Math.random() * 1000;
      const t = setTimeout(async () => {
        // Skip if a real submission already landed (unlikely for bots
        // but cheap safety).
        const { data: existing } = await supabase
          .from("answers")
          .select("player_number")
          .eq("room_id", room.id)
          .eq("question_id", qId)
          .eq("player_number", slot);
        if (existing && existing.length > 0) return;
        const choice = Math.random() < 0.5 ? "A" : "B";
        await supabase.from("answers").upsert(
          {
            room_id: room.id,
            question_id: qId,
            player_number: slot,
            answer: choice,
          },
          { onConflict: "room_id,question_id,player_number" },
        );
      }, delay);
      timeouts.push(t);
    });
    return () => {
      for (const t of timeouts) clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHost, room.status, currentQ?.id, qIdx, room.player1_name, room.player2_name, room.player3_name, room.player4_name]);

  // Blanket auto-submit for AFK players. Per-client effect above only
  // covers each client's own answer — if a player's tab is closed/
  // backgrounded the round would stall. This runs on every ONLINE
  // client after a 1s grace past the normal deadline: whoever's
  // awake reads the live answers table, then upserts null for any
  // slot still missing. Reading fresh from the DB at fire time (not
  // the stale closure-captured submittedSet) prevents overwriting a
  // legitimate late answer that landed while we were waiting.
  useEffect(() => {
    if (isSpectator) return;
    if (room.status !== "playing" || !currentQ) return;
    if (getRoundType(qIdx) === "challenge") return;
    if (allFour) return;
    const startedAtMs = room.round_started_at
      ? new Date(room.round_started_at).getTime()
      : Date.now();
    // 1s grace past ANSWER_TIMEOUT_MS so a client's own legitimate
    // submission (from the per-client effect) lands before we blanket.
    const deadline = startedAtMs + ANSWER_TIMEOUT_MS + 1000;
    const remaining = Math.max(0, deadline - Date.now());
    const qId = currentQ.id;
    const t = setTimeout(async () => {
      // Re-read answers table RIGHT NOW — closure-captured
      // submittedSet may be stale if someone submitted between
      // effect-run and this fire.
      const { data: fresh } = await supabase
        .from("answers")
        .select("player_number, answer")
        .eq("room_id", room.id)
        .eq("question_id", qId);
      const submittedNow = new Set<number>((fresh ?? []).map((r) => r.player_number as number));
      const missing: Array<1 | 2 | 3 | 4> = [];
      for (const n of [1, 2, 3, 4] as const) {
        if (!submittedNow.has(n)) missing.push(n);
      }
      if (missing.length === 0) return;
      await Promise.all(
        missing.map((pn) =>
          supabase.from("answers").upsert(
            {
              room_id: room.id,
              question_id: qId,
              player_number: pn,
              answer: null,
            },
            { onConflict: "room_id,question_id,player_number" },
          ),
        ),
      );
    }, remaining);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSpectator, room.status, room.round_started_at, currentQ?.id, allFour, qIdx]);

  // --- Round-type helpers (stable within a render) ---
  const roundType = getRoundType(qIdx);
  const isChallengeRound = roundType === "challenge";
  const isFinaleRound = roundType === "finale";

  // Once all 4 have answered (or timed out), advance AB/finale
  // rounds to reveal. Any online client can drive this — the
  // .eq("status", "playing") guard makes the update idempotent so
  // concurrent writes from multiple clients just no-op for all but
  // the first. Not host-only because a backgrounded host would
  // otherwise stall the round. Challenge rounds skip this effect —
  // they advance via the challenge-completion effect below.
  //
  // Stuck-detection: if allFour stays true and status stays "playing"
  // for >3s, retry the advance. Covers rare realtime gaps where the
  // first client's update landed on the DB but the echo back to us
  // never arrived, OR where our local answers state says allFour but
  // the DB query count disagrees (race around the blanket fresh-read).
  useEffect(() => {
    if (isSpectator) return;
    if (room.status !== "playing") return;
    if (isChallengeRound) return;
    if (!allFour) return;
    const fire = async (label: string) => {
      const { data, error } = await supabase
        .from("game_rooms")
        .update({ status: "revealing", round_phase: "reveal" })
        .eq("id", room.id)
        .eq("status", "playing")
        .select();
      console.log(`[versus] advance→reveal (${label}) rows=${data?.length ?? 0}`, error ?? "");
      // rows=0 means DB is already past "playing" — our local state
      // is stale. Force a re-fetch to catch up.
      if (!error && (data?.length ?? 0) === 0) {
        const { data: fresh } = await supabase
          .from("game_rooms")
          .select("*")
          .eq("id", room.id)
          .single();
        if (fresh) {
          console.log("[versus] re-fetched stale room, status=", (fresh as { status?: string }).status);
          setRoom((prev) => ({ ...prev, ...(fresh as Partial<VersusRoom>) }));
        }
      }
    };
    fire("immediate");
    const retry = setTimeout(() => fire("retry-3s"), 3000);
    return () => clearTimeout(retry);
  }, [isSpectator, allFour, room.status, room.id, isChallengeRound]);

  // Challenge-round completion: whichever couple wrote completed_X
  // first wins the round. Any online client detects this via realtime
  // updates to challenge_state, then writes scoring + transitions to
  // "revealing". Idempotent via the alreadyLogged + .eq status guards
  // so concurrent writes from multiple clients are safe.
  useEffect(() => {
    if (isSpectator) return;
    if (room.status !== "playing") return;
    if (!isChallengeRound) return;
    const cs = room.challenge_state ?? {};
    const completedA = (cs.completed_A as string | null) ?? null;
    const completedB = (cs.completed_B as string | null) ?? null;
    if (!completedA && !completedB) return;
    const alreadyLogged = (room.versus_rounds ?? []).some((r) => r.questionIndex === qIdx);
    if (alreadyLogged) return;

    // Winner: whoever completed first. If exactly one has completed
    // right now (the other may finish later for podium stats), they
    // win the round immediately.
    let winner: "A" | "B" | "tie";
    if (completedA && !completedB) winner = "A";
    else if (completedB && !completedA) winner = "B";
    else {
      const ta = Date.parse(completedA ?? "");
      const tb = Date.parse(completedB ?? "");
      winner = ta < tb ? "A" : tb < ta ? "B" : "tie";
    }
    const points = pointsForRound(qIdx);
    const score = room.versus_score ?? { coupleA: 0, coupleB: 0 };
    const nextScore = {
      coupleA: score.coupleA + (winner === "A" ? points : 0),
      coupleB: score.coupleB + (winner === "B" ? points : 0),
    };
    const poolIdx = challengePoolIndex(qIdx);
    const challengeType = poolIdx != null ? room.challenge_pool?.[poolIdx] : undefined;
    const nextRounds = [
      ...(room.versus_rounds ?? []),
      {
        questionIndex: qIdx,
        winner,
        matchesA: winner === "A" ? 1 : 0,
        matchesB: winner === "B" ? 1 : 0,
        type: "challenge" as const,
        challengeType,
        challengeCompletedAt: { A: completedA, B: completedB },
        challengeWinner: winner === "tie" ? ("timeout" as const) : winner,
      },
    ];
    // Idempotent + with re-fetch fallback. .eq("status","playing")
    // means concurrent writes from multiple online clients are safe;
    // if the DB already moved on but our local state is stuck, we
    // re-fetch once to catch up. Same pattern as AB advance.
    (async () => {
      const { data, error } = await supabase
        .from("game_rooms")
        .update({
          versus_score: nextScore,
          versus_rounds: nextRounds,
          status: "revealing",
          round_phase: "reveal",
        })
        .eq("id", room.id)
        .eq("status", "playing")
        .select();
      console.log(`[versus] challenge complete → reveal rows=${data?.length ?? 0}`, error ?? "");
      if (!error && (data?.length ?? 0) === 0) {
        // Local state thinks we're playing but DB advanced — re-fetch.
        const { data: fresh } = await supabase
          .from("game_rooms")
          .select("*")
          .eq("id", room.id)
          .single();
        if (fresh) setRoom((prev) => ({ ...prev, ...(fresh as Partial<VersusRoom>) }));
      }
    })();
  }, [isSpectator, isChallengeRound, room.status, room.challenge_state, qIdx, room.id, room.versus_rounds, room.versus_score, room.challenge_pool]);

  // Reveal: compute winner for AB + finale rounds, then host writes the
  // score + log. Challenge rounds are scored by the effect above.
  useEffect(() => {
    if (room.status !== "revealing") return;
    if (isChallengeRound) {
      // For challenge rounds, the banner winner is already in the
      // last versus_rounds entry (written by the effect above). Surface
      // it as revealBanner for UI + play a sound.
      const lastRound = (room.versus_rounds ?? []).find((r) => r.questionIndex === qIdx);
      if (lastRound) {
        setRevealBanner(lastRound.winner);
        const myCouple = myPlayerNumber != null && myPlayerNumber <= 2 ? "A" : "B";
        if (lastRound.winner === myCouple) sfx.tierUp();
        else if (lastRound.winner !== "tie") sfx.miss();
      }
      return;
    }
    if (!currentQ) return;
    const a1 = roundAnswers.get(1);
    const a2 = roundAnswers.get(2);
    const a3 = roundAnswers.get(3);
    const a4 = roundAnswers.get(4);
    const matchesA = a1 != null && a2 != null && a1 === a2 ? 1 : 0;
    const matchesB = a3 != null && a4 != null && a3 === a4 ? 1 : 0;
    const winner: "A" | "B" | "tie" = matchesA > matchesB ? "A" : matchesB > matchesA ? "B" : "tie";
    setRevealBanner(winner);

    // Audio — finale uses a distinct fanfare; regular rounds use
    // match/miss based on my couple's outcome.
    const myCouple = myPlayerNumber != null && myPlayerNumber <= 2 ? "A" : "B";
    const myMatches = myCouple === "A" ? matchesA : matchesB;
    if (isFinaleRound) {
      sfx.finale();
    } else if (myMatches > 0) {
      sfx.match();
    } else {
      sfx.miss();
    }

    // Any online client writes the round log — idempotent because of
    // the alreadyLogged guard below. Previously host-gated, which
    // caused silent correctness loss when the host's tab was
    // backgrounded (round advanced but versus_rounds stayed empty).
    if (isSpectator) return;
    const alreadyLogged = (room.versus_rounds ?? []).some((r) => r.questionIndex === qIdx);
    if (alreadyLogged) return;
    const points = pointsForRound(qIdx);
    const score = room.versus_score ?? { coupleA: 0, coupleB: 0 };
    const nextScore = {
      coupleA: score.coupleA + (winner === "A" ? points : 0),
      coupleB: score.coupleB + (winner === "B" ? points : 0),
    };
    const nextRounds = [
      ...(room.versus_rounds ?? []),
      {
        questionIndex: qIdx,
        winner,
        matchesA,
        matchesB,
        type: (isFinaleRound ? "finale" : "ab") as "ab" | "finale",
      },
    ];
    supabase
      .from("game_rooms")
      .update({ versus_score: nextScore, versus_rounds: nextRounds })
      .eq("id", room.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.status, currentQ?.id, isChallengeRound, isFinaleRound]);

  // After 5 seconds of reveal, host advances to next question or to
  // the finished podium.
  useEffect(() => {
    if (isSpectator) return;
    if (room.status !== "revealing") return;
    const t = setTimeout(async () => {
      const nextIdx = qIdx + 1;
      // Back-compat: legacy 8-round rooms have a shorter questions
      // array and no challenge_pool, so finish them at their original
      // boundary instead of trying to load questions[8].
      const legacyLen = room.questions?.length ?? TOTAL_ROUNDS;
      const finishAt = Math.min(legacyLen, TOTAL_ROUNDS);
      if (nextIdx >= finishAt) {
        // Versus rooms have no return-to-play surface — archive on
        // finish so they drop out of the active YOUR ROOMS list and
        // appear only under "View all" → Archived. Idempotent —
        // .eq("status","revealing") guard means concurrent writes
        // from multiple clients just no-op for all but the first.
        await supabase
          .from("game_rooms")
          .update({ status: "finished", archived: true })
          .eq("id", room.id)
          .eq("status", "revealing");
      } else {
        // Next-round seeding. If the upcoming round is a challenge,
        // initialize its challenge_state from the corresponding pool
        // slot. Hard mode kicks in for the LAST challenge round of
        // the match (highest pool index) so the climax is meaningful.
        // Otherwise reset challenge_state to {}.
        const nextType = getRoundType(nextIdx);
        const patch: Record<string, unknown> = {
          status: "playing",
          current_question: nextIdx,
          round_phase: nextType === "challenge" ? "challenge" : "answering",
          round_started_at: new Date().toISOString(),
        };
        if (nextType === "challenge") {
          const poolIdx = challengePoolIndex(nextIdx);
          const poolLen = room.challenge_pool?.length ?? 0;
          const type = poolIdx != null ? room.challenge_pool?.[poolIdx] : undefined;
          // Hard mode on the final challenge of the match.
          const hardMode = poolIdx != null && poolIdx === poolLen - 1;
          if (type) patch.challenge_state = initialStateFor(type, hardMode);
        } else {
          patch.challenge_state = {};
        }
        // Idempotent: only the first client to fire actually advances
        // current_question (via the .eq guard on the current index).
        await supabase
          .from("game_rooms")
          .update(patch)
          .eq("id", room.id)
          .eq("current_question", qIdx)
          .eq("status", "revealing");
        setRevealBanner(null);
      }
    }, 2000);
    return () => clearTimeout(t);
  }, [isSpectator, room.status, qIdx, room.id, room.challenge_pool]);

  // Challenge-round timeout: if neither couple completes within
  // CHALLENGE_TIMEOUT_MS, force-advance with a "timeout" winner.
  // Any online client fires this, guarded by alreadyLogged +
  // .eq("status","playing") so concurrent firings are idempotent.
  // Retries at T+65s + re-fetches room state in case the DB already
  // advanced but the realtime echo stalled on our tab.
  useEffect(() => {
    if (isSpectator) return;
    if (room.status !== "playing") return;
    if (!isChallengeRound) return;
    const startedAtMs = room.round_started_at ? new Date(room.round_started_at).getTime() : Date.now();
    const deadline = startedAtMs + CHALLENGE_TIMEOUT_MS;

    const fire = async (label: string) => {
      const alreadyLogged = (room.versus_rounds ?? []).some((r) => r.questionIndex === qIdx);
      if (alreadyLogged) return;
      const cs = room.challenge_state ?? {};
      const completedA = (cs.completed_A as string | null) ?? null;
      const completedB = (cs.completed_B as string | null) ?? null;
      if (completedA || completedB) return;
      const poolIdx = challengePoolIndex(qIdx);
      const challengeType = poolIdx != null ? room.challenge_pool?.[poolIdx] : undefined;
      const nextRounds = [
        ...(room.versus_rounds ?? []),
        {
          questionIndex: qIdx,
          winner: "tie" as const,
          matchesA: 0,
          matchesB: 0,
          type: "challenge" as const,
          challengeType,
          challengeCompletedAt: { A: null, B: null },
          challengeWinner: "timeout" as const,
        },
      ];
      const { data, error } = await supabase
        .from("game_rooms")
        .update({
          versus_rounds: nextRounds,
          status: "revealing",
          round_phase: "reveal",
        })
        .eq("id", room.id)
        .eq("status", "playing")
        .select();
      console.log(`[versus] challenge→timeout (${label}) rows=${data?.length ?? 0}`, error ?? "");
      if (!error && (data?.length ?? 0) === 0) {
        // DB already advanced — re-fetch to catch up.
        const { data: fresh } = await supabase
          .from("game_rooms")
          .select("*")
          .eq("id", room.id)
          .single();
        if (fresh) setRoom((prev) => ({ ...prev, ...(fresh as Partial<VersusRoom>) }));
      }
    };

    const t = setTimeout(() => fire("deadline"), Math.max(0, deadline - Date.now()));
    const retry = setTimeout(() => fire("retry-5s"), Math.max(0, deadline - Date.now()) + 5000);
    return () => {
      clearTimeout(t);
      clearTimeout(retry);
    };
  }, [isSpectator, room.status, isChallengeRound, room.round_started_at, qIdx, room.id, room.versus_rounds, room.challenge_pool, room.challenge_state]);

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

  // --- Splash: show the ChallengeAnnouncement overlay at z-60 on top
  // of the arena. It self-hides after CHALLENGE_SPLASH_MS using its own
  // internal ticker, so we don't gate the arena render on it — the
  // arena is always mounted beneath, ready to receive input the moment
  // the splash fades out. Anchored on round_started_at so all clients
  // sync.
  const needSplash =
    room.status === "playing" && (isChallengeRound || isFinaleRound);

  const myCoupleLetter: "A" | "B" | null =
    myPlayerNumber == null ? null : myPlayerNumber <= 2 ? "A" : "B";

  // Host-only "restart match" helper — re-seeds questions, challenge
  // pool + roles, initial challenge state, and resets scores. Used
  // both by the "missing questions" fallback card and a visible
  // testing chip below the game. Declared once so the two call sites
  // stay in sync.
  const restartMatch = async () => {
    const picked = (room.selected_topics?.length
      ? room.selected_topics
      : ["food", "lifestyle", "scenarios", "dreams"]) as string[];
    // 10-round arc: 5 AB at even indices, 5 challenges at odd
    // indices. Same shape as the initial game-start seeding.
    const abQuestions = getRandomQuestions(picked, 5, []);
    const placeholder: Question = abQuestions[0] ?? {
      id: -1,
      topic: "placeholder",
      question: "(challenge round)",
      optionA: "",
      optionB: "",
    };
    const questions10: Question[] = [
      abQuestions[0] ?? placeholder,
      placeholder,
      abQuestions[1] ?? placeholder,
      placeholder,
      abQuestions[2] ?? placeholder,
      placeholder,
      abQuestions[3] ?? placeholder,
      placeholder,
      abQuestions[4] ?? placeholder,
      placeholder,
    ];
    const pool = pickChallengePool();
    const roles = assignRoles(pool);
    await supabase
      .from("game_rooms")
      .update({
        status: "countdown",
        selected_topics: picked,
        questions: questions10,
        current_question: 0,
        round_phase: "answering",
        versus_score: { coupleA: 0, coupleB: 0 },
        versus_rounds: [],
        challenge_pool: pool,
        challenge_roles: roles,
        challenge_state: {},
        round_started_at: null,
      })
      .eq("id", room.id);
  };
  const activeChallengeType: VersusChallengeType | undefined =
    isChallengeRound && challengePoolIndex(qIdx) != null
      ? room.challenge_pool?.[challengePoolIndex(qIdx)!]
      : undefined;
  const myChallengeRole =
    isChallengeRound && myPlayerNumber != null && room.challenge_roles
      ? getRoleForPlayer(room.challenge_roles, challengePoolIndex(qIdx) ?? 0, myPlayerNumber)
      : "equal";

  // Playing or revealing — same scaffold, different center content.
  // Full-height flex column so the question card / challenge arena
  // can stretch to fill the screen below the header + room corners.
  return (
    <div className="w-full max-w-4xl mx-auto z-10 flex flex-col gap-3 relative" style={{ minHeight: "calc(100dvh - 100px)" }}>
      {/* Ambient particle layer — behind gameplay UI, pointer-events
          none. Particles drift up from the leading couple's side. */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none"
        style={{ zIndex: -1 }}
        aria-hidden
      >
        {particles.map((p) => (
          <span
            key={p.id}
            className="absolute"
            style={{
              left: `${p.left}%`,
              bottom: 0,
              width: p.size,
              height: p.size,
              background: p.color,
              opacity: 0.5,
              animation: `versusFloatUp ${p.duration}s ease-out forwards`,
            }}
          />
        ))}
      </div>

      {needSplash && (
        <ChallengeAnnouncement
          kind={isFinaleRound ? "finale" : "challenge"}
          challengeType={activeChallengeType}
          roundStartedAt={room.round_started_at}
          durationMs={CHALLENGE_SPLASH_MS}
        />
      )}

      <VersusHeader room={room} qIdx={qIdx} scorePopSide={scorePopSide} />

      <div className="grid grid-cols-2 gap-2 items-stretch">
        <CoupleRoomCorner
          label={`${room.player1_name} & ${room.player2_name ?? "?"}`}
          isMine={myPlayerNumber === 1 || myPlayerNumber === 2}
          submitted={[submittedSet.has(1), submittedSet.has(2)]}
          answers={[roundAnswers.get(1), roundAnswers.get(2)]}
          side="A"
          avatarP1={{
            gender: (room.player1_gender ?? "male") as "male" | "female",
            hair: room.player1_hair ?? 0,
            shirt: room.player1_shirt ?? 1,
            pants: room.player1_pants ?? 0,
            hat: room.player1_hat ?? -1,
          }}
          avatarP2={{
            gender: (room.player2_gender ?? "female") as "male" | "female",
            hair: room.player2_hair ?? 16,
            shirt: room.player2_shirt ?? 5,
            pants: room.player2_pants ?? 1,
            hat: room.player2_hat ?? -1,
          }}
          showAnswers={room.status === "revealing"}
          hideAnswers={isChallengeRound}
          roundResult={roundResult}
          speech={speechBubble?.couple === "A" ? speechBubble.text : null}
        />
        <CoupleRoomCorner
          label={`${room.player3_name ?? "?"} & ${room.player4_name ?? "?"}`}
          isMine={myPlayerNumber === 3 || myPlayerNumber === 4}
          submitted={[submittedSet.has(3), submittedSet.has(4)]}
          answers={[roundAnswers.get(3), roundAnswers.get(4)]}
          side="B"
          avatarP1={{
            gender: (room.player3_gender ?? "male") as "male" | "female",
            hair: room.player3_hair ?? 0,
            shirt: room.player3_shirt ?? 1,
            pants: room.player3_pants ?? 0,
            hat: room.player3_hat ?? -1,
          }}
          avatarP2={{
            gender: (room.player4_gender ?? "female") as "male" | "female",
            hair: room.player4_hair ?? 16,
            shirt: room.player4_shirt ?? 5,
            pants: room.player4_pants ?? 1,
            hat: room.player4_hat ?? -1,
          }}
          showAnswers={revealedB && room.status === "revealing"}
          hideAnswers={isChallengeRound}
          roundResult={roundResult}
          speech={speechBubble?.couple === "B" ? speechBubble.text : null}
        />
      </div>

      {/* Challenge round body — arena is always mounted during a
          challenge round. The splash overlays it at z-60 and fades
          itself out, leaving the arena already interactive underneath.
          Scoped to the current player's couple so the other couple's
          progress stays hidden. */}
      {isChallengeRound && activeChallengeType && myCoupleLetter && myPlayerNumber != null && (
        <div className="pixel-border bg-white/95 rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[9px] lg:text-[10px]">
            <span className="pixel-border-sm bg-challenge-gold rounded px-2 py-0.5" style={{ background: "#ef9f27", color: "#3a1f02" }}>
              ⚡ CHALLENGE · 2 PTS
            </span>
            <AnswerTimer roundStartedAt={room.round_started_at} timeoutMs={CHALLENGE_TIMEOUT_MS} />
          </div>
          <ChallengeArena
            type={activeChallengeType}
            roomId={room.id}
            myPlayerNumber={myPlayerNumber}
            myCouple={myCoupleLetter}
            myRole={myChallengeRole}
            challengeState={room.challenge_state ?? {}}
            hardMode={(challengePoolIndex(qIdx) ?? -1) === ((room.challenge_pool?.length ?? 0) - 1)}
            roundStartedAt={room.round_started_at}
          />
        </div>
      )}

      {/* A/B round body fallback — if currentQ is missing (the room
          predates the 9-round schema, or a previous game-start write
          failed mid-flight) show a recovery card. Host gets a
          "Restart match" action that re-seeds questions +
          challenge_pool + roles and bounces everyone back to the
          countdown. Non-hosts just see a message to wait. */}
      {!isChallengeRound && !currentQ && (
        <div className="pixel-border bg-white/95 rounded-lg p-4 text-center space-y-2 text-[10px]">
          <p className="font-bold" style={{ color: "var(--pink-dark)" }}>
            This match is missing its questions
          </p>
          <p className="opacity-70 text-[9px]">
            Round {qIdx + 1} of {TOTAL_ROUNDS}. The room was likely started
            on an older version. {isHost ? "Restart to re-seed." : "Waiting for the host to restart…"}
          </p>
          {isHost && (
            <button
              onClick={restartMatch}
              className="pixel-btn py-2 px-3 text-[10px] bg-pink text-white rounded"
            >
              ↻ Restart match
            </button>
          )}
        </div>
      )}

      {/* A/B round body — covers both regular and finale rounds, with
          finale using the same UI but a 3-pt scoring badge. The splash
          overlays it at z-60 for finale rounds. `key={currentQId}`
          remounts the card on each question change, triggering the
          slide-in + scan-line flash via CSS animations. */}
      {!isChallengeRound && currentQ && (
        <div
          key={currentQId}
          className="pixel-border bg-white/95 rounded-lg p-6 text-center space-y-4 relative overflow-hidden flex-1 flex flex-col justify-center"
          style={{ animation: "cardSlideIn 350ms cubic-bezier(.34,1.56,.64,1)", minHeight: 220 }}
        >
          {/* Scan-line flash — fires once on entrance, then fades out. */}
          <span
            aria-hidden
            className="absolute left-0 right-0 pointer-events-none"
            style={{
              height: 3,
              background: "rgba(212,83,126,0.35)",
              animation: "scanDown 400ms linear forwards",
            }}
          />
          <div className="flex items-start justify-between gap-2">
            <p className="flex-1 leading-relaxed" style={{ fontSize: 13 }}>
              {isFinaleRound && (
                <span className="pixel-border-sm rounded px-2 py-0.5 mr-2 inline-block" style={{ background: "#2d1a2e", color: "#ef9f27", fontSize: 9 }}>
                  👑 FINALE · 3 PTS
                </span>
              )}
              {fillOptionNames(currentQ.question, room.player1_name, room.player2_name)}
            </p>
            {room.status === "playing" && (
              <AnswerTimer roundStartedAt={room.round_started_at} />
            )}
          </div>
          {room.status === "playing" && myPlayerNumber && myAnswer == null && (
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => submitAnswer("A")}
                className="pixel-btn bg-pink text-white rounded flex items-center justify-center"
                style={{ minHeight: 64, fontSize: 11, padding: "12px 10px", lineHeight: 1.4 }}
              >
                <span style={{ fontSize: 16, marginRight: 6, fontWeight: 700 }}>A</span>
                <span>{fillOptionNames(currentQ.optionA, room.player1_name, room.player2_name)}</span>
              </button>
              <button
                onClick={() => submitAnswer("B")}
                className="pixel-btn bg-purple text-white rounded flex items-center justify-center"
                style={{ minHeight: 64, fontSize: 11, padding: "12px 10px", lineHeight: 1.4 }}
              >
                <span style={{ fontSize: 16, marginRight: 6, fontWeight: 700 }}>B</span>
                <span>{fillOptionNames(currentQ.optionB, room.player1_name, room.player2_name)}</span>
              </button>
            </div>
          )}
          {room.status === "playing" && myAnswer != null && !allFour && (
            <WaitingForOthers room={room} submittedSet={submittedSet} />
          )}
        </div>
      )}

      {room.status === "revealing" && revealBanner && (
        <RevealBanner winner={revealBanner} score={room.versus_score} roundType={roundType} />
      )}

      <ReactionBar
        roomId={room.id}
        userId={user?.id ?? null}
        myName={myName}
        asPlayer
        side={
          myCoupleLetter === "A" ? "left"
          : myCoupleLetter === "B" ? "right"
          : "center"
        }
      />

      {/* Dev / testing chip — visible to the host only. Jumps the
          match back to countdown with a fresh question pool so we can
          iterate through the 9-round flow without waiting. Hidden for
          non-hosts to avoid accidental resets during real play. */}
      {isHost && (
        <div className="flex justify-center pt-1">
          <button
            onClick={() => {
              if (!window.confirm("Restart the match? All scores will reset.")) return;
              restartMatch();
            }}
            className="pixel-border-sm bg-white/70 rounded px-2 py-1 text-[8px] opacity-60 hover:opacity-100"
            title="Host-only testing shortcut"
          >
            🛠 restart match
          </button>
        </div>
      )}
    </div>
  );
}

// ---------- Subcomponents ----------

function VersusHeader({
  room,
  qIdx,
  scorePopSide,
}: {
  room: VersusRoom;
  qIdx: number;
  scorePopSide: null | "A" | "B";
}) {
  const score = room.versus_score ?? { coupleA: 0, coupleB: 0 };
  const roundType = getRoundType(qIdx);
  const points = pointsForRound(qIdx);
  const MAX_PTS = 13;
  // Cap each name in a couple-label to 8 chars so the scoreboard
  // stays readable even for users with long display names.
  const trim8 = (s: string) => (s.length <= 8 ? s : s.slice(0, 8));
  const nameA = `${trim8(room.player1_name ?? "?")} & ${trim8(room.player2_name ?? "?")}`;
  const nameB = `${trim8(room.player3_name ?? "?")} & ${trim8(room.player4_name ?? "?")}`;
  const pctA = Math.min(100, (score.coupleA / MAX_PTS) * 100);
  const pctB = Math.min(100, (score.coupleB / MAX_PTS) * 100);
  // Normalize so the tug bar's two sides together total 100% (not
  // additive — they represent relative tug). scoreA / (scoreA+scoreB)
  // with a min of 10/90 so one team's slice is always visible.
  const total = Math.max(1, score.coupleA + score.coupleB);
  const rawTug = (score.coupleA / total) * 100;
  const tugA = Math.min(90, Math.max(10, rawTug));
  const maxed = score.coupleA >= MAX_PTS || score.coupleB >= MAX_PTS;
  const maxedWinner = score.coupleA >= MAX_PTS ? "A" : score.coupleB >= MAX_PTS ? "B" : null;
  const borderColor = maxed
    ? maxedWinner === "A"
      ? "#993556"
      : "#534ab7"
    : "#4a3548";

  return (
    <div className="pixel-border-sm bg-white/90 rounded px-3 py-2 space-y-1.5">
      {/* Top row: badge for round type + round number */}
      <div className="flex items-center justify-between text-[8px] tracking-wider">
        <span className="opacity-50 uppercase">Q {qIdx + 1}/{TOTAL_ROUNDS}</span>
        {roundType === "challenge" && (
          <span
            className="pixel-border-sm rounded px-1.5 py-0.5 animate-pulse"
            style={{ background: "#ef9f27", color: "#3a1f02" }}
          >
            ⚡ {points} PTS
          </span>
        )}
        {roundType === "finale" && (
          <span
            className="pixel-border-sm rounded px-1.5 py-0.5 animate-pulse"
            style={{ background: "#2d1a2e", color: "#ef9f27" }}
          >
            👑 FINALE · {points} PTS
          </span>
        )}
      </div>

      {/* Tug-of-war row: name | score | bar | score | name */}
      <div className="flex items-center gap-2">
        <span
          className="truncate tracking-wide"
          style={{ fontSize: 8, color: "#d4537e", maxWidth: 110, fontWeight: 700 }}
        >
          {nameA}
        </span>
        <span
          className="tabular-nums font-bold"
          style={{
            color: "#d4537e",
            fontSize: 20,
            minWidth: 28,
            textAlign: "center",
            display: "inline-block",
            animation: scorePopSide === "A" ? "scorePop 300ms ease-out" : undefined,
          }}
        >
          {score.coupleA}
        </span>
        {/* Tug bar */}
        <div
          className="flex-1 flex overflow-hidden"
          style={{
            height: 12,
            border: `2px solid ${borderColor}`,
            borderRadius: 2,
            minWidth: 40,
            transition: "border-color 400ms ease-out",
          }}
          aria-label={`Score bar ${score.coupleA} to ${score.coupleB}`}
        >
          <div
            style={{
              width: `${tugA}%`,
              background: "#d4537e",
              transition: "width 1s cubic-bezier(.34,1.56,.64,1)",
            }}
          />
          <div
            style={{
              width: `${100 - tugA}%`,
              background: "#7f77dd",
              transition: "width 1s cubic-bezier(.34,1.56,.64,1)",
            }}
          />
        </div>
        <span
          className="tabular-nums font-bold"
          style={{
            color: "#7f77dd",
            fontSize: 20,
            minWidth: 28,
            textAlign: "center",
            display: "inline-block",
            animation: scorePopSide === "B" ? "scorePop 300ms ease-out" : undefined,
          }}
        >
          {score.coupleB}
        </span>
        <span
          className="truncate tracking-wide text-right"
          style={{ fontSize: 8, color: "#7f77dd", maxWidth: 110, fontWeight: 700 }}
        >
          {nameB}
        </span>
      </div>
      {/* Round dot ribbon — 9 cells. AB rounds are small circles
          colored by winner; challenge rounds are gold squares with
          ⚡; finale is a big lavender square with ♛ on completion.
          The currently active round gets a pulsing gold outline. */}
      <div className="flex items-center justify-center gap-1.5 pt-0.5">
        {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => {
          const rt = getRoundType(i);
          const r = (room.versus_rounds ?? []).find((x) => x.questionIndex === i);
          const isCurrent = i === qIdx;
          const outline = isCurrent
            ? { outline: "2px solid #ef9f27", outlineOffset: 2, animation: "dotPulse 1.2s ease-in-out infinite" }
            : {};
          if (rt === "finale") {
            const done = r != null;
            return (
              <span
                key={i}
                className="inline-flex items-center justify-center tabular-nums"
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 2,
                  background: done ? "#c8a2e8" : "#2d1a2e",
                  border: done ? "2px solid #7f77dd" : undefined,
                  color: done ? "#2d1a2e" : "#c8a2e8",
                  fontSize: done ? 10 : 9,
                  ...outline,
                }}
                title="Finale"
              >
                {done ? "♛" : "?"}
              </span>
            );
          }
          if (rt === "challenge") {
            const done = r != null;
            return (
              <span
                key={i}
                className="inline-flex items-center justify-center"
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 2,
                  // Gold even when upcoming — players should recognize
                  // special rounds BEFORE they arrive. Done uses a
                  // deeper gold so completed ones still read as "past."
                  background: done ? "#c67f13" : "#ef9f27",
                  border: "1.5px solid #633806",
                  fontSize: 7,
                  color: done ? "#fde6bf" : "#3d2118",
                  ...outline,
                }}
                title="Challenge"
              >
                ⚡
              </span>
            );
          }
          // AB round
          const bg = r?.winner === "A" ? "#d4537e"
            : r?.winner === "B" ? "#7f77dd"
            : r?.winner === "tie" ? "#5f5e5a"
            : "#3d2440";
          const border = r?.winner === "A" ? "1.5px solid #993556"
            : r?.winner === "B" ? "1.5px solid #534ab7"
            : r?.winner === "tie" ? "1.5px solid #444"
            : "1.5px solid rgba(255,255,255,0.15)";
          return (
            <span
              key={i}
              className="inline-block"
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: bg,
                border,
                ...outline,
              }}
              title={`Round ${i + 1}`}
            />
          );
        })}
      </div>
      {/* Marginal: suppress unused-var warning */}
      <span style={{ display: "none" }}>{pctA}{pctB}</span>
    </div>
  );
}

// --- New polished room-corner component. Combines the room scene
// (wall + floor + avatars + window), the couple name label, status
// dots, staggered answer tiles, match/miss avatar badges, and a
// speech bubble overlay. See Changes 1, 4, and 8 in the spec.
interface AvatarSeed {
  gender: "male" | "female";
  hair: number;
  shirt: number;
  pants: number;
  hat: number;
}
function CoupleRoomCorner({
  label,
  isMine,
  submitted,
  answers,
  side,
  avatarP1,
  avatarP2,
  showAnswers,
  hideAnswers,
  roundResult,
  speech,
}: {
  label: string;
  isMine: boolean;
  submitted: [boolean, boolean];
  answers: [string | null | undefined, string | null | undefined];
  side: "A" | "B";
  avatarP1: AvatarSeed;
  avatarP2: AvatarSeed;
  // True once it's this couple's turn to reveal (A: immediately on
  // revealing status, B: after 500ms).
  showAnswers: boolean;
  hideAnswers?: boolean;
  // "match-A" | "miss-A" | "match-B" | "miss-B" | null — drives the
  // room flash + avatar bounce/shake.
  roundResult: null | "match-A" | "miss-A" | "match-B" | "miss-B";
  // Speech bubble for this side if set.
  speech: string | null;
}) {
  const isA = side === "A";
  const wallColor = isA ? "#ffd6e7" : "#dcc8f8";
  const floorColor = isA ? "#c8845a" : "#8b6e9a";
  const lightColor = isA ? "#fff0f5" : "#f5f0ff";
  const midColor = isA ? "#d4537e" : "#7f77dd";
  const darkColor = isA ? "#993556" : "#534ab7";

  const myResult = roundResult === `match-${side}` ? "match"
    : roundResult === `miss-${side}` ? "miss"
    : null;

  // Room flash CSS variable carries the resting bg so the keyframe
  // knows what to return to. Apply the flash via animation only.
  const flashAnim = myResult === "match" ? "roomFlashGreen 600ms ease-out"
    : myResult === "miss" ? "roomFlashGray 600ms ease-out"
    : undefined;

  const avatarAnim = myResult === "match" ? "avatarBounce 500ms ease-out"
    : myResult === "miss" ? "avatarShake 240ms ease-in-out 3"
    : undefined;

  // Smart-truncate the couple label so a giant username like
  // "contactjackhoang" doesn't clip to "contactjack…" and kill the
  // personal feel. Split on "&", trim each side to 8 chars max.
  const shortLabel = (() => {
    const parts = label.split("&").map((s) => s.trim());
    if (parts.length === 2) {
      const trim8 = (s: string) => (s.length <= 8 ? s : s.slice(0, 8).trim());
      return `${trim8(parts[0])} & ${trim8(parts[1])}`;
    }
    return label.length <= 20 ? label : label.slice(0, 19) + "…";
  })();

  // Answer letter for each player's avatar badge: unsubmitted = no
  // badge, submitted but pre-reveal = "?", revealed = actual A/B, null
  // revealed = "–" (auto-submitted / timeout). Suppressed entirely on
  // challenge rounds — those use challenge_state for progress, not the
  // answers table, and the placeholder question id collides with the
  // round-1 id so stale answers could leak a misleading badge.
  const letterForSlot = (i: 0 | 1): string | null => {
    if (hideAnswers) return null;
    if (!submitted[i]) return null;
    if (!showAnswers) return "?";
    const a = answers[i];
    return a == null ? "–" : a;
  };

  return (
    <div className="relative h-full">
      {/* Speech bubble — absolutely positioned above the panel. */}
      {speech && (
        <div
          className="absolute left-1/2 -translate-x-1/2 -top-8 z-10 pointer-events-none whitespace-nowrap"
          style={{
            background: "#fff",
            border: `2px solid ${midColor}`,
            borderRadius: "6px 6px 6px 2px",
            padding: "4px 10px",
            fontSize: "8px",
            color: darkColor,
            animation: "versusPopIn 200ms ease-out",
          }}
        >
          {speech}
        </div>
      )}

      <div
        className={`relative overflow-hidden ${isMine ? "ring-2 ring-offset-1" : ""} h-full flex flex-col`}
        style={
          {
            background: lightColor,
            borderLeft: isA ? `4px solid ${midColor}` : undefined,
            borderRight: !isA ? `4px solid ${midColor}` : undefined,
            borderBottom: `3px solid ${midColor}`,
            animation: flashAnim,
            minHeight: 180,
            ["--room-bg" as string]: lightColor,
          } as React.CSSProperties
        }
      >
        {/* Room scene — flex-1 so it takes all available height, with
            a minimum so the scene always feels roomy. Wall + floor
            layered; avatars parked on the floor line. */}
        <div className="relative flex-1" style={{ minHeight: 140 }}>
          {/* Wall — ~70% of the scene */}
          <div
            className="absolute inset-x-0 top-0"
            style={{ height: "70%", background: wallColor }}
          >
            {/* Pixel window — top-left, bigger now that we have room */}
            <div
              className="absolute"
              style={{
                top: 8,
                left: 10,
                width: 24,
                height: 18,
                border: "2px solid rgba(255,255,255,0.5)",
                background: "rgba(180,230,255,0.35)",
              }}
            >
              {/* Window muntin cross */}
              <span
                className="absolute left-1/2 top-0 bottom-0"
                style={{ width: 1, background: "rgba(255,255,255,0.5)", transform: "translateX(-50%)" }}
              />
              <span
                className="absolute top-1/2 left-0 right-0"
                style={{ height: 1, background: "rgba(255,255,255,0.5)", transform: "translateY(-50%)" }}
              />
            </div>

            {/* Wall pixel decoration — small heart (A) or star (B)
                on the right side. Cheap scene depth. */}
            <div
              className="absolute"
              style={{
                top: 10,
                right: 14,
                width: 10,
                height: 10,
                color: isA ? "#d4537e" : "#7f77dd",
                fontSize: 10,
                lineHeight: 1,
              }}
            >
              {isA ? "♥" : "♛"}
            </div>
          </div>

          {/* Floor — ~30% */}
          <div
            className="absolute inset-x-0 bottom-0"
            style={{ height: "30%", background: floorColor }}
          />

          {/* Floor furniture — tiny pixel plant on the left, small
              desk / box on the right. Pure CSS, no sprite needed. */}
          {/* Plant (left) */}
          <div
            className="absolute"
            style={{ bottom: 2, left: 10 }}
            aria-hidden
          >
            {/* Pot */}
            <div style={{ width: 10, height: 6, background: "#8a5a3a", border: "1px solid #3d2414" }} />
            {/* Leaves */}
            <div
              style={{
                position: "absolute",
                bottom: 6,
                left: -1,
                width: 12,
                height: 8,
                background: "#5aa85a",
                borderRadius: "50% 50% 0 0",
                border: "1px solid #2f5d2f",
              }}
            />
          </div>

          {/* Desk/crate (right) */}
          <div
            className="absolute"
            style={{ bottom: 2, right: 10 }}
            aria-hidden
          >
            <div
              style={{
                width: 18,
                height: 12,
                background: isA ? "#b06a41" : "#5f4e70",
                border: `1px solid ${isA ? "#4a2810" : "#2d2140"}`,
              }}
            >
              {/* Top surface highlight */}
              <div
                style={{
                  height: 2,
                  background: isA ? "#d88a5f" : "#7d6a8e",
                  marginTop: 1,
                }}
              />
            </div>
          </div>

          {/* Avatars — centered on the floor line, taller panel means
              they sit proportionally further down. */}
          <div
            className="absolute flex items-end justify-center"
            style={{ bottom: 10, left: 0, right: 0, gap: 36 }}
          >
            {[0, 1].map((idx) => {
              const seed = idx === 0 ? avatarP1 : avatarP2;
              const letter = letterForSlot(idx as 0 | 1);
              const letterBg = !showAnswers
                ? "#9b3a6a"
                : letter === "–"
                ? "#b4b2a9"
                : letter === answers[idx === 0 ? 1 : 0]
                ? "#1d9e75"
                : midColor;
              return (
                <div
                  key={idx}
                  className="relative"
                  style={{
                    animation: avatarAnim ?? "bob 2s ease-in-out infinite",
                    animationDelay: avatarAnim || idx === 0 ? undefined : "0.3s",
                  }}
                >
                  <SpriteAvatar
                    gender={seed.gender}
                    hairIdx={seed.hair}
                    shirtIdx={seed.shirt}
                    pantsIdx={seed.pants}
                    hatIdx={seed.hat}
                    scale={1.5}
                  />
                  {/* Answer-letter badge — replaces the old separate
                      answer tile strip. Shows "?" when submitted but
                      pre-reveal, "A"/"B" on reveal, "–" for timeout. */}
                  {letter != null && (
                    <span
                      className="absolute flex items-center justify-center font-bold"
                      style={{
                        top: -8,
                        right: -6,
                        width: 18,
                        height: 18,
                        borderRadius: "50%",
                        background: letterBg,
                        color: "#fff",
                        fontSize: 10,
                        border: "2px solid #fff",
                        boxShadow: "0 0 0 1px #4a3548",
                        animation: "versusPopIn 200ms ease-out",
                      }}
                    >
                      {letter}
                    </span>
                  )}
                  {/* Match / miss badge fires on reveal in addition
                      to the letter. Placed bottom-right so they don't
                      collide. */}
                  {myResult && showAnswers && (
                    <span
                      className="absolute flex items-center justify-center rounded-full"
                      style={{
                        bottom: -4,
                        right: -4,
                        width: 14,
                        height: 14,
                        background: myResult === "match" ? "#1d9e75" : "#b4b2a9",
                        color: "#fff",
                        fontSize: 9,
                        border: myResult === "match" ? "1px solid #0f6e56" : "1px solid #6e6d6a",
                        animation: "versusPopIn 200ms ease-out",
                      }}
                    >
                      {myResult === "match" ? "✓" : "✗"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Challenge indicator — shown instead of answer badges when
              the round is a challenge (avatars still visible in scene). */}
          {hideAnswers && (
            <div
              className="absolute left-1/2 -translate-x-1/2"
              style={{
                top: 8,
                background: "#ef9f27",
                color: "#3a1f02",
                fontSize: 7,
                padding: "2px 6px",
                border: "1px solid #633806",
                borderRadius: 2,
              }}
            >
              ⚡ SOLVING
            </div>
          )}
        </div>

        {/* Name strip — at the bottom under the floor, 18px */}
        <div
          className="flex items-center justify-center"
          style={{ height: 18, background: darkColor, color: "#fff" }}
        >
          <span
            className="truncate font-bold tracking-wide"
            style={{ fontSize: 8, maxWidth: "95%" }}
          >
            {shortLabel}
          </span>
        </div>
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
  hideAnswers,
}: {
  label: string;
  isMine: boolean;
  submitted: [boolean, boolean];
  revealed: boolean;
  answers: [string | null | undefined, string | null | undefined];
  color: "pink" | "purple";
  // Challenge rounds don't have submitted A/B answers — render a
  // compact "⚡ solving" tag instead of the 2 answer tiles.
  hideAnswers?: boolean;
}) {
  const tint = color === "pink" ? "border-pink" : "border-purple";
  const bg = color === "pink" ? "bg-pink-light/30" : "bg-purple/10";
  return (
    <div className={`pixel-border-sm rounded p-2 ${tint} ${bg} ${isMine ? "ring-2 ring-offset-1" : ""}`}>
      <div className="text-[9px] lg:text-[10px] font-bold text-center truncate">{label}</div>
      {hideAnswers ? (
        <div className="mt-2 text-center text-[9px] opacity-70">⚡ solving…</div>
      ) : (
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
      )}
    </div>
  );
}

// Small shared timer chip for the answering phase. Re-renders every
// 250ms; anchor timestamp comes from the room (so clients agree on
// the deadline regardless of when they subscribed).
function AnswerTimer({
  roundStartedAt,
  timeoutMs = ANSWER_TIMEOUT_MS,
}: {
  roundStartedAt: string | null | undefined;
  timeoutMs?: number;
}) {
  const startedAtMs = roundStartedAt ? new Date(roundStartedAt).getTime() : Date.now();
  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  const remaining = Math.max(0, Math.ceil((startedAtMs + timeoutMs - nowMs) / 1000));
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
  // Timer chip removed — the question-card header already shows one.
  // Kept as a label-only indicator of who we're still waiting on.
  const missing: string[] = [];
  if (!submittedSet.has(1) && room.player1_name) missing.push(room.player1_name);
  if (!submittedSet.has(2) && room.player2_name) missing.push(room.player2_name);
  if (!submittedSet.has(3) && room.player3_name) missing.push(room.player3_name);
  if (!submittedSet.has(4) && room.player4_name) missing.push(room.player4_name);
  return (
    <p className="text-[9px] opacity-70">
      Waiting for <b>{missing.join(", ") || "others"}</b>…
    </p>
  );
}

function RevealBanner({
  winner,
  score,
  roundType,
}: {
  winner: "A" | "B" | "tie";
  score?: { coupleA: number; coupleB: number };
  roundType?: "ab" | "challenge" | "finale";
}) {
  let label: string;
  let bg = "#fef1f5";
  let fg = "var(--pink-dark)";
  if (winner === "tie") {
    label = roundType === "challenge" ? "Neither solved it — 0 points" : "Tied round!";
  } else if (roundType === "finale") {
    label = winner === "A" ? "👑 COUPLE A TAKES THE FINALE! +3" : "👑 COUPLE B TAKES THE FINALE! +3";
    bg = "#2d1a2e";
    fg = "#ef9f27";
  } else if (roundType === "challenge") {
    label = winner === "A" ? "⚡ COUPLE A SOLVED IT! +2" : "⚡ COUPLE B SOLVED IT! +2";
    bg = "#faeeda";
    fg = "#633806";
  } else {
    label = winner === "A" ? "Couple A wins the round!" : "Couple B wins the round!";
  }
  return (
    <div
      className="pixel-border rounded p-3 text-center text-[11px] relative overflow-hidden"
      style={{ background: bg, color: fg }}
    >
      {winner !== "tie" && <Confetti active />}
      <div className="font-bold">{label}</div>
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

  // --- Bot fill (host-only testing affordance) ---
  // Drops a fake player into an empty slot: name "Bot N", null user
  // id (so we can detect it client-side as a bot), ready = true. The
  // host's client picks up the bot and auto-answers for it during
  // AB / finale rounds via a separate effect in the parent.
  const fillBot = async (target: PlayerSlot) => {
    const updates: Record<string, unknown> = {
      [`player${target}_name`]: `Bot ${target}`,
      [`player${target}_ready`]: true,
    };
    // Slot 1 = host, 2 = joiner, 3+4 = challenge link joiners.
    // Ensure the id pointer is null so the bot brain can find it.
    if (target === 1) updates.host_user_id = null;
    if (target === 2) updates.joiner_user_id = null;
    if (target === 3) updates.player3_id = null;
    if (target === 4) updates.player4_id = null;
    await supabase.from("game_rooms").update(updates).eq("id", room.id);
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
                className={`pixel-border-sm rounded p-2 text-center text-[9px] flex flex-col items-center gap-1 relative ${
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
                {/* Host-only "+ bot" affordance on empty slots — small
                    chip in the top-right of the tile. Clicking it
                    stops the parent click (which would move me) and
                    instead drops a Bot into the slot for solo testing. */}
                {isHost && !filled && !isMe && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      fillBot(n);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.stopPropagation();
                        fillBot(n);
                      }
                    }}
                    className="absolute top-1 right-1 px-1 rounded pixel-border-sm bg-purple text-white"
                    style={{ fontSize: 7, lineHeight: 1, padding: "2px 4px" }}
                    title="Fill with bot for testing"
                  >
                    + bot
                  </span>
                )}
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
                    // Guest / unknown profile — render the default
                    // male starter avatar for every slot.
                    <SpriteAvatar
                      gender="male"
                      hairIdx={0}
                      shirtIdx={1}
                      pantsIdx={0}
                      hatIdx={-1}
                      scale={1.5}
                    />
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

        {/* Round-by-round ribbon — 9 cells. Regular rounds tint by
            winning couple. Challenge cells use gold; finale is dark.
            The winner letter (A/B) overlays non-AB cells so the match
            arc is readable at a glance even on special rounds. */}
        <div className="pixel-border-sm bg-cream rounded p-2 mb-3">
          <div className="text-[8px] opacity-60 tracking-wide mb-1">ROUNDS</div>
          <div className="grid grid-cols-9 gap-0.5">
            {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => {
              const r = (room.versus_rounds ?? []).find((x) => x.questionIndex === i);
              const rt = getRoundType(i);
              // Base tint by winner, overridden for challenge + finale.
              let bg = "";
              let fg = "";
              let label: string = String(i + 1);
              if (rt === "challenge") {
                bg = r?.winner === "A" ? "#d4537e" : r?.winner === "B" ? "#7f77dd" : "#ef9f27";
                fg = "#fff";
                label = "⚡";
              } else if (rt === "finale") {
                bg = "#2d1a2e";
                fg = "#ef9f27";
                label = r?.winner === "A" ? "A" : r?.winner === "B" ? "B" : "👑";
              } else {
                bg = r?.winner === "A" ? "#d4537e" : r?.winner === "B" ? "#7f77dd" : r?.winner === "tie" ? "#d1d5db" : "#fff";
                fg = r?.winner ? "#fff" : "#4a3548";
              }
              return (
                <div
                  key={i}
                  className="relative rounded pixel-border-sm h-7 flex items-center justify-center text-[8px] font-bold tabular-nums"
                  style={{ background: bg, color: fg }}
                  title={rt === "challenge" ? "Challenge" : rt === "finale" ? "Finale" : `Round ${i + 1}`}
                >
                  {label}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <ShareResultCard
            mode="versus"
            coupleA={`${room.player1_name ?? "?"} & ${room.player2_name ?? "?"}`}
            coupleB={`${room.player3_name ?? "?"} & ${room.player4_name ?? "?"}`}
            scoreA={score.coupleA}
            scoreB={score.coupleB}
          />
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
