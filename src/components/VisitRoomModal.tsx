"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import PixelRoom from "./PixelRoom";
import FurnitureSprite from "./FurnitureSprite";

interface FriendProfile {
  user_id: string;
  room_theme: string;
  pet: string;
  gender: "male" | "female";
  hair: number;
  shirt: number;
  pants: number;
  hat: number;
  hidden_decor: string[];
}

interface PlacedItem {
  id: string;
  item_id: string;
  x: number;
  y: number;
  rotation: number;
}

interface Props {
  friendUserId: string;
  friendName: string;
  myUserId: string;
  myDisplayName: string;
  onClose: () => void;
  onGiftSent?: () => void;
}

const GIFT_EMOJIS = ["❤️", "🌹", "🎁", "🍫", "🌸", "⭐", "🧸", "🍰"];

// Read-only view of a friend's personal room — theme, avatar, placed
// furniture. Drop an emoji gift that lands as a treasure in their room
// and a friend_gifts entry for the lobby inbox badge.
export default function VisitRoomModal({
  friendUserId, friendName, myUserId, myDisplayName, onClose, onGiftSent,
}: Props) {
  const [profile, setProfile] = useState<FriendProfile | null>(null);
  const [placed, setPlaced] = useState<PlacedItem[]>([]);
  const [personalRoomId, setPersonalRoomId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [giftPickerOpen, setGiftPickerOpen] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data: p } = await supabase
        .from("user_profiles")
        .select("user_id, room_theme, pet, gender, hair, shirt, pants, hat, hidden_decor")
        .eq("user_id", friendUserId)
        .maybeSingle();
      setProfile(p as FriendProfile | null);

      const { data: pr } = await supabase
        .from("game_rooms")
        .select("id")
        .eq("host_user_id", friendUserId)
        .eq("status", "personal")
        .maybeSingle();
      const roomId = pr?.id as string | undefined;
      setPersonalRoomId(roomId ?? null);

      if (roomId) {
        const { data: furn } = await supabase
          .from("room_furniture")
          .select("id, item_id, x, y, rotation")
          .eq("room_id", roomId)
          .eq("player_number", 1)
          .eq("placed", true);
        setPlaced((furn ?? []) as PlacedItem[]);
      }
      setLoading(false);
    })();
  }, [friendUserId]);

  const sendGift = async (emoji: string) => {
    if (sending || !personalRoomId) return;
    setSending(true);
    // Log the gift for the inbox badge, and drop a treasure in the
    // friend's personal room so they literally see it on the lobby.
    await Promise.all([
      supabase.from("friend_gifts").insert({
        from_user: myUserId,
        to_user: friendUserId,
        gift_emoji: emoji,
        message: giftMessage.trim() || null,
      }),
      supabase.from("room_treasures").insert({
        room_id: personalRoomId,
        player_number: 1,
        gift_type: emoji,
        x: 30 + Math.random() * 40,
        y: 30 + Math.random() * 40,
        opened: false,
      }),
    ]);
    setSending(false);
    setSent(`Sent ${emoji} to ${friendName}!`);
    setGiftPickerOpen(false);
    setGiftMessage("");
    setTimeout(() => setSent(null), 2400);
    onGiftSent?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92vh] overflow-y-auto w-full max-w-md lg:max-w-lg pixel-border bg-white/95 rounded-lg p-4 space-y-3"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[9px] opacity-60 tracking-wide">VISITING</p>
            <h2 className="text-sm lg:text-base font-bold" style={{ color: "var(--pink-dark)" }}>
              {friendName}&apos;s room
            </h2>
          </div>
          <button
            onClick={onClose}
            className="pixel-border-sm bg-white/95 rounded w-7 h-7 flex items-center justify-center text-xs opacity-70 hover:opacity-100"
            title="Close"
          >
            ×
          </button>
        </div>

        {loading ? (
          <p className="text-[10px] opacity-60 text-center py-8">Knocking on the door…</p>
        ) : !profile ? (
          <p className="text-[10px] opacity-60 text-center py-8">This friend hasn&apos;t set up their room yet.</p>
        ) : (
          <div className="space-y-3">
            {/* The room itself — PixelRoom + placed furniture overlay.
                Pointer events disabled so nothing is accidentally
                interactive; this is strictly a look-don't-touch view. */}
            <div className="relative pointer-events-none mx-auto w-full max-w-xs">
              <PixelRoom
                themeId={profile.room_theme}
                petId={profile.pet}
                gender={profile.gender}
                hairIdx={profile.hair}
                shirtIdx={profile.shirt}
                pantsIdx={profile.pants}
                hatIdx={profile.hat}
                playerName={friendName}
                hideNameTag
                heartScore={50}
                hiddenDecor={profile.hidden_decor ?? []}
              />
              {placed.map((it) => (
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

            {/* Gift CTA */}
            {!giftPickerOpen ? (
              <button
                onClick={() => setGiftPickerOpen(true)}
                className="pixel-btn w-full py-2.5 text-[10px] bg-pink text-white rounded"
              >
                🎁 Send a gift
              </button>
            ) : (
              <div className="pixel-border-sm bg-cream/80 rounded p-3 space-y-2">
                <p className="text-[9px] lg:text-[10px] text-center">
                  Pick something to send to <b style={{ color: "var(--pink-dark)" }}>{friendName}</b>
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {GIFT_EMOJIS.map((e) => (
                    <button
                      key={e}
                      onClick={() => sendGift(e)}
                      disabled={sending}
                      className="pixel-border-sm bg-white/80 rounded py-3 text-2xl hover:bg-pink-light/40 disabled:opacity-50"
                    >
                      {e}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="Add a note (optional)"
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  maxLength={80}
                  className="w-full px-2 py-1.5 text-[9px] lg:text-[10px] pixel-border-sm rounded bg-white focus:outline-none focus:border-pink"
                />
                <div className="flex justify-between items-center">
                  <button
                    onClick={() => { setGiftPickerOpen(false); setGiftMessage(""); }}
                    className="text-[9px] opacity-60 hover:opacity-100 underline"
                  >
                    Cancel
                  </button>
                  <p className="text-[8px] opacity-50">Signed: {myDisplayName}</p>
                </div>
              </div>
            )}
            {sent && <p className="text-[9px] text-pink-dark text-center">{sent}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
