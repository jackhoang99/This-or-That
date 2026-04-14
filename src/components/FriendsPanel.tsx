"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";

interface FriendProfile {
  user_id: string;
  friend_code: string;
  room_theme: string;
  gender: "male" | "female";
  hair: number;
  shirt: number;
  pants: number;
  hat: number;
  display_name: string;
}

interface PendingRequest {
  id: string;
  requester_id: string;
  display_name: string;
  friend_code: string;
}

interface Props {
  myUserId: string;
  myFriendCode: string;
  myDisplayName: string;
  onVisit: (friendUserId: string, displayName: string) => void;
  /** Ticks when a gift was sent so the panel can refresh gift-inbox
   *  counts across siblings if needed. */
  refreshTick?: number;
  /** Slot for the gifts inbox — rendered inside the panel header so
   *  social features live in one place. */
  giftsSlot?: React.ReactNode;
}

interface InvitableRoom {
  id: string;
  room_code: string;
  status: string;
}

// Friends panel: shareable friend code, add-by-code input, accepted
// friends list with "visit room" buttons, and an inbox of incoming
// requests. Read-only inbound gift notifications are surfaced in the
// parent lobby strip (see GiftsInbox).
export default function FriendsPanel({ myUserId, myFriendCode, myDisplayName, onVisit, refreshTick, giftsSlot }: Props) {
  const [friends, setFriends] = useState<FriendProfile[]>([]);
  const [pending, setPending] = useState<PendingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [codeInput, setCodeInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [inviting, setInviting] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    // Pull every friendship touching this user. The table keys by a
    // canonical pair so the current user can be on either side.
    const { data: rows } = await supabase
      .from("friendships")
      .select("id, requester_id, addressee_id, status")
      .or(`requester_id.eq.${myUserId},addressee_id.eq.${myUserId}`);

    const others = new Set<string>();
    for (const r of rows ?? []) {
      const other = r.requester_id === myUserId ? r.addressee_id : r.requester_id;
      others.add(other);
    }

    const ids = Array.from(others);
    let profilesById = new Map<string, { friend_code: string; room_theme: string; gender: "male" | "female"; hair: number; shirt: number; pants: number; hat: number }>();
    let namesById = new Map<string, string>();
    if (ids.length > 0) {
      const { data: profs } = await supabase
        .from("user_profiles")
        .select("user_id, friend_code, room_theme, gender, hair, shirt, pants, hat")
        .in("user_id", ids);
      profilesById = new Map(
        (profs ?? []).map((p) => [p.user_id as string, p as unknown as { friend_code: string; room_theme: string; gender: "male" | "female"; hair: number; shirt: number; pants: number; hat: number }]),
      );
      // Pull display names from each user's most recent game room
      // (hosted rooms expose player1_name). This avoids an admin API
      // call to auth.users while still giving friends a real name.
      const { data: rooms } = await supabase
        .from("game_rooms")
        .select("host_user_id, player1_name")
        .in("host_user_id", ids)
        .eq("status", "personal");
      for (const room of rooms ?? []) {
        if (room.host_user_id && room.player1_name) {
          namesById.set(room.host_user_id as string, room.player1_name as string);
        }
      }
    }

    const accepted: FriendProfile[] = [];
    const incoming: PendingRequest[] = [];
    for (const r of rows ?? []) {
      const otherId = r.requester_id === myUserId ? r.addressee_id : r.requester_id;
      const prof = profilesById.get(otherId);
      const name = namesById.get(otherId) || "Friend";
      if (!prof) continue;
      if (r.status === "accepted") {
        accepted.push({ user_id: otherId, display_name: name, ...prof });
      } else if (r.status === "pending" && r.addressee_id === myUserId) {
        // Only show requests *I* need to act on (not outgoing ones).
        incoming.push({ id: r.id, requester_id: otherId, display_name: name, friend_code: prof.friend_code });
      }
    }
    setFriends(accepted);
    setPending(incoming);
    setLoading(false);
  }, [myUserId]);

  useEffect(() => { load(); }, [load, refreshTick]);

  const addFriend = async () => {
    setError(null);
    setNotice(null);
    const code = codeInput.trim().toUpperCase();
    if (!code) return;
    if (code === myFriendCode) {
      setError("That's your own code!");
      return;
    }
    const { data: target } = await supabase
      .from("user_profiles")
      .select("user_id")
      .eq("friend_code", code)
      .maybeSingle();
    if (!target) {
      setError("No one with that code.");
      return;
    }
    const { error: insertErr } = await supabase
      .from("friendships")
      .insert({ requester_id: myUserId, addressee_id: target.user_id, status: "pending" });
    if (insertErr) {
      // Likely the unique pair constraint — either already friends or
      // a pending request already exists in one direction.
      setError("You're already connected or request is pending.");
      return;
    }
    setCodeInput("");
    setNotice("Friend request sent!");
    setTimeout(() => setNotice(null), 2500);
    load();
  };

  const accept = async (id: string) => {
    await supabase
      .from("friendships")
      .update({ status: "accepted", accepted_at: new Date().toISOString() })
      .eq("id", id);
    load();
  };
  const decline = async (id: string) => {
    await supabase.from("friendships").delete().eq("id", id);
    load();
  };
  const remove = async (friendId: string) => {
    if (!window.confirm("Remove this friend?")) return;
    await supabase
      .from("friendships")
      .delete()
      .or(
        `and(requester_id.eq.${myUserId},addressee_id.eq.${friendId}),` +
        `and(requester_id.eq.${friendId},addressee_id.eq.${myUserId})`,
      );
    load();
  };

  // Invite a friend into a game. Looks for the host's most recent
  // non-finished hosted room and sends its code as an "invite" gift
  // (gift_emoji = 🎮 + message = 5-char code). If there's no room ready
  // to invite to, nudge the user to create one first.
  const inviteToGame = async (friendId: string, friendName: string) => {
    setError(null);
    setNotice(null);
    setInviting(friendId);
    const { data: rooms } = await supabase
      .from("game_rooms")
      .select("id, room_code, status")
      .eq("host_user_id", myUserId)
      .neq("status", "personal")
      .neq("status", "finished")
      .order("id", { ascending: false })
      .limit(1);
    const room = (rooms as InvitableRoom[] | null)?.[0];
    if (!room) {
      setError("Create a room first, then invite.");
      setTimeout(() => setError(null), 3000);
      setInviting(null);
      return;
    }
    await supabase.from("friend_gifts").insert({
      from_user: myUserId,
      to_user: friendId,
      gift_emoji: "🎮",
      message: room.room_code,
    });
    setInviting(null);
    setNotice(`Invited ${friendName} to room ${room.room_code}!`);
    setTimeout(() => setNotice(null), 3000);
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(myFriendCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className="pixel-border bg-white/90 rounded-lg p-3 space-y-2.5">
      {/* Header — label left, gifts right, nothing else. */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-[9px] lg:text-[10px] tracking-wide opacity-60">FRIENDS</p>
        {giftsSlot}
      </div>

      {/* Friend code — dedicated pill row with label · value · copy. */}
      <div className="pixel-border-sm bg-cream/70 rounded flex items-center gap-3 px-3 py-2 text-[9px] lg:text-[10px]">
        <span className="opacity-60 whitespace-nowrap">Friend code</span>
        <span
          className="flex-1 text-center font-bold tracking-[0.25em]"
          style={{ color: "var(--pink-dark)" }}
        >
          {myFriendCode}
        </span>
        <button
          onClick={copyCode}
          className="pixel-border-sm bg-white rounded px-3 py-1 text-[9px] hover:bg-pink-light/40"
        >
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>

      {/* Pending incoming requests */}
      {pending.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[8px] opacity-60">INCOMING</p>
          {pending.map((p) => (
            <div key={p.id} className="pixel-border-sm rounded px-2 py-1.5 flex items-center gap-1.5 bg-pink-light/30 text-[9px] lg:text-[10px]">
              <FriendAvatar name={p.display_name} seed={p.requester_id} />
              <span className="flex-1 truncate">
                <b style={{ color: "var(--pink-dark)" }}>{p.display_name}</b>
              </span>
              <button
                onClick={() => accept(p.id)}
                className="pixel-border-sm bg-pink text-white rounded px-2 py-0.5"
              >
                Accept
              </button>
              <button
                onClick={() => decline(p.id)}
                className="pixel-border-sm bg-cream rounded px-1.5 py-0.5 opacity-70"
              >
                ✗
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Accepted list */}
      {loading ? (
        <p className="text-[9px] opacity-60">Loading…</p>
      ) : friends.length === 0 ? (
        <p className="text-[8px] lg:text-[9px] opacity-60 py-1">
          🤝 No friends yet — share your code or add one below.
        </p>
      ) : (
        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
          {friends.map((f) => (
            <div key={f.user_id} className="pixel-border-sm bg-cream rounded px-2 py-1.5 flex items-center gap-2 text-[9px] lg:text-[10px]">
              <FriendAvatar name={f.display_name} seed={f.user_id} />
              <span className="flex-1 font-bold truncate" style={{ color: "var(--pink-dark)" }}>
                {f.display_name}
              </span>
              <button
                onClick={() => inviteToGame(f.user_id, f.display_name)}
                disabled={inviting === f.user_id}
                title="Invite to a game"
                className="pixel-border-sm bg-white rounded w-6 h-6 flex items-center justify-center hover:bg-pink-light/40 disabled:opacity-50"
              >
                🎮
              </button>
              <button
                onClick={() => onVisit(f.user_id, f.display_name)}
                title="Visit room"
                className="pixel-border-sm bg-white rounded w-6 h-6 flex items-center justify-center hover:bg-pink-light/40"
              >
                👁
              </button>
              <button
                onClick={() => remove(f.user_id)}
                title="Remove friend"
                className="pixel-border-sm bg-white rounded w-6 h-6 flex items-center justify-center opacity-50 hover:opacity-100 hover:text-coral"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Divider between browsing and adding. */}
      <hr className="border-0 border-t border-pink-light/50" />

      {/* Add by code */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            placeholder="Enter friend code…"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            maxLength={6}
            onKeyDown={(e) => { if (e.key === "Enter") addFriend(); }}
            className="flex-1 px-2 py-1.5 text-[9px] lg:text-[10px] pixel-border-sm rounded bg-cream focus:outline-none focus:border-pink tracking-[0.2em]"
          />
          <button
            onClick={addFriend}
            disabled={codeInput.trim().length === 0}
            className="pixel-btn bg-pink text-white rounded px-3 py-1.5 text-[9px] disabled:opacity-50"
          >
            Add
          </button>
        </div>
        {error && <p className="text-[8px] text-coral">{error}</p>}
        {notice && <p className="text-[8px] text-pink-dark">{notice}</p>}
        <p className="text-[8px] opacity-50">
          You appear as <b>{myDisplayName}</b> in other lobbies
        </p>
      </div>
    </div>
  );
}

// Deterministic-color initials avatar so every friend has the same hue
// between sessions. Two-char initials derived from the first two
// word-starts of the display name (e.g. "Jack Hoang" → "JH").
function FriendAvatar({ name, seed }: { name: string; seed: string }) {
  const initials = (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "?";
  // Keep hues within the pink/purple/magenta band so avatars match the
  // rest of the pixel UI instead of going fully rainbow.
  const raw = Array.from(seed).reduce((a, c) => (a + c.charCodeAt(0)) % 100, 0);
  const hue = 270 + raw * 0.9; // ~270°–360°, wrapping into red-pink
  return (
    <div
      className="w-7 h-7 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0"
      style={{ background: `hsl(${hue % 360}, 60%, 60%)` }}
      aria-hidden
    >
      {initials}
    </div>
  );
}
