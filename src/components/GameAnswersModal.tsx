"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Question, fillOptionNames } from "@/lib/questions";
import { StoredChallenge, resolveChallengePrompt } from "@/lib/challenges";

interface AnswerRow {
  question_id: number;
  player_number: number;
  answer: string;
}

interface ChallengeAnswerRow {
  challenge_id: number;
  player_number: number;
  answer: string;
  judged: boolean | null;
}

interface Props {
  roomId: string;
  questions: Question[];
  challenges: StoredChallenge[];
  player1Name: string;
  player2Name: string | null;
  onClose: () => void;
}

// End-of-game breakdown: for each question and challenge in this game,
// show what both players picked and whether it was a match. Challenge
// drawings are rendered inline as images.
export default function GameAnswersModal({
  roomId,
  questions,
  challenges,
  player1Name,
  player2Name,
  onClose,
}: Props) {
  const [answers, setAnswers] = useState<AnswerRow[]>([]);
  const [challengeAnswers, setChallengeAnswers] = useState<ChallengeAnswerRow[]>([]);

  useEffect(() => {
    const qIds = questions.map((q) => q.id);
    const cIds = challenges.map((c) => c.id);
    (async () => {
      if (qIds.length > 0) {
        const { data } = await supabase
          .from("answers")
          .select("question_id, player_number, answer")
          .eq("room_id", roomId)
          .in("question_id", qIds);
        setAnswers((data as AnswerRow[]) ?? []);
      }
      if (cIds.length > 0) {
        const { data } = await supabase
          .from("challenge_answers")
          .select("challenge_id, player_number, answer, judged")
          .eq("room_id", roomId)
          .in("challenge_id", cIds);
        setChallengeAnswers((data as ChallengeAnswerRow[]) ?? []);
      }
    })();
  }, [roomId, questions, challenges]);

  const partnerName = player2Name ?? "Player 2";

  // Build an ordered list (regular Q's + challenges), honoring the
  // interleaved slot positions so history matches the order played.
  type Item =
    | { kind: "question"; slot: number; q: Question }
    | { kind: "challenge"; slot: number; c: StoredChallenge };

  const items: Item[] = [];
  let qCursor = 0;
  const total = questions.length + challenges.length;
  for (let s = 0; s < total; s++) {
    const ch = challenges.find((c) => c.slotIndex === s);
    if (ch) {
      items.push({ kind: "challenge", slot: s, c: ch });
    } else if (qCursor < questions.length) {
      items.push({ kind: "question", slot: s, q: questions[qCursor++] });
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="pixel-border bg-white/95 rounded-lg p-5 w-full max-w-md max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold" style={{ color: "var(--pink-dark)" }}>
            Game breakdown
          </h2>
          <button onClick={onClose} className="text-xs opacity-60 hover:opacity-100">
            close
          </button>
        </div>

        <div className="space-y-2 text-[9px] lg:text-[10px]">
          {items.map((it, idx) => {
            if (it.kind === "question") {
              const p1 = answers.find((a) => a.question_id === it.q.id && a.player_number === 1);
              const p2 = answers.find((a) => a.question_id === it.q.id && a.player_number === 2);
              const match = p1 && p2 && p1.answer === p2.answer;
              return (
                <div key={`q-${it.q.id}`} className="pixel-border-sm rounded bg-white p-2">
                  <div className="flex justify-between mb-1">
                    <span className="opacity-60">Q{idx + 1}</span>
                    <span className={match ? "text-pink-dark" : "opacity-60"}>
                      {match ? "💕 match" : "💔 miss"}
                    </span>
                  </div>
                  <p className="mb-1">{it.q.question}</p>
                  <div className="space-y-0.5">
                    <div>
                      <span className="font-bold">{player1Name}:</span>{" "}
                      {p1 ? (p1.answer === "A" ? fillOptionNames(it.q.optionA, player1Name, player2Name) : fillOptionNames(it.q.optionB, player1Name, player2Name)) : <i className="opacity-50">no answer</i>}
                    </div>
                    <div>
                      <span className="font-bold">{partnerName}:</span>{" "}
                      {p2 ? (p2.answer === "A" ? fillOptionNames(it.q.optionA, player1Name, player2Name) : fillOptionNames(it.q.optionB, player1Name, player2Name)) : <i className="opacity-50">no answer</i>}
                    </div>
                  </div>
                </div>
              );
            }
            const c = it.c;
            const targetRow = challengeAnswers.find(
              (a) => a.challenge_id === c.id && a.player_number === c.target,
            );
            const guesserRow = challengeAnswers.find(
              (a) => a.challenge_id === c.id && a.player_number !== c.target,
            );
            const verdict = guesserRow?.judged;
            const prompt = resolveChallengePrompt(c, player1Name, player2Name);
            const targetName = c.target === 1 ? player1Name : partnerName;
            const guesserName = c.target === 1 ? partnerName : player1Name;
            const isDrawing = c.kind === "drawing";
            return (
              <div key={`c-${c.id}`} className="pixel-border-sm rounded bg-pink-light/20 p-2">
                <div className="flex justify-between mb-1">
                  <span className="opacity-60">
                    {isDrawing ? "🎨" : "⚡"} Challenge {idx + 1}
                  </span>
                  <span className={verdict ? "text-pink-dark" : "opacity-60"}>
                    {verdict === true ? "✓ correct" : verdict === false ? "✗ missed" : "—"}
                  </span>
                </div>
                <p className="mb-1">
                  {isDrawing ? (
                    <>Prompt: <span className="font-bold">{prompt}</span></>
                  ) : (
                    prompt
                  )}
                </p>
                <div className="space-y-1">
                  <div>
                    <span className="font-bold">{targetName} ({isDrawing ? "drew" : "answered"}):</span>{" "}
                    {isDrawing && targetRow?.answer?.startsWith("data:image") ? (
                      <div className="mt-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={targetRow.answer} alt="Drawing" className="pixel-border-sm rounded bg-white max-w-[200px]" />
                      </div>
                    ) : (
                      targetRow?.answer ?? <i className="opacity-50">no answer</i>
                    )}
                  </div>
                  <div>
                    <span className="font-bold">{guesserName} (guessed):</span>{" "}
                    {guesserRow?.answer ?? <i className="opacity-50">no guess</i>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
