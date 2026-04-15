"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";
import { useLocale } from "@/lib/i18n";
import PixelRoom from "./PixelRoom";
import FurnitureSprite from "./FurnitureSprite";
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
  last_active_at: string | null;
  archived: boolean;
}

const ARCHIVE_AFTER_MS = 3 * 24 * 60 * 60 * 1000;
const EXPIRES_SOON_AFTER_MS = 2 * 24 * 60 * 60 * 1000;
const TOAST_KEY = "soulbond-expired-toast-shown";

function isExpired(lastActive: string | null): boolean {
  if (!lastActive) return false;
  return Date.now() - new Date(lastActive).getTime() > ARCHIVE_AFTER_MS;
}
function isExpiringSoon(lastActive: string | null): boolean {
  if (!lastActive) return false;
  const age = Date.now() - new Date(lastActive).getTime();
  return age > EXPIRES_SOON_AFTER_MS && age <= ARCHIVE_AFTER_MS;
}

export type RoomKind = "classic" | "versus" | "group";

interface Props {
  user: User;
  profile: UserProfile | null;
  onOpenStore: () => void;
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  mode: "couple" | "friends";
  onModeChange: (m: "couple" | "friends") => void;
  // New: which top-level room flavor to create. "classic" preserves the
  // existing 2-player couple/friends flow; "versus" creates a couple-vs
  // -couple challenge room; "group" opens 4-8 solo player friend group.
  roomKind: RoomKind;
  onRoomKindChange: (k: RoomKind) => void;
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
  roomKind,
  onRoomKindChange,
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
  // Vs Mode sub-option: which mix of relationship types is competing.
  // "couple_couple" is the default classic versus matchup. Local-only
  // for now — wire to topic filtering once room creation gates topics.
  const [vsMatchType, setVsMatchType] = useState<"couple_couple" | "couple_friends" | "friends_friends">(
    "couple_couple",
  );
  // Friend Group: number of expected players (3–8). Display-only for
  // now; GroupGame still enforces its own min via the start gate.
  const [groupSize, setGroupSize] = useState<number>(3);
  const [viewAllOpen, setViewAllOpen] = useState(false);
  const [expiredToast, setExpiredToast] = useState<string | null>(null);
  const [friendsOpen, setFriendsOpen] = useState(false);
  // Placed furniture from the user's personal room. Overlaid on the
  // lobby preview so the YOUR ROOM card matches what they see in the
  // Store > My Room tab.
  const [placedFurniture, setPlacedFurniture] = useState<
    Array<{ id: string; item_id: string; x: number; y: number; rotation: number }>
  >([]);
  const { t } = useLocale();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("game_rooms")
        .select("id, room_code, player1_name, player2_name, status, mode, heart_score, room_tier, stars, total_score, last_active_at, archived")
        .eq("host_user_id", user.id)
        // Hide the user's hidden "personal" room — it's the storage
        // backend for the lobby Store, not a real game.
        .neq("status", "personal")
        // Most-recent-first by authoritative activity timestamp (id is
        // a random uuid and sorts nondeterministically).
        .order("last_active_at", { ascending: false, nullsFirst: false })
        .limit(50);
      const fetched = (data as RoomRow[]) ?? [];

      // Lazy archive sweep: any non-archived room with last_active_at
      // older than 3 days flips to archived. We patch the local copy
      // optimistically and fire a single batched DB update so the
      // lobby renders the correct state immediately.
      const nowExpired = fetched.filter((r) => !r.archived && isExpired(r.last_active_at));
      if (nowExpired.length > 0) {
        await supabase
          .from("game_rooms")
          .update({ archived: true })
          .in("id", nowExpired.map((r) => r.id));
        for (const r of nowExpired) r.archived = true;

        // If any of the expired rooms were "waiting" (partner never
        // joined), surface a one-time toast. The TOAST_KEY guard makes
        // it stick across reloads until the user dismisses it.
        const waitingExpired = nowExpired.find((r) => statusBucket(r.status) === "waiting");
        if (waitingExpired && typeof window !== "undefined") {
          const seenIds = (localStorage.getItem(TOAST_KEY) ?? "").split(",");
          if (!seenIds.includes(waitingExpired.id) && !cancelled) {
            setExpiredToast(waitingExpired.room_code);
            localStorage.setItem(TOAST_KEY, [...seenIds, waitingExpired.id].filter(Boolean).join(","));
          }
        }
      }

      if (!cancelled) {
        setRooms(fetched);
        setLoading(false);
      }

      // Pull placed furniture from the user's personal room so the lobby
      // preview shows the same decor as the Store > My Room view.
      const { data: personalRoom } = await supabase
        .from("game_rooms")
        .select("id")
        .eq("host_user_id", user.id)
        .eq("status", "personal")
        .maybeSingle();
      const prId = personalRoom?.id as string | undefined;
      if (prId) {
        const { data: furn } = await supabase
          .from("room_furniture")
          .select("id, item_id, x, y, rotation")
          .eq("room_id", prId)
          .eq("player_number", 1)
          .eq("placed", true);
        if (!cancelled) {
          setPlacedFurniture(
            ((furn as Array<{ id: string; item_id: string; x: number; y: number; rotation: number | null }>) ?? []).map((f) => ({
              ...f,
              rotation: f.rotation ?? 0,
            })),
          );
        }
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
      {/* One-time toast for waiting rooms that expired before the
          partner joined. Stored-id list in localStorage prevents it
          from re-firing for the same room across reloads. */}
      {expiredToast && (
        <div className="pixel-border-sm bg-yellow-100 rounded px-3 py-2 flex items-center justify-between text-[9px] lg:text-[10px]">
          <span>
            ⌛ Room <b>{expiredToast}</b> expired — your partner didn&apos;t join in time. Start a new one?
          </span>
          <button
            onClick={() => setExpiredToast(null)}
            className="opacity-60 hover:opacity-100 ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Profile strip — always full-width across the top. */}
      <div className="pixel-border-sm bg-white/90 rounded px-3 py-2 flex items-center justify-between text-[9px] lg:text-[10px]">
        <span className="flex items-center gap-2">
          {t("lobby.hi")} <b style={{ color: "var(--pink-dark)" }}>{displayName}</b>
          {/* Quick-access friends modal trigger. The full panel lives
              below the lobby too, but this icon makes "add a friend"
              reachable without scrolling. */}
          <button
            onClick={() => setFriendsOpen(true)}
            className="pixel-border-sm bg-cream rounded h-7 px-2 flex items-center gap-1 text-[9px] lg:text-[10px] hover:bg-pink-light/30"
            title="Open friends list"
          >
            <span className="text-[13px]">👥</span>
            <span>Friends</span>
          </button>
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
      {/* YOUR ROOM card (full PixelRoom preview). On desktop the card
          stretches to match the right column's height (items-stretch)
          and the inner content is vertically centered + scaled up so
          the room fills the available space instead of hugging the top. */}
      {profile && (
        <div className="pixel-border bg-white/90 rounded-lg p-3 space-y-2 lg:flex lg:flex-col lg:h-full">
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
          <div className="pointer-events-none lg:flex-1 lg:flex lg:items-center lg:justify-center">
          {/* PixelRoom's SVG renders at w-full of its wrapper, so
              stretching this div to 100% makes the room fill all the
              available horizontal space in the card. */}
          <div className="relative w-full">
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
            {/* Overlay placed furniture from the personal room so the
                lobby card matches the Store > My Room preview. */}
            {placedFurniture.map((it) => (
              <div
                key={it.id}
                className="absolute"
                style={{
                  left: `${it.x}%`,
                  top: `${it.y}%`,
                  transform: `translate(-50%, -50%) rotate(${it.rotation}deg)`,
                }}
              >
                <FurnitureSprite itemId={it.item_id} size={48} />
              </div>
            ))}
          </div>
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

      {/* Past rooms — shows the 3 most recent, distributed evenly so
          the panel fills the right column's available height. Overflow
          (>3) opens a paginated modal via the "View all" link. */}
      <div className="pixel-border bg-white/90 rounded-lg p-3 lg:flex-1 lg:flex lg:flex-col">
        <div className="flex items-center justify-between mb-2">
          <p className="text-[9px] lg:text-[10px] tracking-wide opacity-60">{t("lobby.yourRooms")}</p>
          {(() => {
            const activeRooms = rooms.filter((r) => !r.archived);
            return activeRooms.length > 2 || rooms.some((r) => r.archived) ? (
              <button
                onClick={() => setViewAllOpen(true)}
                className="text-[8px] lg:text-[9px] opacity-60 hover:opacity-100 underline"
              >
                View all →
              </button>
            ) : null;
          })()}
        </div>
        {loading ? (
          <p className="text-[9px] opacity-60">{t("lobby.loading")}</p>
        ) : rooms.filter((r) => !r.archived).length === 0 ? (
          <p className="text-[8px] lg:text-[9px] opacity-50 py-2 italic">
            No rooms yet — create one below.
          </p>
        ) : (
          <div className="flex flex-col justify-evenly gap-2 lg:flex-1">
            {rooms.filter((r) => !r.archived).slice(0, 2).map((r, i) => (
              <RoomCard
                key={r.id}
                room={r}
                onRejoin={() => onRejoin(r.id, r.room_code)}
                onDelete={async () => {
                  if (!window.confirm(`Delete room ${r.room_code}? This can't be undone.`)) return;
                  await supabase.from("game_rooms").delete().eq("id", r.id);
                  setRooms((prev) => prev.filter((x) => x.id !== r.id));
                }}
                pulse={i === 0 && r.status !== "finished"}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create / join card — create flow sits at the top (starting a
          new room is the primary action), join with room-code input
          slots at the bottom so returning partners can paste their
          code and hit go without leaving the lobby. */}
      <div className="pixel-border bg-white/90 rounded-lg p-5 space-y-4 lg:flex-1 lg:flex lg:flex-col lg:justify-center">
        <NameField
          value={playerName}
          onChange={onPlayerNameChange}
          defaultName={displayName}
          placeholder={t("home.yourName")}
        />

        <div className="flex items-center gap-2 text-[8px] lg:text-[10px] opacity-50">
          <div className="flex-1 h-px bg-pink-dark/30" />
          <span>{t("home.orStartNew")}</span>
          <div className="flex-1 h-px bg-pink-dark/30" />
        </div>

        {/* Top-level room kind: Classic | Vs Mode | Friend Group. */}
        <div className="grid grid-cols-3 gap-1.5">
          {([
            { id: "classic", label: t("home.classic"), desc: t("home.classicDesc"), color: "bg-pink" },
            { id: "versus",  label: t("home.versus"),  desc: t("home.versusDesc"),  color: "bg-coral" },
            { id: "group",   label: t("home.group"),   desc: t("home.groupDesc"),   color: "bg-purple" },
          ] as const).map((opt) => {
            const selected = roomKind === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => onRoomKindChange(opt.id)}
                className={`pixel-border-sm rounded p-2 text-left transition-all ${
                  selected
                    ? `${opt.color} text-white shadow-[0_0_0_2px_var(--pink-dark)] scale-[1.02]`
                    : "bg-cream/60 hover:bg-cream"
                }`}
              >
                <div className="text-[8px] lg:text-[9px] font-bold tracking-wide leading-tight">
                  {opt.label}
                </div>
                <div className={`text-[6px] lg:text-[7px] mt-0.5 leading-snug ${selected ? "opacity-95" : "opacity-55"}`}>
                  {opt.desc}
                </div>
              </button>
            );
          })}
        </div>

        {/* Hint + sub-panel pulled tight to the mode cards above via a
            negative margin and reduced internal gap so the contextual
            panel reads as a direct child of the selected card. */}
        <div className="space-y-1.5 -mt-2">
        <p className="text-[8px] lg:text-[9px] opacity-50 text-center">
          {roomKind === "classic"
            ? "↓ your relationship type?"
            : roomKind === "versus"
            ? "↓ who's competing?"
            : "↓ how many friends?"}
        </p>

        {/* Contextual sub-option panel — content swaps per selected
            mode card. White card with pixel border + tight padding so
            it visually anchors as a "configures the create button". */}
        <div className="pixel-border-sm bg-white rounded p-3 space-y-2">
          {roomKind === "classic" && (
            <>
              <p className="text-[8px] lg:text-[9px] opacity-60 tracking-wide">YOUR RELATIONSHIP</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onModeChange("couple")}
                  className={`pixel-border-sm rounded py-2 text-[9px] lg:text-xs tracking-wide transition-all ${
                    mode === "couple"
                      ? "bg-pink text-white shadow-[0_0_0_2px_var(--pink-dark)] scale-[1.02]"
                      : "bg-cream/60 text-pink-dark hover:bg-cream"
                  }`}
                >
                  💕 Couple
                </button>
                <button
                  onClick={() => onModeChange("friends")}
                  className={`pixel-border-sm rounded py-2 text-[9px] lg:text-xs tracking-wide transition-all ${
                    mode === "friends"
                      ? "bg-purple text-white shadow-[0_0_0_2px_var(--pink-dark)] scale-[1.02]"
                      : "bg-cream/60 text-purple hover:bg-cream"
                  }`}
                >
                  🤝 Friends
                </button>
              </div>
            </>
          )}

          {roomKind === "versus" && (
            <>
              <p className="text-[8px] lg:text-[9px] opacity-60 tracking-wide">MATCH TYPE</p>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: "couple_couple",   label: "Couple vs Couple" },
                  { id: "couple_friends",  label: "Couple vs Friends" },
                  { id: "friends_friends", label: "Friends vs Friends" },
                ] as const).map((opt) => {
                  const selected = vsMatchType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setVsMatchType(opt.id)}
                      className={`pixel-border-sm rounded p-1.5 text-center text-[7px] lg:text-[8px] leading-snug tracking-wide transition-all ${
                        selected
                          ? "bg-coral text-white shadow-[0_0_0_2px_var(--pink-dark)] scale-[1.02]"
                          : "bg-cream/60 hover:bg-cream"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {roomKind === "group" && (
            <>
              <p className="text-[8px] lg:text-[9px] opacity-60 tracking-wide">GROUP SIZE</p>
              <div className="flex items-center gap-3">
                {/* Stepper */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setGroupSize((n) => Math.max(3, n - 1))}
                    className="pixel-border-sm bg-cream rounded w-8 h-8 text-[12px] hover:bg-pink-light/30"
                    title="−"
                  >
                    −
                  </button>
                  <div className="pixel-border-sm bg-cream rounded w-10 h-8 flex items-center justify-center text-[12px] tabular-nums font-bold">
                    {groupSize}
                  </div>
                  <button
                    onClick={() => setGroupSize((n) => Math.min(8, n + 1))}
                    className="pixel-border-sm bg-cream rounded w-8 h-8 text-[12px] hover:bg-pink-light/30"
                    title="+"
                  >
                    +
                  </button>
                </div>
                {/* Avatar circles — first N filled pink, rest dim. */}
                <div className="flex items-center gap-0.5 flex-wrap">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span
                      key={i}
                      className={`inline-block w-3.5 h-3.5 rounded-full pixel-border-sm ${
                        i < groupSize ? "bg-pink" : "bg-pink/15"
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-[7px] lg:text-[8px] opacity-50">
                players will join with a room code.
              </p>
            </>
          )}
        </div>
        </div>

        <button
          onClick={onCreate}
          className="pixel-btn w-full py-3 text-[10px] sm:text-xs lg:text-sm bg-pink text-white rounded"
        >
          {roomKind === "versus"
            ? "CREATE CHALLENGE"
            : roomKind === "group"
            ? "CREATE GROUP ROOM"
            : t("home.createRoom").toUpperCase()}
        </button>

        {/* Inline join-by-code — sits below the create flow as the
            secondary action for returning partners. Tapping Join with
            a filled code skips the dedicated join screen. */}
        <div className="flex items-center gap-2 text-[8px] lg:text-[10px] opacity-50">
          <div className="flex-1 h-px bg-pink-dark/30" />
          <span>or join with a code</span>
          <div className="flex-1 h-px bg-pink-dark/30" />
        </div>
        <button
          onClick={onJoinClick}
          className="pixel-btn w-full py-3 text-[10px] sm:text-xs lg:text-sm bg-purple text-white rounded"
        >
          {t("home.joinRoom")}
        </button>
      </div>

      </div>
      </div>

      {/* Full-width FriendsPanel below the lobby removed — replaced by
          the 👥 icon in the top profile strip which opens the same
          panel in a modal. */}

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

      {friendsOpen && profile?.friend_code && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
          onClick={() => setFriendsOpen(false)}
        >
          <div
            className="pixel-border bg-white/95 rounded-lg p-4 w-full max-w-md max-h-[90dvh] overflow-y-auto space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] lg:text-[11px] font-bold tracking-wide" style={{ color: "var(--pink-dark)" }}>
                👥 FRIENDS
              </p>
              <button
                onClick={() => setFriendsOpen(false)}
                className="opacity-60 hover:opacity-100 text-[12px]"
                title="Close"
              >
                ✕
              </button>
            </div>
            <FriendsPanel
              myUserId={user.id}
              myFriendCode={profile.friend_code}
              myDisplayName={displayName || "You"}
              onVisit={(id, name) => {
                setFriendsOpen(false);
                setVisiting({ id, name });
              }}
              refreshTick={socialTick}
              giftsSlot={<GiftsInbox myUserId={user.id} refreshTick={socialTick} />}
            />
          </div>
        </div>
      )}

      {viewAllOpen && (
        <ViewAllRoomsModal
          rooms={rooms}
          onClose={() => setViewAllOpen(false)}
          onRejoin={(id, code) => {
            setViewAllOpen(false);
            onRejoin(id, code);
          }}
          onDelete={async (id, code) => {
            if (!window.confirm(`Delete room ${code}? This can't be undone.`)) return;
            await supabase.from("game_rooms").delete().eq("id", id);
            setRooms((prev) => prev.filter((x) => x.id !== id));
          }}
          onUnarchive={async (id) => {
            const nowIso = new Date().toISOString();
            await supabase
              .from("game_rooms")
              .update({ archived: false, last_active_at: nowIso })
              .eq("id", id);
            setRooms((prev) =>
              prev.map((r) => (r.id === id ? { ...r, archived: false, last_active_at: nowIso } : r)),
            );
          }}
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

// Status mapping: room.status from the DB is somewhat granular
// (customizing/playing/selecting_topics/finished/waiting). Collapse it
// to the three buckets the UI cares about.
function statusBucket(raw: string): "waiting" | "in_progress" | "finished" {
  if (raw === "finished") return "finished";
  if (raw === "waiting") return "waiting";
  return "in_progress";
}

function StatusBadge({ status, pulse }: { status: "waiting" | "in_progress" | "finished"; pulse?: boolean }) {
  const cfg = {
    waiting:     { label: "waiting",     bg: "bg-yellow-200", fg: "text-yellow-800",  dot: "bg-yellow-500" },
    in_progress: { label: "in progress", bg: "bg-pink-light", fg: "text-pink-dark",   dot: "bg-pink"        },
    finished:    { label: "finished",    bg: "bg-gray-200",   fg: "text-gray-600",    dot: "bg-gray-400"    },
  }[status];
  return (
    <span className={`inline-flex items-center gap-1 ${cfg.bg} ${cfg.fg} rounded px-1.5 py-0.5 text-[7px] lg:text-[8px] tracking-wide`}>
      <span className={`inline-block w-1.5 h-1.5 rounded-full ${cfg.dot} ${pulse ? "animate-pulse" : ""}`} />
      {cfg.label}
    </span>
  );
}

// Single room row used both in the lobby panel (top 3) and inside the
// "view all" modal. Pink left accent + status badge + resume CTA.
// When `archived`, the row is muted, the resume button is replaced by
// "↺ unarchive", and the "expires soon" pill is suppressed.
function RoomCard({
  room,
  onRejoin,
  onDelete,
  onUnarchive,
  pulse,
  archived,
}: {
  room: RoomRow;
  onRejoin: () => void;
  onDelete: () => void | Promise<void>;
  onUnarchive?: () => void | Promise<void>;
  pulse?: boolean;
  archived?: boolean;
}) {
  const bucket = statusBucket(room.status);
  const playerLine =
    room.player2_name
      ? `${room.player1_name} & ${room.player2_name}`
      : `${room.player1_name} · alone`;
  const elevated = !archived && bucket !== "finished";
  const expiringSoon = !archived && isExpiringSoon(room.last_active_at);
  return (
    <div
      className={`relative pixel-border-sm rounded pl-3 pr-2 py-2 text-[9px] lg:text-[10px] ${
        archived ? "bg-gray-100 opacity-60" : elevated ? "bg-cream" : "bg-white opacity-80"
      }`}
      style={{ borderLeft: `3px solid ${archived ? "#9ca3af" : "var(--pink-dark)"}` }}
    >
      {/* Top row: room code + badge + actions. Delete gets its own
          clear label so it's not mistaken for a checkbox. */}
      <div className="flex items-center gap-2">
        <span
          className="font-bold tracking-[0.15em] shrink-0"
          style={{ color: archived ? "#6b7280" : "var(--pink-dark)" }}
        >
          {room.room_code}
        </span>
        <StatusBadge status={bucket} pulse={pulse && !archived} />
        {expiringSoon && (
          <span className="text-amber-600 text-[7px] lg:text-[8px] tracking-wide shrink-0">
            expires soon
          </span>
        )}
        <div className="flex-1" />
        {archived ? (
          onUnarchive && (
            <button
              onClick={onUnarchive}
              className="pixel-border-sm bg-cream rounded px-2 py-1 text-[8px] lg:text-[9px] hover:opacity-80 shrink-0"
              title="Unarchive"
            >
              ↺ unarchive
            </button>
          )
        ) : (
          <button
            onClick={onRejoin}
            className="pixel-border-sm bg-pink text-white rounded px-2 py-1 text-[8px] lg:text-[9px] hover:opacity-90 shrink-0"
            title="Resume room"
          >
            ▶ resume
          </button>
        )}
        <button
          onClick={onDelete}
          title="Delete room"
          aria-label="Delete room"
          className="pixel-border-sm bg-white rounded w-6 h-6 flex items-center justify-center text-[10px] opacity-50 hover:opacity-100 hover:bg-coral/20 hover:text-coral shrink-0"
        >
          🗑
        </button>
      </div>
      {/* Second row: full player names, not truncated into oblivion. */}
      <div className="mt-0.5 opacity-70 text-[8px] lg:text-[9px] truncate">
        {playerLine}
      </div>
    </div>
  );
}

// Paginated list of all the user's rooms. Active rooms paginate at
// 10/page; the collapsible "Archived" section sits below and shows
// muted rows with an Unarchive affordance.
function ViewAllRoomsModal({
  rooms,
  onClose,
  onRejoin,
  onDelete,
  onUnarchive,
}: {
  rooms: RoomRow[];
  onClose: () => void;
  onRejoin: (id: string, code: string) => void;
  onDelete: (id: string, code: string) => void | Promise<void>;
  onUnarchive: (id: string) => void | Promise<void>;
}) {
  const PAGE_SIZE = 10;
  const active = rooms.filter((r) => !r.archived);
  const archived = rooms.filter((r) => r.archived);
  const [page, setPage] = useState(0);
  const [archivedOpen, setArchivedOpen] = useState(false);
  const totalPages = Math.max(1, Math.ceil(active.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const slice = active.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
      onClick={onClose}
    >
      <div
        className="pixel-border bg-white/95 rounded-lg p-4 w-full max-w-md max-h-[90dvh] overflow-y-auto space-y-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <p className="text-[10px] lg:text-[11px] font-bold tracking-wide" style={{ color: "var(--pink-dark)" }}>
            ALL ROOMS ({active.length}{archived.length > 0 ? ` · ${archived.length} archived` : ""})
          </p>
          <button onClick={onClose} className="opacity-60 hover:opacity-100 text-[12px]" title="Close">
            ✕
          </button>
        </div>
        <div className="space-y-2">
          {slice.length === 0 && (
            <p className="text-[9px] opacity-60 italic py-2 text-center">No active rooms.</p>
          )}
          {slice.map((r) => (
            <RoomCard
              key={r.id}
              room={r}
              onRejoin={() => onRejoin(r.id, r.room_code)}
              onDelete={() => onDelete(r.id, r.room_code)}
            />
          ))}
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 text-[9px]">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={safePage === 0}
              className="pixel-border-sm bg-cream rounded px-2 py-1 disabled:opacity-40"
            >
              ← prev
            </button>
            <span className="opacity-60 tabular-nums">
              {safePage + 1} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={safePage === totalPages - 1}
              className="pixel-border-sm bg-cream rounded px-2 py-1 disabled:opacity-40"
            >
              next →
            </button>
          </div>
        )}

        {archived.length > 0 && (
          <div className="pt-3 border-t border-pink-light/40">
            <button
              onClick={() => setArchivedOpen((v) => !v)}
              className="w-full text-left text-[9px] lg:text-[10px] opacity-60 hover:opacity-100 flex items-center justify-between"
            >
              <span>📦 Archived ({archived.length})</span>
              <span>{archivedOpen ? "▾" : "▸"}</span>
            </button>
            {archivedOpen && (
              <div className="space-y-2 mt-2">
                {archived.map((r) => (
                  <RoomCard
                    key={r.id}
                    room={r}
                    archived
                    onRejoin={() => {}}
                    onDelete={() => onDelete(r.id, r.room_code)}
                    onUnarchive={() => onUnarchive(r.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

