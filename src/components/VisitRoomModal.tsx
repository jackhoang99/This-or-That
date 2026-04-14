"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import PixelRoom from "./PixelRoom";
import FurnitureSprite from "./FurnitureSprite";
import { FURNITURE } from "./Store";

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

interface InventoryItem {
  id: string;
  item_id: string;
}

interface Props {
  friendUserId: string;
  friendName: string;
  myUserId: string;
  myDisplayName: string;
  onClose: () => void;
  onGiftSent?: () => void;
}

const FURNITURE_BY_ID = new Map(FURNITURE.map((f) => [f.id, f]));

// Messages the friend's avatar pops up in a speech bubble after a gift
// is received — makes the send feel like a real interaction instead of
// a silent background write.
const THANK_YOU_MESSAGES = [
  "THANK YOU!",
  "OMG!!",
  "I LOVE IT!",
  "SO SWEET!",
  "YOU'RE THE BEST!",
  "WOW!",
  "AW YAY!",
  "BEST DAY!",
  "SO CUTE!",
  "TYSM!",
];

// Read-only view of a friend's personal room — theme, avatar, placed
// furniture. Sender can gift any item from *their own* furniture
// inventory; the item moves into the friend's inventory and a
// thank-you speech bubble pops up on the friend's avatar.
export default function VisitRoomModal({
  friendUserId, friendName, myUserId, myDisplayName, onClose, onGiftSent,
}: Props) {
  const [profile, setProfile] = useState<FriendProfile | null>(null);
  const [placed, setPlaced] = useState<PlacedItem[]>([]);
  const [friendRoomId, setFriendRoomId] = useState<string | null>(null);
  const [myRoomId, setMyRoomId] = useState<string | null>(null);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [giftPickerOpen, setGiftPickerOpen] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [thanks, setThanks] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);

      // Friend profile + personal room + placed furniture
      const [profRes, friendRoomRes] = await Promise.all([
        supabase
          .from("user_profiles")
          .select("user_id, room_theme, pet, gender, hair, shirt, pants, hat, hidden_decor")
          .eq("user_id", friendUserId)
          .maybeSingle(),
        supabase
          .from("game_rooms")
          .select("id")
          .eq("host_user_id", friendUserId)
          .eq("status", "personal")
          .maybeSingle(),
      ]);
      setProfile(profRes.data as FriendProfile | null);
      const frId = friendRoomRes.data?.id as string | undefined;
      setFriendRoomId(frId ?? null);
      if (frId) {
        const { data: furn } = await supabase
          .from("room_furniture")
          .select("id, item_id, x, y, rotation")
          .eq("room_id", frId)
          .eq("player_number", 1)
          .eq("placed", true);
        setPlaced((furn ?? []) as PlacedItem[]);
      }

      // My personal room + inventory (stored, not placed)
      const { data: myRoom } = await supabase
        .from("game_rooms")
        .select("id")
        .eq("host_user_id", myUserId)
        .eq("status", "personal")
        .maybeSingle();
      const mrId = myRoom?.id as string | undefined;
      setMyRoomId(mrId ?? null);
      if (mrId) {
        const { data: inv } = await supabase
          .from("room_furniture")
          .select("id, item_id")
          .eq("room_id", mrId)
          .eq("player_number", 1)
          .eq("placed", false);
        setInventory((inv ?? []) as InventoryItem[]);
      }

      setLoading(false);
    })();
  }, [friendUserId, myUserId]);

  const sendFurnitureGift = async (inv: InventoryItem) => {
    if (sending || !friendRoomId || !myRoomId) return;
    setSending(true);
    const note = giftMessage.trim();

    // 1. Remove the item from my inventory
    // 2. Add it to the friend's inventory (placed=false so they can
    //    decide where to put it via their Store)
    // 3. Log a friend_gifts row as a notification — gift_emoji="📦"
    //    + message=`<item_id>|<note>` encodes everything the inbox
    //    needs to render without another migration.
    // 4. Drop a celebratory treasure in their room too.
    await Promise.all([
      supabase.from("room_furniture").delete().eq("id", inv.id),
      supabase.from("room_furniture").insert({
        room_id: friendRoomId,
        player_number: 1,
        item_id: inv.item_id,
        x: 50,
        y: 50,
        placed: false,
        rotation: 0,
      }),
      supabase.from("friend_gifts").insert({
        from_user: myUserId,
        to_user: friendUserId,
        gift_emoji: "📦",
        message: note ? `${inv.item_id}|${note}` : inv.item_id,
      }),
      supabase.from("room_treasures").insert({
        room_id: friendRoomId,
        player_number: 1,
        gift_type: "🎁",
        x: 30 + Math.random() * 40,
        y: 30 + Math.random() * 40,
        opened: false,
      }),
    ]);

    // Optimistic local removal so the grid shrinks immediately.
    setInventory((prev) => prev.filter((i) => i.id !== inv.id));
    setSending(false);
    setGiftPickerOpen(false);
    setGiftMessage("");

    // Pop a thank-you speech bubble on the friend's avatar as visual
    // feedback. Lingers a few seconds then clears so it doesn't trap
    // focus — user can keep visiting or close.
    const msg = THANK_YOU_MESSAGES[Math.floor(Math.random() * THANK_YOU_MESSAGES.length)];
    setThanks(msg);
    setTimeout(() => setThanks(null), 4000);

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
            {/* Room view — PixelRoom carries the thank-you speech bubble
                as soon as a gift is received. */}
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
                speechText={thanks}
                speechTone="match"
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

            {/* Gift CTA / inventory picker */}
            {!giftPickerOpen ? (
              <button
                onClick={() => setGiftPickerOpen(true)}
                disabled={inventory.length === 0}
                className="pixel-btn w-full py-2.5 text-[10px] bg-pink text-white rounded disabled:opacity-50"
              >
                {inventory.length === 0
                  ? "🎁 No items in your inventory to gift"
                  : `🎁 Send a gift from your inventory (${inventory.length})`}
              </button>
            ) : (
              <div className="pixel-border-sm bg-cream/80 rounded p-3 space-y-2">
                <p className="text-[9px] lg:text-[10px] text-center">
                  Pick something to gift to <b style={{ color: "var(--pink-dark)" }}>{friendName}</b>
                </p>
                <p className="text-[8px] opacity-60 text-center">
                  Only items you aren&apos;t using appear here — the gift leaves your inventory.
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-60 overflow-y-auto">
                  {inventory.map((inv) => {
                    const cat = FURNITURE_BY_ID.get(inv.item_id);
                    return (
                      <button
                        key={inv.id}
                        onClick={() => sendFurnitureGift(inv)}
                        disabled={sending}
                        className="pixel-border-sm bg-white/80 rounded p-2 flex flex-col items-center gap-1 hover:bg-pink-light/40 disabled:opacity-50"
                        title={cat?.name ?? inv.item_id}
                      >
                        <FurnitureSprite itemId={inv.item_id} size={40} />
                        <span className="text-[8px] truncate w-full text-center opacity-80">
                          {cat?.name ?? inv.item_id}
                        </span>
                      </button>
                    );
                  })}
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
          </div>
        )}
      </div>
    </div>
  );
}
