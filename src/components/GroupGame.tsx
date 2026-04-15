"use client";

// Friend Group mode. 4–8 solo players. Each round:
//   1. Host shows a "who would..." prompt; everyone submits a free-text
//      answer (usually a player's name).
//   2. Voting phase — answers are anonymized and shuffled; each player
//      votes by guessing which answer came from each other player.
//   3. Reveal — answers are attributed; players whose answer was guessed
//      by the most people earn points equal to the number of correct
//      attributors. Ties allowed.
//
// Lives entirely outside Game.tsx — Game.tsx routes here when
// room.mode === 'group'. Group state is a single jsonb blob on
// game_rooms.group_round_state to keep the schema slim.

import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { groupQuestions, pickGroupQuestions, GroupQuestion } from "@/lib/groupQuestions";
import Confetti from "./Confetti";
import SpriteAvatar from "./SpriteAvatar";
import ShareResultCard from "./ShareResultCard";
import sfx from "@/lib/sfx";

// Per-phase time limits for group rounds. Answering is 30s (time to
// think of a name), voting is 20s (pattern match + click). When the
// timer hits 0 the host advances even if not everyone submitted.
const ANSWER_SECONDS = 30;
const VOTE_SECONDS = 20;

interface GroupRoom {
  id: string;
  room_code: string;
  challenge_token?: string | null;
  status: string;
  mode?: string | null;
  player1_name: string;
  group_players?: Array<{ user_id: string | null; name: string; avatar: Record<string, unknown> | null }>;
  questions?: GroupQuestion[];
  current_question?: number;
  group_round_state?: GroupRoundState;
  round_phase?: "answering" | "voting" | "reveal";
  round_started_at?: string | null;
  host_user_id?: string | null;
}

interface GroupRoundState {
  // answers[playerKey] = their free-text answer for the current Q
  answers?: Record<string, string>;
  // votes[voterKey][answerSlotIdx] = guessedPlayerKey
  votes?: Record<string, Record<number, string>>;
  // cumulative scores keyed by playerKey
  scores?: Record<string, number>;
  // shuffled order so voters all see the same anonymized layout
  slotOrder?: string[];
}

interface Props {
  user: User | null;
  initialRoom: GroupRoom;
  myKey: string; // user_id, or guest synthetic key
  myName: string;
  onLeave: () => void;
}

const TOTAL_ROUNDS = 6;
const MIN_PLAYERS = 3;
const MAX_PLAYERS = 8;

export default function GroupGame({ user, initialRoom, myKey, myName, onLeave }: Props) {
  const [room, setRoom] = useState<GroupRoom>(initialRoom);
  const isHost = !!user && room.host_user_id === user.id;
  const roster = room.group_players ?? [];
  const inRoster = roster.some((p) => (p.user_id ?? "") === myKey || p.name === myName);

  // Realtime room updates.
  useEffect(() => {
    const ch = supabase
      .channel(`group:${room.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "game_rooms", filter: `id=eq.${room.id}` },
        (payload) => setRoom((prev) => ({ ...prev, ...(payload.new as Partial<GroupRoom>) })),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [room.id]);

  // Auto-add myself to the roster on join (idempotent).
  useEffect(() => {
    if (inRoster) return;
    if (roster.length >= MAX_PLAYERS) return;
    const next = [...roster, { user_id: user?.id ?? null, name: myName, avatar: null }];
    supabase.from("game_rooms").update({ group_players: next }).eq("id", room.id);
  }, [inRoster, roster, user, myName, room.id]);

  // Host starts the game once minimum players are present.
  const startGame = async () => {
    if (roster.length < MIN_PLAYERS) return;
    const qs = pickGroupQuestions(TOTAL_ROUNDS);
    await supabase
      .from("game_rooms")
      .update({
        status: "playing",
        questions: qs,
        current_question: 0,
        round_phase: "answering",
        round_started_at: new Date().toISOString(),
        group_round_state: { scores: {} },
      })
      .eq("id", room.id);
  };

  // ---- Render ----
  if (room.status === "customizing" || room.status === "waiting") {
    return (
      <Lobby
        room={room}
        roster={roster}
        myKey={myKey}
        isHost={isHost}
        canStart={roster.length >= MIN_PLAYERS}
        onStart={startGame}
        onLeave={onLeave}
      />
    );
  }

  if (room.status === "finished") {
    return <GroupFinal room={room} roster={roster} onLeave={onLeave} isHost={isHost} />;
  }

  return <GroupRound room={room} roster={roster} myKey={myKey} myName={myName} isHost={isHost} setRoom={setRoom} />;
}

interface GroupSlotProfile {
  user_id: string;
  gender: "male" | "female";
  hair: number;
  shirt: number;
  pants: number;
  hat: number;
}

function Lobby({
  room,
  roster,
  myKey,
  isHost,
  canStart,
  onStart,
  onLeave,
}: {
  room: GroupRoom;
  roster: GroupRoom["group_players"];
  myKey: string;
  isHost: boolean;
  canStart: boolean;
  onStart: () => void;
  onLeave: () => void;
}) {
  const players = roster ?? [];

  // Pull saved avatars for each occupied slot's signed-in user. Guests
  // have null user_ids and fall back to the 👤 placeholder.
  const ids = players
    .map((p) => p.user_id)
    .filter((x): x is string => !!x);
  const [avatars, setAvatars] = useState<Record<string, GroupSlotProfile>>({});
  useEffect(() => {
    if (ids.length === 0) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("user_profiles")
        .select("user_id, gender, hair, shirt, pants, hat")
        .in("user_id", ids);
      if (cancelled || !data) return;
      const map: Record<string, GroupSlotProfile> = {};
      for (const row of data as GroupSlotProfile[]) map[row.user_id] = row;
      setAvatars(map);
    })();
    return () => {
      cancelled = true;
    };
    // ids is recomputed every render but its identity doesn't matter
    // for the dep — joining as an effect key by length + last id keeps
    // it stable across roster reorders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.length, ids[ids.length - 1] ?? ""]);

  const shareUrl =
    typeof window !== "undefined" && room.challenge_token
      ? `${window.location.origin}/?challenge=${room.challenge_token}`
      : "";

  // Render exactly MAX_PLAYERS slots so the grid shape is stable as
  // people join. Empty slots show the open-slot placeholder.
  const slots = Array.from({ length: MAX_PLAYERS }).map((_, i) => players[i] ?? null);

  return (
    <div className="w-full max-w-md mx-auto z-10 space-y-3">
      <div className="pixel-border bg-white/90 rounded-lg p-4 space-y-3">
        <div className="text-center text-[10px] font-bold" style={{ color: "var(--pink-dark)" }}>
          👥 Friend Group ({players.length}/{MAX_PLAYERS})
        </div>

        {/* 4×2 grid of player slots, mirroring the versus 2×2 layout
            but extended to 8 seats. Each slot shows the avatar (when
            available) and name. Clicking another player's tile swaps
            your roster position with theirs (cosmetic only — order
            doesn't affect group scoring). Empty slots are no-ops since
            the roster is append-only. */}
        <div className="grid grid-cols-4 gap-1.5">
          {slots.map((p, i) => {
            const isMe = p && (p.user_id ?? p.name) === myKey;
            const av = p?.user_id ? avatars[p.user_id] : undefined;
            const myIdx = players.findIndex((x) => (x.user_id ?? x.name) === myKey);
            const canSwap = !!p && !isMe && myIdx >= 0;
            const swap = async () => {
              if (!canSwap) return;
              const next = [...players];
              [next[myIdx], next[i]] = [next[i], next[myIdx]];
              await supabase.from("game_rooms").update({ group_players: next }).eq("id", room.id);
            };
            return (
              <button
                key={i}
                type="button"
                disabled={!canSwap}
                onClick={swap}
                title={
                  isMe ? "You" : p ? `Swap with ${p.name}` : "Open slot"
                }
                className={`pixel-border-sm rounded p-1.5 text-center text-[8px] flex flex-col items-center gap-0.5 ${
                  isMe ? "bg-pink-light/40 ring-2 ring-pink" : "bg-cream"
                } ${canSwap ? "hover:bg-pink-light/30 cursor-pointer" : "cursor-default"}`}
              >
                <div className="opacity-50 text-[7px]">P{i + 1}</div>
                <div className="h-12 flex items-center justify-center">
                  {av ? (
                    <SpriteAvatar
                      gender={av.gender}
                      hairIdx={av.hair}
                      shirtIdx={av.shirt}
                      pantsIdx={av.pants}
                      hatIdx={av.hat}
                      scale={1.2}
                    />
                  ) : p ? (
                    // Guest / unknown profile — default male starter
                    // avatar for every slot.
                    <SpriteAvatar
                      gender="male"
                      hairIdx={0}
                      shirtIdx={1}
                      pantsIdx={0}
                      hatIdx={-1}
                      scale={1.2}
                    />
                  ) : (
                    <span className="text-[16px] opacity-25">＋</span>
                  )}
                </div>
                <div className="font-bold truncate w-full leading-tight">{p?.name ?? "open"}</div>
              </button>
            );
          })}
        </div>

        {/* Room code — short joinable handle, prominent like versus. */}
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
              onClick={() => navigator.clipboard?.writeText(shareUrl)}
              className="pixel-border-sm bg-cream rounded px-2 py-1 text-[9px] tracking-wide w-full truncate"
              title="Copy join link"
            >
              {shareUrl}
            </button>
          </div>
        )}

        {isHost ? (
          <button
            disabled={!canStart}
            onClick={onStart}
            className="pixel-btn w-full py-2 text-[10px] bg-pink text-white rounded disabled:opacity-50"
          >
            {canStart ? "▶ Start game" : `Need ${MIN_PLAYERS}+ players`}
          </button>
        ) : (
          <p className="text-[9px] text-center opacity-60">Waiting for host to start…</p>
        )}
        <button onClick={onLeave} className="pixel-btn w-full py-2 text-[9px] bg-cream rounded">
          Leave
        </button>
      </div>
    </div>
  );
}

function GroupRound({
  room,
  roster,
  myKey,
  isHost,
}: {
  room: GroupRoom;
  roster: GroupRoom["group_players"];
  myKey: string;
  myName: string;
  isHost: boolean;
  setRoom: React.Dispatch<React.SetStateAction<GroupRoom>>;
}) {
  const qIdx = room.current_question ?? 0;
  const currentQ = room.questions?.[qIdx] ?? null;
  const state: GroupRoundState = room.group_round_state ?? {};
  const phase = room.round_phase ?? "answering";
  const players = roster ?? [];
  const playerKeys = players.map((p) => p.user_id ?? p.name);
  const myAnswer = state.answers?.[myKey];
  const allAnswered = playerKeys.every((k) => state.answers?.[k] != null);

  const [draft, setDraft] = useState("");

  // Submit my text answer.
  const submitAnswer = async () => {
    if (!currentQ || !draft.trim()) return;
    const nextAnswers = { ...(state.answers ?? {}), [myKey]: draft.trim() };
    const nextState: GroupRoundState = { ...state, answers: nextAnswers };
    await supabase.from("game_rooms").update({ group_round_state: nextState }).eq("id", room.id);
  };

  // Once all answered, host transitions to voting + locks the slot order.
  useEffect(() => {
    if (!isHost || phase !== "answering" || !allAnswered || !state.answers) return;
    const order = Object.keys(state.answers).sort(() => Math.random() - 0.5);
    const nextState: GroupRoundState = { ...state, slotOrder: order, votes: {} };
    supabase
      .from("game_rooms")
      .update({ group_round_state: nextState, round_phase: "voting" })
      .eq("id", room.id);
  }, [isHost, phase, allAnswered, state, room.id]);

  // Submit my full vote ballot.
  const submitVotes = async (votes: Record<number, string>) => {
    const nextVotes = { ...(state.votes ?? {}), [myKey]: votes };
    const nextState: GroupRoundState = { ...state, votes: nextVotes };
    await supabase.from("game_rooms").update({ group_round_state: nextState }).eq("id", room.id);
  };

  // When all players have voted, host scores + transitions to reveal.
  const allVoted = playerKeys.every((k) => state.votes?.[k]);
  useEffect(() => {
    if (!isHost || phase !== "voting" || !allVoted || !state.slotOrder || !state.answers) return;
    const slotOrder = state.slotOrder;
    const scoresDelta: Record<string, number> = {};
    // For each slot (anonymized answer), count how many voters guessed
    // its true author correctly. The author earns that count as points.
    for (let slot = 0; slot < slotOrder.length; slot++) {
      const trueAuthor = slotOrder[slot];
      let correct = 0;
      for (const voterKey of Object.keys(state.votes ?? {})) {
        if (voterKey === trueAuthor) continue; // can't guess yourself
        const guess = state.votes?.[voterKey]?.[slot];
        if (guess === trueAuthor) correct += 1;
      }
      scoresDelta[trueAuthor] = (scoresDelta[trueAuthor] ?? 0) + correct;
    }
    const cumScores = { ...(state.scores ?? {}) };
    for (const k of Object.keys(scoresDelta)) {
      cumScores[k] = (cumScores[k] ?? 0) + scoresDelta[k];
    }
    const nextState: GroupRoundState = { ...state, scores: cumScores };
    supabase
      .from("game_rooms")
      .update({ group_round_state: nextState, round_phase: "reveal" })
      .eq("id", room.id);
  }, [isHost, phase, allVoted, state, room.id]);

  // Phase countdown: pressures slow players and auto-advances the
  // phase when the clock hits 0. Host writes the transition so we
  // don't race. round_started_at anchors the timer so every client
  // agrees on the deadline.
  const phaseSeconds = phase === "answering" ? ANSWER_SECONDS : phase === "voting" ? VOTE_SECONDS : 0;
  const startedAtMs = room.round_started_at ? new Date(room.round_started_at).getTime() : Date.now();
  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => {
    if (phase === "reveal") return;
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, [phase]);
  const remaining = Math.max(0, phaseSeconds - Math.floor((nowMs - startedAtMs) / 1000));

  // Host forces transition when timer runs out — auto-advance the
  // phase exactly like "all submitted" would, but with partial data.
  useEffect(() => {
    if (!isHost) return;
    if (phase === "reveal") return;
    if (remaining > 0) return;
    // Answering → force-advance: lock slotOrder from whatever was
    // submitted; anyone who didn't answer gets skipped from the slot list.
    if (phase === "answering") {
      const ans = state.answers ?? {};
      if (Object.keys(ans).length === 0) return; // nothing to reveal; just wait
      const order = Object.keys(ans).sort(() => Math.random() - 0.5);
      supabase
        .from("game_rooms")
        .update({
          group_round_state: { ...state, slotOrder: order, votes: {} },
          round_phase: "voting",
          round_started_at: new Date().toISOString(),
        })
        .eq("id", room.id);
    } else if (phase === "voting") {
      // Voting → force-advance: score with partial votes + reveal.
      const slotOrder = state.slotOrder ?? [];
      const scoresDelta: Record<string, number> = {};
      for (let slot = 0; slot < slotOrder.length; slot++) {
        const trueAuthor = slotOrder[slot];
        let correct = 0;
        for (const voterKey of Object.keys(state.votes ?? {})) {
          if (voterKey === trueAuthor) continue;
          const guess = state.votes?.[voterKey]?.[slot];
          if (guess === trueAuthor) correct += 1;
        }
        scoresDelta[trueAuthor] = (scoresDelta[trueAuthor] ?? 0) + correct;
      }
      const cumScores = { ...(state.scores ?? {}) };
      for (const k of Object.keys(scoresDelta)) cumScores[k] = (cumScores[k] ?? 0) + scoresDelta[k];
      supabase
        .from("game_rooms")
        .update({
          group_round_state: { ...state, scores: cumScores },
          round_phase: "reveal",
        })
        .eq("id", room.id);
    }
  }, [isHost, phase, remaining, state, room.id]);

  // Auto-advance after reveal.
  useEffect(() => {
    if (!isHost || phase !== "reveal") return;
    // Sfx on reveal — "tier up" fanfare for the social moment.
    sfx.tierUp();
    const t = setTimeout(async () => {
      const next = qIdx + 1;
      if (next >= TOTAL_ROUNDS) {
        await supabase
          .from("game_rooms")
          .update({ status: "finished", archived: true })
          .eq("id", room.id);
      } else {
        // Reset per-round state but keep cumulative scores.
        const nextState: GroupRoundState = { scores: state.scores ?? {} };
        await supabase
          .from("game_rooms")
          .update({
            current_question: next,
            round_phase: "answering",
            round_started_at: new Date().toISOString(),
            group_round_state: nextState,
          })
          .eq("id", room.id);
      }
    }, 6000);
    return () => clearTimeout(t);
  }, [isHost, phase, qIdx, state.scores, room.id]);

  if (!currentQ) return null;

  return (
    <div className="w-full max-w-2xl mx-auto z-10 space-y-3">
      <div className="pixel-border-sm bg-white/90 rounded px-3 py-2 text-[9px] flex items-center justify-between">
        <span>
          Q{qIdx + 1}/{TOTAL_ROUNDS}
        </span>
        <span className="flex items-center gap-2">
          <span className="opacity-60">
            {phase === "answering" ? "✍️ answer" : phase === "voting" ? "🗳 vote" : "🎉 reveal"}
          </span>
          {phase !== "reveal" && (
            <span
              className={`pixel-border-sm rounded px-1.5 py-0.5 tabular-nums text-[9px] ${
                remaining <= 5 ? "bg-coral text-white animate-pulse" : "bg-cream"
              }`}
              title="Time left"
            >
              ⏱ {remaining}s
            </span>
          )}
        </span>
      </div>

      <div className="pixel-border bg-white/95 rounded p-4 text-center">
        <p className="text-[11px] font-bold">{currentQ.prompt}</p>
      </div>

      {phase === "answering" && (
        <div className="pixel-border bg-white/95 rounded p-3 space-y-2">
          {myAnswer ? (
            <p className="text-[9px] text-center opacity-70">
              Locked in: <b>{myAnswer}</b> — waiting for others ({Object.keys(state.answers ?? {}).length}/{playerKeys.length})
            </p>
          ) : (
            <>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a player's name…"
                maxLength={40}
                className="w-full px-3 py-2 text-[10px] pixel-border-sm rounded bg-cream"
              />
              <div className="flex flex-wrap gap-1">
                {players.map((p, i) => (
                  <button
                    key={i}
                    onClick={() => setDraft(p.name)}
                    className="pixel-border-sm bg-cream rounded px-2 py-1 text-[8px] hover:bg-pink-light/40"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
              <button
                onClick={submitAnswer}
                disabled={!draft.trim()}
                className="pixel-btn w-full py-2 text-[10px] bg-pink text-white rounded disabled:opacity-50"
              >
                Submit
              </button>
            </>
          )}
        </div>
      )}

      {phase === "voting" && state.slotOrder && state.answers && (
        <VotingPanel
          slotOrder={state.slotOrder}
          answers={state.answers}
          players={players}
          myKey={myKey}
          existingVotes={state.votes?.[myKey]}
          onSubmit={submitVotes}
        />
      )}

      {phase === "reveal" && state.slotOrder && state.answers && (
        <RevealPanel
          slotOrder={state.slotOrder}
          answers={state.answers}
          players={players}
          scores={state.scores ?? {}}
        />
      )}
    </div>
  );
}

function VotingPanel({
  slotOrder,
  answers,
  players,
  myKey,
  existingVotes,
  onSubmit,
}: {
  slotOrder: string[];
  answers: Record<string, string>;
  players: NonNullable<GroupRoom["group_players"]>;
  myKey: string;
  existingVotes: Record<number, string> | undefined;
  onSubmit: (votes: Record<number, string>) => void;
}) {
  const [votes, setVotes] = useState<Record<number, string>>(existingVotes ?? {});
  const allSlotsGuessed = slotOrder.every((_, i) => votes[i] != null);
  const submitted = !!existingVotes;

  if (submitted) {
    return (
      <p className="text-[9px] text-center opacity-70 pixel-border bg-white/90 rounded p-3">
        Vote locked. Waiting for the rest of the group…
      </p>
    );
  }
  return (
    <div className="space-y-2">
      {slotOrder.map((authorKey, slot) => (
        <div key={slot} className="pixel-border bg-white/95 rounded p-2">
          <div className="text-[10px] mb-1">
            <span className="opacity-60">#{slot + 1}:</span> <b>{answers[authorKey]}</b>
          </div>
          <div className="flex flex-wrap gap-1">
            {players
              .filter((p) => (p.user_id ?? p.name) !== myKey)
              .map((p) => {
                const k = p.user_id ?? p.name;
                const picked = votes[slot] === k;
                return (
                  <button
                    key={k}
                    onClick={() => setVotes((prev) => ({ ...prev, [slot]: k }))}
                    className={`pixel-border-sm rounded px-2 py-1 text-[8px] ${
                      picked ? "bg-pink text-white" : "bg-cream"
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
          </div>
        </div>
      ))}
      <button
        disabled={!allSlotsGuessed}
        onClick={() => onSubmit(votes)}
        className="pixel-btn w-full py-2 text-[10px] bg-pink text-white rounded disabled:opacity-50"
      >
        Submit votes
      </button>
    </div>
  );
}

function RevealPanel({
  slotOrder,
  answers,
  players,
  scores,
}: {
  slotOrder: string[];
  answers: Record<string, string>;
  players: NonNullable<GroupRoom["group_players"]>;
  scores: Record<string, number>;
}) {
  const nameOf = (k: string) => players.find((p) => (p.user_id ?? p.name) === k)?.name ?? k;
  // Consensus detection: if every answer (case/space-normalized) is
  // the same string, the group agreed unanimously — show a social
  // highlight above the attribution list.
  const norm = (s: string) => s.trim().toLowerCase();
  const answerSet = new Set(Object.values(answers).map(norm));
  const consensus =
    answerSet.size === 1 && Object.keys(answers).length >= 2
      ? Object.values(answers)[0]
      : null;
  // "Popular pick" fallback: most-frequent answer with at least 2 votes.
  let popular: string | null = null;
  if (!consensus) {
    const counts = new Map<string, { count: number; display: string }>();
    for (const a of Object.values(answers)) {
      const k = norm(a);
      const prev = counts.get(k) ?? { count: 0, display: a };
      counts.set(k, { count: prev.count + 1, display: prev.display });
    }
    const top = [...counts.entries()].sort((x, y) => y[1].count - x[1].count)[0];
    if (top && top[1].count >= Math.max(2, Math.ceil(Object.keys(answers).length / 2))) {
      popular = top[1].display;
    }
  }

  return (
    <div className="space-y-2">
      {consensus && (
        <div className="pixel-border bg-pink-light/50 rounded p-2 text-center text-[10px] font-bold" style={{ color: "var(--pink-dark)" }}>
          🎯 Unanimous — everyone picked <b>{consensus}</b>!
        </div>
      )}
      {popular && !consensus && (
        <div className="pixel-border-sm bg-cream rounded p-2 text-center text-[9px]">
          Most of the group picked <b>{popular}</b>
        </div>
      )}
      <div className="pixel-border bg-white/95 rounded p-2 space-y-1">
        {slotOrder.map((authorKey, slot) => (
          <div key={slot} className="text-[10px] flex justify-between">
            <span>
              <b>{answers[authorKey]}</b>
            </span>
            <span className="opacity-70">— {nameOf(authorKey)}</span>
          </div>
        ))}
      </div>
      <div className="pixel-border bg-white/95 rounded p-2">
        <div className="text-[8px] opacity-60 mb-1">SCORES</div>
        <div className="space-y-0.5">
          {[...players]
            .sort((a, b) => (scores[b.user_id ?? b.name] ?? 0) - (scores[a.user_id ?? a.name] ?? 0))
            .map((p, i) => (
              <div key={i} className="text-[10px] flex justify-between tabular-nums">
                <span>{p.name}</span>
                <span>{scores[p.user_id ?? p.name] ?? 0}</span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

function GroupFinal({
  room,
  roster,
  onLeave,
  isHost,
}: {
  room: GroupRoom;
  roster: GroupRoom["group_players"];
  onLeave: () => void;
  isHost: boolean;
}) {
  const scores = room.group_round_state?.scores ?? {};
  const ranked = [...(roster ?? [])].sort(
    (a, b) => (scores[b.user_id ?? b.name] ?? 0) - (scores[a.user_id ?? a.name] ?? 0),
  );
  const top = ranked[0];
  const wroteRef = useRef(false);
  // Log to game_history + fanfare sfx (one-shot per client).
  useEffect(() => {
    if (wroteRef.current) return;
    wroteRef.current = true;
    sfx.tierUp();
    if (!isHost) return;
    const topScore = top ? scores[top.user_id ?? top.name] ?? 0 : 0;
    supabase
      .from("game_history")
      .insert({
        room_id: room.id,
        room_code: room.room_code,
        player1_name: top?.name ?? "—",
        player2_name: `+${ranked.length - 1} friends`,
        final_score: topScore,
        questions_count: TOTAL_ROUNDS,
      })
      .then();
  }, [isHost, room.id, room.room_code, ranked.length, scores, top]);

  return (
    <div className="w-full max-w-md mx-auto z-10 space-y-3 text-center">
      <div className="pixel-border bg-white/95 rounded-lg p-5 relative overflow-hidden">
        <Confetti active />
        <div className="text-[12px] font-bold mb-2" style={{ color: "var(--pink-dark)" }}>
          🏆 {top?.name ?? "—"} wins!
        </div>
        <div className="space-y-1 my-3">
          {ranked.map((p, i) => (
            <div key={i} className="text-[10px] flex justify-between pixel-border-sm bg-cream rounded px-2 py-1 tabular-nums">
              <span>
                {i === 0 ? "👑" : `#${i + 1}`} {p.name}
              </span>
              <span>{scores[p.user_id ?? p.name] ?? 0}</span>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <ShareResultCard
            mode="group"
            winner={top?.name ?? "—"}
            ranked={ranked.map((p) => ({
              name: p.name,
              score: scores[p.user_id ?? p.name] ?? 0,
            }))}
          />
          {isHost && (
            <button
              onClick={async () => {
                // Play again: reset per-round state + scores, bounce
                // back to the lobby screen keeping the same roster.
                await supabase
                  .from("game_rooms")
                  .update({
                    status: "customizing",
                    current_question: 0,
                    round_phase: "answering",
                    group_round_state: { scores: {} },
                    archived: false,
                  })
                  .eq("id", room.id);
              }}
              className="pixel-btn w-full py-2 text-[10px] bg-pink text-white rounded"
            >
              ↻ Play again
            </button>
          )}
          <button onClick={onLeave} className="pixel-btn w-full py-2 text-[10px] bg-cream rounded">
            Leave room
          </button>
        </div>
      </div>
    </div>
  );
}

// Re-export to keep the questions module importable from one place.
export { groupQuestions };
