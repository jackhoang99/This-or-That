"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Question } from "@/lib/questions";
import { StoredChallenge } from "@/lib/challenges";
import GameAnswersModal from "./GameAnswersModal";
import sfx from "@/lib/sfx";
import { useLocale, type Locale } from "@/lib/i18n";

interface HistoryRow {
  id: string;
  played_at: string;
  final_score: number;
  questions_count: number;
  player1_name: string;
  player2_name: string | null;
  selected_topics: string[];
  questions_snapshot?: Question[];
  challenges_snapshot?: StoredChallenge[];
}

interface AchievementRow {
  player_number: number;
  full_score_wins: number;
}

interface Props {
  roomId: string;
  playerNumber: 1 | 2;
  player1Name: string;
  player2Name: string | null;
  totalScore: number;
  onClose: () => void;
}

type Tab = "history" | "sound" | "achievements";

const SPOTIFY_KEY = "love-trang-spotify-url";
const SFX_KEY = "love-trang-sfx-on";

// Human-friendly relative time — "just now", "5m ago", "3h ago",
// "2d ago", or the date for older entries.
function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

// Accepts either an https://open.spotify.com/... URL or a bare spotify:
// URI; returns the corresponding /embed URL or null if the input isn't
// a recognizable Spotify link.
function toEmbedUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const m = trimmed.match(
    /(?:open\.spotify\.com\/(?:intl-[a-z]+\/)?|spotify:)(playlist|album|track|episode|show)[\/:]([A-Za-z0-9]+)/,
  );
  if (!m) return null;
  const [, kind, id] = m;
  return `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator`;
}

export default function SettingsMenu({
  roomId,
  playerNumber,
  player1Name,
  player2Name,
  totalScore,
  onClose,
}: Props) {
  const [tab, setTab] = useState<Tab>("history");
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [selectedHistory, setSelectedHistory] = useState<HistoryRow | null>(null);
  const [achievements, setAchievements] = useState<AchievementRow[]>([]);
  const [spotifyInput, setSpotifyInput] = useState(() =>
    typeof window !== "undefined" ? localStorage.getItem(SPOTIFY_KEY) ?? "" : "",
  );
  const [spotifyEmbed, setSpotifyEmbed] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const stored = localStorage.getItem(SPOTIFY_KEY);
    return stored ? toEmbedUrl(stored) : null;
  });
  const [sfxOn, setSfxOn] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem(SFX_KEY) !== "0";
  });
  const { locale, setLocale, t } = useLocale();

  useEffect(() => {
    if (tab !== "history") return;
    supabase
      .from("game_history")
      .select("*")
      .eq("room_id", roomId)
      .order("played_at", { ascending: false })
      .limit(50)
      .then(({ data }) => setHistory((data as HistoryRow[]) ?? []));
  }, [tab, roomId]);

  useEffect(() => {
    if (tab !== "achievements") return;
    supabase
      .from("room_achievements")
      .select("player_number, full_score_wins")
      .eq("room_id", roomId)
      .then(({ data }) => setAchievements((data as AchievementRow[]) ?? []));
  }, [tab, roomId]);

  const saveSpotify = () => {
    const embed = toEmbedUrl(spotifyInput);
    if (embed) {
      localStorage.setItem(SPOTIFY_KEY, spotifyInput.trim());
      setSpotifyEmbed(embed);
    } else {
      setSpotifyEmbed(null);
    }
  };

  const clearSpotify = () => {
    localStorage.removeItem(SPOTIFY_KEY);
    setSpotifyInput("");
    setSpotifyEmbed(null);
  };

  const myWins = achievements.find((a) => a.player_number === playerNumber)?.full_score_wins ?? 0;
  const partnerWins =
    achievements.find((a) => a.player_number !== playerNumber)?.full_score_wins ?? 0;
  const myName = playerNumber === 1 ? player1Name : player2Name ?? "Player 2";
  const partnerName = playerNumber === 1 ? player2Name ?? "Player 2" : player1Name;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="pixel-border bg-white/95 rounded-lg p-5 w-full max-w-md max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold" style={{ color: "var(--pink-dark)" }}>
            Settings
          </h2>
          <button onClick={onClose} className="text-xs opacity-60 hover:opacity-100">
            close
          </button>
        </div>

        <div className="flex gap-1 mb-3 text-[9px] lg:text-[10px]">
          {(["history", "sound", "achievements"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`pixel-border-sm rounded px-2 py-1 flex-1 ${
                tab === t ? "bg-pink text-white" : "bg-cream"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "history" && (
          <div className="space-y-2 text-[9px] lg:text-[10px]">
            <div className="pixel-border-sm rounded bg-cream p-2 flex justify-between">
              <span>Room total</span>
              <span className="font-bold">{totalScore} ♥</span>
            </div>
            {history.length === 0 && <p className="opacity-60">No games played yet.</p>}
            {history.map((h) => {
              const hasSnapshot =
                (h.questions_snapshot && h.questions_snapshot.length > 0) ||
                (h.challenges_snapshot && h.challenges_snapshot.length > 0);
              return (
                <button
                  key={h.id}
                  onClick={() => hasSnapshot && setSelectedHistory(h)}
                  disabled={!hasSnapshot}
                  className={`pixel-border-sm rounded bg-white p-2 w-full text-left ${
                    hasSnapshot ? "hover:bg-pink-light/20" : "opacity-70 cursor-default"
                  }`}
                  title={hasSnapshot ? "View answers" : "No answers recorded"}
                >
                  <div className="flex justify-between">
                    <span className="opacity-60">{relativeTime(h.played_at)}</span>
                    <span className="font-bold">{h.final_score} ♥</span>
                  </div>
                  <div className="opacity-70 mt-0.5">
                    {h.questions_count} Qs · {(h.selected_topics ?? []).join(", ") || "mixed"}
                    {hasSnapshot && <span className="opacity-60"> · tap to view</span>}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {tab === "sound" && (
          <div className="space-y-3 text-[9px] lg:text-[10px]">
            <div className="pixel-border-sm rounded bg-cream p-2 flex items-center justify-between">
              <span>{t("settings.sfxToggle")}</span>
              <button
                onClick={() => {
                  const next = !sfxOn;
                  setSfxOn(next);
                  localStorage.setItem(SFX_KEY, next ? "1" : "0");
                  sfx.setEnabled(next);
                  if (next) sfx.click();
                }}
                className={`pixel-btn px-2 py-1 rounded ${sfxOn ? "bg-pink text-white" : "bg-gray-200"}`}
              >
                {sfxOn ? t("settings.on") : t("settings.off")}
              </button>
            </div>

            {/* Language picker — UI strings only for now; question pool
                stays English. */}
            <div className="pixel-border-sm rounded bg-cream p-2 space-y-1">
              <div className="flex items-center justify-between">
                <span>🌐 {t("settings.language")}</span>
                <div className="flex gap-1">
                  {([
                    { id: "en", label: t("lang.en") },
                    { id: "vi", label: t("lang.vi") },
                  ] as { id: Locale; label: string }[]).map((l) => (
                    <button
                      key={l.id}
                      onClick={() => setLocale(l.id)}
                      className={`pixel-btn px-2 py-1 rounded text-[9px] ${
                        locale === l.id ? "bg-pink text-white" : "bg-white"
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[7px] lg:text-[9px] opacity-60">
                {t("lang.note")}
              </p>
            </div>
            <p className="opacity-70">
              Paste a Spotify playlist, album, or track link to play music while you play.
            </p>
            <input
              type="text"
              placeholder="https://open.spotify.com/playlist/..."
              value={spotifyInput}
              onChange={(e) => setSpotifyInput(e.target.value)}
              className="w-full px-2 py-2 pixel-border-sm rounded bg-cream focus:outline-none"
            />
            <div className="flex gap-2">
              <button
                onClick={saveSpotify}
                className="pixel-btn flex-1 py-2 bg-pink text-white rounded"
              >
                Load
              </button>
              <button
                onClick={clearSpotify}
                className="pixel-btn flex-1 py-2 bg-gray-200 rounded"
              >
                Clear
              </button>
            </div>
            {spotifyEmbed ? (
              <iframe
                src={spotifyEmbed}
                width="100%"
                height="232"
                frameBorder={0}
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                className="rounded pixel-border-sm"
              />
            ) : (
              spotifyInput && <p className="text-coral">Not a valid Spotify link.</p>
            )}
          </div>
        )}

        {tab === "achievements" && (
          <div className="space-y-2 text-[9px] lg:text-[10px]">
            <div className="pixel-border-sm rounded bg-cream p-3">
              <p className="font-bold mb-1">{myName}</p>
              <p>Full-score wins: {myWins} 🏆</p>
            </div>
            <div className="pixel-border-sm rounded bg-cream p-3">
              <p className="font-bold mb-1">{partnerName}</p>
              <p>Full-score wins: {partnerWins} 🏆</p>
            </div>
            <p className="opacity-60 mt-2">
              A trophy is earned every time you finish a game at 100 ♥.
            </p>
          </div>
        )}
      </div>

      {selectedHistory && (
        <GameAnswersModal
          roomId={roomId}
          questions={selectedHistory.questions_snapshot ?? []}
          challenges={selectedHistory.challenges_snapshot ?? []}
          player1Name={selectedHistory.player1_name}
          player2Name={selectedHistory.player2_name}
          onClose={() => setSelectedHistory(null)}
        />
      )}
    </div>
  );
}
