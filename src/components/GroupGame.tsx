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

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { groupQuestions, pickGroupQuestions, GroupQuestion } from "@/lib/groupQuestions";
import Confetti from "./Confetti";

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
const MIN_PLAYERS = 4;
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
    return <GroupFinal room={room} roster={roster} onLeave={onLeave} />;
  }

  return <GroupRound room={room} roster={roster} myKey={myKey} myName={myName} isHost={isHost} setRoom={setRoom} />;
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
  const shareUrl =
    typeof window !== "undefined" && room.challenge_token
      ? `${window.location.origin}/?challenge=${room.challenge_token}`
      : "";
  return (
    <div className="w-full max-w-md mx-auto z-10 space-y-3">
      <div className="pixel-border bg-white/90 rounded-lg p-4 space-y-3">
        <div className="text-center text-[10px] font-bold" style={{ color: "var(--pink-dark)" }}>
          👥 Friend Group ({(roster ?? []).length}/{MAX_PLAYERS})
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(roster ?? []).map((p, i) => (
            <div
              key={i}
              className={`pixel-border-sm rounded p-2 text-center text-[9px] ${
                (p.user_id ?? "") === myKey ? "bg-pink-light/40 ring-2 ring-pink" : "bg-cream"
              }`}
            >
              <div className="font-bold truncate">{p.name}</div>
            </div>
          ))}
        </div>
        {shareUrl && (
          <button
            onClick={() => navigator.clipboard?.writeText(shareUrl)}
            className="pixel-border-sm bg-cream rounded px-2 py-1 text-[9px] w-full truncate"
            title="Copy join link"
          >
            {shareUrl}
          </button>
        )}
        {isHost ? (
          <button
            disabled={!canStart}
            onClick={onStart}
            className="pixel-btn w-full py-2 text-[10px] bg-pink text-white rounded disabled:opacity-50"
          >
            {canStart ? "▶ Start" : `Need ${MIN_PLAYERS}+ players`}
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

  // Auto-advance after reveal.
  useEffect(() => {
    if (!isHost || phase !== "reveal") return;
    const t = setTimeout(async () => {
      const next = qIdx + 1;
      if (next >= TOTAL_ROUNDS) {
        await supabase.from("game_rooms").update({ status: "finished" }).eq("id", room.id);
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
        <span className="opacity-60">
          {phase === "answering" ? "✍️ answer" : phase === "voting" ? "🗳 vote" : "🎉 reveal"}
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
  return (
    <div className="space-y-2">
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
}: {
  room: GroupRoom;
  roster: GroupRoom["group_players"];
  onLeave: () => void;
}) {
  const scores = room.group_round_state?.scores ?? {};
  const ranked = [...(roster ?? [])].sort(
    (a, b) => (scores[b.user_id ?? b.name] ?? 0) - (scores[a.user_id ?? a.name] ?? 0),
  );
  const top = ranked[0];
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
        <button onClick={onLeave} className="pixel-btn w-full py-2 text-[10px] bg-pink text-white rounded">
          Leave room
        </button>
      </div>
    </div>
  );
}

// Re-export to keep the questions module importable from one place.
export { groupQuestions };
