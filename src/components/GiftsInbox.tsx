"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import FurnitureSprite from "./FurnitureSprite";
import { FURNITURE } from "./Store";

const FURNITURE_BY_ID = new Map(FURNITURE.map((f) => [f.id, f]));

interface Gift {
  id: string;
  from_user: string;
  gift_emoji: string;
  message: string | null;
  created_at: string;
  sender_name: string;
}

interface Props {
  myUserId: string;
  refreshTick?: number;
}

// Small button + popover that shows unseen friend gifts. Clicking any
// gift marks it seen (but the treasure stays dropped in the user's
// personal room for them to open via the store).
export default function GiftsInbox({ myUserId, refreshTick }: Props) {
  const [unseen, setUnseen] = useState<Gift[]>([]);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    const { data: rows } = await supabase
      .from("friend_gifts")
      .select("id, from_user, gift_emoji, message, created_at")
      .eq("to_user", myUserId)
      .eq("seen", false)
      .order("created_at", { ascending: false })
      .limit(20);

    const senderIds = Array.from(new Set((rows ?? []).map((r) => r.from_user as string)));
    const names = new Map<string, string>();
    if (senderIds.length > 0) {
      const { data: rooms } = await supabase
        .from("game_rooms")
        .select("host_user_id, player1_name")
        .in("host_user_id", senderIds)
        .eq("status", "personal");
      for (const room of rooms ?? []) {
        if (room.host_user_id && room.player1_name) {
          names.set(room.host_user_id as string, room.player1_name as string);
        }
      }
    }
    setUnseen(
      (rows ?? []).map((r) => ({
        id: r.id as string,
        from_user: r.from_user as string,
        gift_emoji: r.gift_emoji as string,
        message: (r.message as string | null) ?? null,
        created_at: r.created_at as string,
        sender_name: names.get(r.from_user as string) || "A friend",
      })),
    );
  }, [myUserId]);

  useEffect(() => { load(); }, [load, refreshTick]);

  const markAllSeen = async () => {
    if (unseen.length === 0) return;
    await supabase
      .from("friend_gifts")
      .update({ seen: true })
      .in("id", unseen.map((g) => g.id));
    setUnseen([]);
  };

  const count = unseen.length;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="pixel-border-sm bg-white/95 rounded h-7 px-2 flex items-center gap-1 text-[9px] hover:bg-pink-light/30"
        title="Messages from friends"
      >
        💬 Messages
        {count > 0 && (
          <span className="bg-pink text-white rounded-full w-4 h-4 flex items-center justify-center text-[7px] font-bold">
            {count}
          </span>
        )}
      </button>
      {open && (
        <div
          className="absolute top-full right-0 mt-1 pixel-border bg-white rounded-lg p-3 w-64 z-40 space-y-2"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-bold tracking-wide">MESSAGES FROM FRIENDS</p>
            <button onClick={() => setOpen(false)} className="text-xs opacity-60 hover:opacity-100">×</button>
          </div>
          {count === 0 ? (
            <p className="text-[9px] opacity-60 text-center py-3">
              No new messages — visit a friend&apos;s room to send one!
            </p>
          ) : (
            <>
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {unseen.map((g) => {
                  // Invites piggyback on friend_gifts: emoji = 🎮 and
                  // the message carries the 5-char room code. Render
                  // them with a Join button instead of a plain message.
                  const isInvite = g.gift_emoji === "🎮" && /^[A-Z0-9]{5}$/.test(g.message ?? "");
                  if (isInvite) {
                    return (
                      <div key={g.id} className="pixel-border-sm bg-pink-light/40 rounded px-2 py-1.5 text-[9px] space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-base">🎮</span>
                          <span className="flex-1 truncate">
                            <b style={{ color: "var(--pink-dark)" }}>{g.sender_name}</b> invited you
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 pl-6">
                          <span className="font-bold tracking-[0.2em]" style={{ color: "var(--pink-dark)" }}>
                            {g.message}
                          </span>
                          <button
                            onClick={async () => {
                              await supabase.from("friend_gifts").update({ seen: true }).eq("id", g.id);
                              window.location.assign(`${window.location.origin}?code=${g.message}`);
                            }}
                            className="pixel-btn ml-auto px-2 py-0.5 bg-pink text-white rounded text-[9px]"
                          >
                            Join →
                          </button>
                        </div>
                      </div>
                    );
                  }
                  // Furniture gifts: gift_emoji="📦" and message
                  // encodes the item id (+ optional "|note").
                  const isFurniture = g.gift_emoji === "📦" && g.message;
                  if (isFurniture) {
                    const [itemId, ...noteParts] = (g.message ?? "").split("|");
                    const note = noteParts.join("|");
                    const cat = FURNITURE_BY_ID.get(itemId);
                    return (
                      <div key={g.id} className="pixel-border-sm bg-cream rounded px-2 py-1.5 text-[9px] space-y-1">
                        <div className="flex items-center gap-2">
                          <div className="shrink-0 pixel-border-sm bg-white/80 rounded p-0.5">
                            <FurnitureSprite itemId={itemId} size={28} />
                          </div>
                          <span className="flex-1 truncate">
                            <b style={{ color: "var(--pink-dark)" }}>{g.sender_name}</b> sent{" "}
                            <b>{cat?.name ?? "a gift"}</b>
                          </span>
                        </div>
                        {note && (
                          <p className="text-[8px] opacity-70 italic pl-10">&ldquo;{note}&rdquo;</p>
                        )}
                      </div>
                    );
                  }
                  return (
                    <div key={g.id} className="pixel-border-sm bg-cream rounded px-2 py-1.5 text-[9px] space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-base">{g.gift_emoji}</span>
                        <span className="flex-1 truncate">
                          From <b style={{ color: "var(--pink-dark)" }}>{g.sender_name}</b>
                        </span>
                      </div>
                      {g.message && (
                        <p className="text-[8px] opacity-70 italic pl-6">&ldquo;{g.message}&rdquo;</p>
                      )}
                    </div>
                  );
                })}
              </div>
              <button
                onClick={markAllSeen}
                className="pixel-btn w-full py-1.5 text-[9px] bg-pink text-white rounded"
              >
                Mark all as read
              </button>
              <p className="text-[7px] opacity-50 text-center">
                Gifts landed in your room — open them from the Store 🏪
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
