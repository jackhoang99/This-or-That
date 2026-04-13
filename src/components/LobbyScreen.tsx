"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

interface RoomRow {
  id: string;
  room_code: string;
  player1_name: string;
  player2_name: string | null;
  status: string;
  mode: string | null;
  heart_score: number | null;
  room_tier: number | null;
  stars: number | null;
  total_score: number | null;
}

interface Props {
  user: User;
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  mode: "couple" | "friends";
  onModeChange: (m: "couple" | "friends") => void;
  onCreate: () => void;
  onJoinClick: () => void;
  onRejoin: (roomId: string, roomCode: string) => void;
  onLogout: () => void;
  onSeeOnboarding: () => void;
}

// Signed-in lobby — shows the user's room history with one-tap rejoin
// plus the usual create / join actions. Every room the user hosted
// (host_user_id matches their auth uid) appears here, newest first.
export default function LobbyScreen({
  user,
  playerName,
  onPlayerNameChange,
  mode,
  onModeChange,
  onCreate,
  onJoinClick,
  onRejoin,
  onLogout,
  onSeeOnboarding,
}: Props) {
  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("game_rooms")
        .select("id, room_code, player1_name, player2_name, status, mode, heart_score, room_tier, stars, total_score")
        .eq("host_user_id", user.id)
        .order("id", { ascending: false })
        .limit(10);
      if (!cancelled) {
        setRooms((data as RoomRow[]) ?? []);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user.id]);

  const displayName =
    (user.user_metadata as { display_name?: string } | undefined)?.display_name
    || user.email?.split("@")[0]
    || "";

  return (
    <div className="w-full max-w-sm lg:max-w-md space-y-3 z-10 my-auto">
      {/* Profile strip */}
      <div className="pixel-border-sm bg-white/90 rounded px-3 py-2 flex items-center justify-between text-[9px] lg:text-[10px]">
        <span>
          Hi, <b style={{ color: "var(--pink-dark)" }}>{displayName}</b>
        </span>
        <div className="flex items-center gap-2">
          <button onClick={onSeeOnboarding} className="opacity-60 hover:opacity-100 underline">
            how to play
          </button>
          <button onClick={onLogout} className="opacity-60 hover:opacity-100 underline">
            log out
          </button>
        </div>
      </div>

      {/* Past rooms */}
      <div className="pixel-border bg-white/90 rounded-lg p-4 space-y-2">
        <p className="text-[9px] lg:text-[10px] tracking-wide opacity-60">YOUR ROOMS</p>
        {loading ? (
          <p className="text-[9px] opacity-60">Loading…</p>
        ) : rooms.length === 0 ? (
          <div className="py-4 text-center space-y-1">
            <div className="text-2xl lg:text-3xl">🌱</div>
            <p className="text-[9px] lg:text-[10px] opacity-70 font-bold">
              No rooms yet!
            </p>
            <p className="text-[8px] lg:text-[9px] opacity-50">
              Create your first game below — a room code will appear here
              after you start.
            </p>
          </div>
        ) : (
          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
            {rooms.map((r) => {
              const isActive = r.status !== "finished";
              return (
                <div
                  key={r.id}
                  className={`pixel-border-sm rounded px-2 py-1.5 flex items-center gap-1 text-[9px] lg:text-[10px] ${
                    isActive ? "bg-cream" : "bg-white opacity-75"
                  }`}
                >
                  <button
                    onClick={() => onRejoin(r.id, r.room_code)}
                    className="flex-1 flex items-center gap-2 text-left hover:opacity-80"
                  >
                    <span className="font-bold tracking-[0.15em]" style={{ color: "var(--pink-dark)" }}>
                      {r.room_code}
                    </span>
                    <span className="opacity-70 truncate flex-1">
                      {r.player1_name}
                      {r.player2_name ? ` & ${r.player2_name}` : " · waiting"}
                    </span>
                    <span className="opacity-60 text-[7px] lg:text-[9px]">
                      {isActive ? "▶ resume" : `${r.total_score ?? 0}♥`}
                    </span>
                  </button>
                  <button
                    onClick={async () => {
                      if (!window.confirm(`Delete room ${r.room_code}? This can't be undone.`)) return;
                      await supabase.from("game_rooms").delete().eq("id", r.id);
                      setRooms((prev) => prev.filter((x) => x.id !== r.id));
                    }}
                    title="Delete room"
                    className="opacity-40 hover:opacity-100 hover:text-coral px-1"
                  >
                    🗑
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / join card — mirrors the guest home layout */}
      <div className="pixel-border bg-white/90 rounded-lg p-5 space-y-4">
        <input
          type="text"
          placeholder="Your name..."
          value={playerName}
          onChange={(e) => onPlayerNameChange(e.target.value)}
          maxLength={15}
          className="w-full px-4 py-3 text-[10px] sm:text-xs lg:text-sm pixel-border-sm rounded bg-cream focus:outline-none focus:border-pink"
        />

        <button
          onClick={onJoinClick}
          className="pixel-btn w-full py-3 text-[10px] sm:text-xs lg:text-sm bg-purple text-white rounded"
        >
          Join Room
        </button>

        <div className="flex items-center gap-2 text-[8px] lg:text-[10px] opacity-50">
          <div className="flex-1 h-px bg-pink-dark/30" />
          <span>or start a new room</span>
          <div className="flex-1 h-px bg-pink-dark/30" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onModeChange("couple")}
            className={`pixel-border-sm rounded py-2 text-[9px] lg:text-xs tracking-wide ${
              mode === "couple" ? "bg-pink text-white" : "bg-cream"
            }`}
          >
            💕 Couple
          </button>
          <button
            onClick={() => onModeChange("friends")}
            className={`pixel-border-sm rounded py-2 text-[9px] lg:text-xs tracking-wide ${
              mode === "friends" ? "bg-purple text-white" : "bg-cream"
            }`}
          >
            🤝 Friends
          </button>
        </div>

        <button
          onClick={onCreate}
          className="pixel-btn w-full py-3 text-[10px] sm:text-xs lg:text-sm bg-pink text-white rounded"
        >
          Create Room
        </button>
      </div>
    </div>
  );
}
