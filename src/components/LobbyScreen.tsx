"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";
import { useLocale } from "@/lib/i18n";
import PixelRoom from "./PixelRoom";
import StarsPill from "./StarsPill";
import FriendsPanel from "./FriendsPanel";
import GiftsInbox from "./GiftsInbox";
import VisitRoomModal from "./VisitRoomModal";

interface UserProfile {
  user_id: string;
  stars: number;
  room_theme: string;
  pet: string;
  gender: "male" | "female";
  hair: number;
  shirt: number;
  pants: number;
  hat: number;
  hidden_decor: string[];
  owned_fashion: string[];
  friend_code?: string;
}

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
  profile: UserProfile | null;
  onOpenStore: () => void;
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
  profile,
  onOpenStore,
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
  const [visiting, setVisiting] = useState<{ id: string; name: string } | null>(null);
  const [socialTick, setSocialTick] = useState(0);
  const { t } = useLocale();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("game_rooms")
        .select("id, room_code, player1_name, player2_name, status, mode, heart_score, room_tier, stars, total_score")
        .eq("host_user_id", user.id)
        // Hide the user's hidden "personal" room — it's the storage
        // backend for the lobby Store, not a real game.
        .neq("status", "personal")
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
    // Mobile: stacked, anchored at top. Desktop: vertically centered
    // with a 2-column inner grid so the lobby sits in the middle of
    // the viewport instead of hugging the top edge.
    <div className="w-full max-w-sm lg:max-w-4xl mx-auto space-y-3 z-10 mb-auto -mt-14 lg:my-auto lg:mt-auto">
      {/* Profile strip — always full-width across the top. */}
      <div className="pixel-border-sm bg-white/90 rounded px-3 py-2 flex items-center justify-between text-[9px] lg:text-[10px]">
        <span>
          {t("lobby.hi")} <b style={{ color: "var(--pink-dark)" }}>{displayName}</b>
        </span>
        <div className="flex items-center gap-2">
          <button onClick={onSeeOnboarding} className="opacity-60 hover:opacity-100 underline">
            {t("home.howToPlay")}
          </button>
          <button onClick={onLogout} className="opacity-60 hover:opacity-100 underline">
            {t("home.logOut")}
          </button>
        </div>
      </div>

      {/* Mobile: stacked. Desktop: 2-col — pixel room preview takes a
          bit more horizontal width than the right side so the room
          card visually balances the stacked rooms-list + create card
          on the right. lg:items-stretch keeps both columns equal in
          height for a symmetric layout. */}
      <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-4 lg:items-stretch">
      {/* YOUR ROOM card (full PixelRoom preview) */}
      {profile && (
        <div className="pixel-border bg-white/90 rounded-lg p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <p className="text-[9px] lg:text-[10px] tracking-wide opacity-60">YOUR ROOM</p>
            <div className="flex items-center gap-2">
              <StarsPill count={profile.stars} />
              <button
                onClick={onOpenStore}
                className="pixel-border-sm bg-white/95 rounded h-7 px-2 flex items-center gap-1 text-[9px] hover:bg-pink-light/30"
                title="Open the store"
              >
                🏪 Store
              </button>
            </div>
          </div>
          <hr className="border-0 border-t border-pink-light/50" />
          <div className="pointer-events-none flex-1 flex items-center justify-center">
            <PixelRoom
              themeId={profile.room_theme}
              petId={profile.pet}
              gender={profile.gender}
              hairIdx={profile.hair}
              shirtIdx={profile.shirt}
              pantsIdx={profile.pants}
              hatIdx={profile.hat}
              playerName={displayName || "You"}
              hideNameTag
              isMe
              heartScore={50}
              hiddenDecor={profile.hidden_decor ?? []}
            />
          </div>
          <button
            onClick={onOpenStore}
            className="pixel-btn w-full py-2 text-[9px] lg:text-[10px] bg-pink text-white rounded"
          >
            ✨ Customize room
          </button>
        </div>
      )}

      {/* Right column on desktop — rooms + create/join. Uses flex so
          the create card stretches to fill any leftover vertical space
          and matches the YOUR ROOM card's height on the left. */}
      <div className="flex flex-col gap-3 lg:h-full">

      {/* Past rooms — compact card. Empty state shrunk to a one-liner
          so it doesn't dominate the lobby. */}
      <div className="pixel-border bg-white/90 rounded-lg p-2.5 space-y-1.5">
        <p className="text-[9px] lg:text-[10px] tracking-wide opacity-60">{t("lobby.yourRooms")}</p>
        {loading ? (
          <p className="text-[9px] opacity-60">{t("lobby.loading")}</p>
        ) : rooms.length === 0 ? (
          <p className="text-[8px] lg:text-[9px] opacity-60 py-1">
            🌱 {t("lobby.noRoomsTitle")} — {t("lobby.noRoomsBody")}
          </p>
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
                      {r.player2_name ? ` & ${r.player2_name}` : ` ${t("lobby.waiting")}`}
                    </span>
                    <span className="opacity-60 text-[7px] lg:text-[9px]">
                      {isActive ? t("lobby.resume") : `${r.total_score ?? 0}♥`}
                    </span>
                  </button>
                  <button
                    onClick={async () => {
                      if (!window.confirm(`Delete room ${r.room_code}? This can't be undone.`)) return;
                      await supabase.from("game_rooms").delete().eq("id", r.id);
                      setRooms((prev) => prev.filter((x) => x.id !== r.id));
                    }}
                    title={t("lobby.deleteRoom")}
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

      {/* Create / join card — mirrors the guest home layout. Signed-in
          users skip the name field (their display_name is used) but
          can still rename mid-flow via a small "edit" toggle. */}
      <div className="pixel-border bg-white/90 rounded-lg p-5 space-y-4 lg:flex-1 lg:flex lg:flex-col lg:justify-center">
        <NameField
          value={playerName}
          onChange={onPlayerNameChange}
          defaultName={displayName}
          placeholder={t("home.yourName")}
        />

        <button
          onClick={onJoinClick}
          className="pixel-btn w-full py-3 text-[10px] sm:text-xs lg:text-sm bg-purple text-white rounded"
        >
          {t("home.joinRoom")}
        </button>

        <div className="flex items-center gap-2 text-[8px] lg:text-[10px] opacity-50">
          <div className="flex-1 h-px bg-pink-dark/30" />
          <span>{t("home.orStartNew")}</span>
          <div className="flex-1 h-px bg-pink-dark/30" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onModeChange("couple")}
            className={`pixel-border-sm rounded py-2 text-[9px] lg:text-xs tracking-wide ${
              mode === "couple" ? "bg-pink text-white" : "bg-cream"
            }`}
          >
            {t("home.couple")}
          </button>
          <button
            onClick={() => onModeChange("friends")}
            className={`pixel-border-sm rounded py-2 text-[9px] lg:text-xs tracking-wide ${
              mode === "friends" ? "bg-purple text-white" : "bg-cream"
            }`}
          >
            {t("home.friends")}
          </button>
        </div>

        <button
          onClick={onCreate}
          className="pixel-btn w-full py-3 text-[10px] sm:text-xs lg:text-sm bg-pink text-white rounded"
        >
          {t("home.createRoom")}
        </button>
      </div>

      {/* Friends — shown below create/join so the primary "play" CTAs
          stay above the fold. Accepted friends' rooms are visitable. */}
      {profile?.friend_code && (
        <FriendsPanel
          myUserId={user.id}
          myFriendCode={profile.friend_code}
          myDisplayName={displayName || "You"}
          onVisit={(id, name) => setVisiting({ id, name })}
          refreshTick={socialTick}
          giftsSlot={<GiftsInbox myUserId={user.id} refreshTick={socialTick} />}
        />
      )}
      </div>
      </div>

      {visiting && (
        <VisitRoomModal
          friendUserId={visiting.id}
          friendName={visiting.name}
          myUserId={user.id}
          myDisplayName={displayName || "You"}
          onClose={() => setVisiting(null)}
          onGiftSent={() => setSocialTick((v) => v + 1)}
        />
      )}
    </div>
  );
}

// Compact name affordance for signed-in users: shows "Playing as Jack"
// with a tiny "edit" link instead of an always-visible input. Falls
// back to a regular input if there's no logged-in default.
function NameField({
  value,
  onChange,
  defaultName,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  defaultName: string;
  placeholder: string;
}) {
  const [editing, setEditing] = useState(false);
  const showCompact = !!defaultName && !editing;
  if (showCompact) {
    return (
      <div className="flex items-center justify-between text-[9px] lg:text-[10px] px-2">
        <span>
          Playing as <b style={{ color: "var(--pink-dark)" }}>{value || defaultName}</b>
        </span>
        <button
          onClick={() => setEditing(true)}
          className="opacity-60 hover:opacity-100 underline"
        >
          edit
        </button>
      </div>
    );
  }
  return (
    <input
      type="text"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={() => setEditing(false)}
      maxLength={15}
      autoFocus={editing}
      className="w-full px-4 py-3 text-[10px] sm:text-xs lg:text-sm pixel-border-sm rounded bg-cream focus:outline-none focus:border-pink"
    />
  );
}

