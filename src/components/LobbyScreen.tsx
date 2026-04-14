"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";
import { useLocale } from "@/lib/i18n";
import PixelRoom, { ROOM_THEMES, PETS, PetSprite } from "./PixelRoom";
import StarsPill from "./StarsPill";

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
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const { t } = useLocale();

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

      {/* Personal room — pixel preview + stars wallet + customize CTA.
          Persistent across rooms, lives on user_profiles. */}
      {profile && (
        <div className="pixel-border bg-white/90 rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-[9px] lg:text-[10px] tracking-wide opacity-60">
              YOUR ROOM
            </p>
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
          <div className="pointer-events-none">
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
        </div>
      )}

      {customizeOpen && profile && (
        <ProfileCustomizeModal
          profile={profile}
          onClose={() => setCustomizeOpen(false)}
        />
      )}

      {/* Past rooms */}
      <div className="pixel-border bg-white/90 rounded-lg p-4 space-y-2">
        <p className="text-[9px] lg:text-[10px] tracking-wide opacity-60">{t("lobby.yourRooms")}</p>
        {loading ? (
          <p className="text-[9px] opacity-60">{t("lobby.loading")}</p>
        ) : rooms.length === 0 ? (
          <div className="py-4 text-center space-y-1">
            <div className="text-2xl lg:text-3xl">🌱</div>
            <p className="text-[9px] lg:text-[10px] opacity-70 font-bold">
              {t("lobby.noRoomsTitle")}
            </p>
            <p className="text-[8px] lg:text-[9px] opacity-50">
              {t("lobby.noRoomsBody")}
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
      <div className="pixel-border bg-white/90 rounded-lg p-5 space-y-4">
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

// Lightweight profile customizer — theme + pet picker for the lobby's
// persistent room. Avatar customization (hair/shirt/etc.) lives in the
// in-room Store; this is the minimum needed to make the lobby preview
// feel personal.
function ProfileCustomizeModal({
  profile,
  onClose,
}: {
  profile: UserProfile;
  onClose: () => void;
}) {
  const updateField = async (field: keyof UserProfile, value: unknown) => {
    await supabase
      .from("user_profiles")
      .update({ [field]: value })
      .eq("user_id", profile.user_id);
    // Optimistic local update — parent will re-fetch on next mount, but
    // immediate state propagation isn't critical for these previews.
    Object.assign(profile, { [field]: value });
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="pixel-border bg-white/95 rounded-lg p-4 w-full max-w-sm max-h-[85vh] overflow-y-auto space-y-3"
      >
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-sm font-bold" style={{ color: "var(--pink-dark)" }}>
            🏪 Customize your room
          </h2>
          <button onClick={onClose} className="text-xs opacity-60 hover:opacity-100">close</button>
        </div>
        <p className="text-[8px] opacity-60">
          Avatar + furniture are edited inside a game room. This panel sets
          the room theme and pet shown on your lobby card.
        </p>

        <div>
          <p className="text-[8px] tracking-wide opacity-60 mb-1.5">BEDROOM THEME</p>
          <div className="grid grid-cols-3 gap-2">
            {ROOM_THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => updateField("room_theme", t.id)}
                className={`pixel-border-sm rounded h-12 text-[8px] flex items-center justify-center ${
                  profile.room_theme === t.id ? "ring-2 ring-pink-dark" : ""
                }`}
                style={{ backgroundColor: t.swatch, color: "#fff", textShadow: "1px 1px 0 rgba(0,0,0,0.5)" }}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[8px] tracking-wide opacity-60 mb-1.5">PET</p>
          <div className="grid grid-cols-6 gap-2">
            {PETS.map((p) => (
              <button
                key={p.id}
                onClick={() => updateField("pet", p.id)}
                className={`pixel-border-sm rounded aspect-square flex items-center justify-center bg-cream ${
                  profile.pet === p.id ? "ring-2 ring-pink-dark" : ""
                }`}
                title={p.label}
              >
                <PetSprite petId={p.id} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
