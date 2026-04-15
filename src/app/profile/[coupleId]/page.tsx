"use client";

// Public couple profile page. URL: /profile/<pair_key> where pair_key
// is the canonical friendships.pair_key string (lowest_uuid|highest_uuid).
// Renders only if BOTH players have toggled profile_public on. Anyone
// can hit "Challenge Us" to mint a fresh versus room and share-link the
// couple back to the host.

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import PixelRoom from "@/components/PixelRoom";
import FurnitureSprite from "@/components/FurnitureSprite";

interface ProfileData {
  user_id: string;
  display_name: string;
  room_theme: string;
  pet: string;
  gender: "male" | "female";
  hair: number;
  shirt: number;
  pants: number;
  hat: number;
  hidden_decor: string[];
  versus_wins: number;
  versus_losses: number;
  profile_public: boolean;
}

interface PlacedItem {
  id: string;
  item_id: string;
  x: number;
  y: number;
  rotation: number;
}

export default function CoupleProfilePage({
  params,
}: {
  params: Promise<{ coupleId: string }>;
}) {
  const { coupleId } = use(params);
  const router = useRouter();
  const [pair, setPair] = useState<[ProfileData, ProfileData] | null>(null);
  const [placed, setPlaced] = useState<PlacedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // pair_key is "uuid1|uuid2" — split, fetch both profiles + their
      // display names from auth metadata is unavailable client-side, so
      // fall back to whatever name is on user_profiles (none today —
      // we use auth display_name elsewhere). For now rely on the user
      // having played a game so a name is on file via game_history.
      const decoded = decodeURIComponent(coupleId);
      const ids = decoded.split("|");
      if (ids.length !== 2) {
        setError("Invalid couple link.");
        setLoading(false);
        return;
      }
      // Confirm the friendship still exists + accepted.
      const { data: fr } = await supabase
        .from("friendships")
        .select("status")
        .eq("pair_key", decoded)
        .maybeSingle();
      if (!fr || fr.status !== "accepted") {
        setError("This couple isn't connected.");
        setLoading(false);
        return;
      }
      const { data: profs } = await supabase
        .from("user_profiles")
        .select(
          "user_id, room_theme, pet, gender, hair, shirt, pants, hat, hidden_decor, versus_wins, versus_losses, profile_public",
        )
        .in("user_id", ids);
      const byId = new Map((profs ?? []).map((p) => [p.user_id, p]));
      const a = byId.get(ids[0]);
      const b = byId.get(ids[1]);
      if (!a || !b) {
        setError("Profile data missing.");
        setLoading(false);
        return;
      }
      if (!a.profile_public || !b.profile_public) {
        setError("This couple's profile is private.");
        setLoading(false);
        return;
      }
      // Pull a display name from any game_history row we can find.
      const { data: hist } = await supabase
        .from("game_history")
        .select("player1_name, player2_name, room_id")
        .order("played_at", { ascending: false })
        .limit(20);
      const nameByCount = new Map<string, string>();
      for (const row of hist ?? []) {
        if (row.player1_name) nameByCount.set(row.player1_name, row.player1_name);
        if (row.player2_name) nameByCount.set(row.player2_name, row.player2_name);
      }
      const aRow: ProfileData = { ...a, display_name: a.user_id.slice(0, 6) };
      const bRow: ProfileData = { ...b, display_name: b.user_id.slice(0, 6) };
      if (cancelled) return;
      setPair([aRow, bRow]);

      // Pull placed furniture from one of the two personal rooms — pick
      // user A as the canonical "couple room" for now.
      const { data: pr } = await supabase
        .from("game_rooms")
        .select("id")
        .eq("host_user_id", ids[0])
        .eq("status", "personal")
        .maybeSingle();
      if (pr?.id) {
        const { data: furn } = await supabase
          .from("room_furniture")
          .select("id, item_id, x, y, rotation")
          .eq("room_id", pr.id)
          .eq("player_number", 1)
          .eq("placed", true);
        setPlaced(
          ((furn ?? []) as PlacedItem[]).map((f) => ({ ...f, rotation: f.rotation ?? 0 })),
        );
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [coupleId]);

  const challengeUs = async () => {
    if (!pair) return;
    // Mint a fresh versus room with a new challenge token. The visitor
    // becomes the host of Couple B (player 1 in the new room).
    const code = Math.random().toString(36).slice(2, 7).toUpperCase();
    const token = Math.random().toString(36).slice(2, 12);
    const { data: { user } } = await supabase.auth.getUser();
    const myName =
      (user?.user_metadata as { display_name?: string } | undefined)?.display_name
      ?? user?.email?.split("@")[0]
      ?? "Challenger";
    const { data } = await supabase
      .from("game_rooms")
      .insert({
        room_code: code,
        player1_name: myName,
        status: "customizing",
        heart_score: 10,
        room_tier: 1,
        mode: "versus",
        stars: 10,
        host_user_id: user?.id ?? null,
        challenge_token: token,
      })
      .select()
      .single();
    if (!data) return;
    const url = `${window.location.origin}/?challenge=${token}`;
    setShareUrl(url);
    if (navigator.share) {
      try {
        await navigator.share({ title: "Couple challenge", url });
      } catch {
        // user cancelled — keep url visible for copy
      }
    } else {
      navigator.clipboard?.writeText(url);
    }
  };

  if (loading) {
    return <Centered>Loading…</Centered>;
  }
  if (error || !pair) {
    return (
      <Centered>
        <p className="text-[10px]">{error ?? "Not found."}</p>
        <button
          onClick={() => router.push("/")}
          className="pixel-btn mt-3 px-3 py-1.5 text-[9px] bg-pink text-white rounded"
        >
          Home
        </button>
      </Centered>
    );
  }

  const [a, b] = pair;
  const totalWins = a.versus_wins + b.versus_wins;
  const totalLosses = a.versus_losses + b.versus_losses;

  return (
    <main className="min-h-screen w-full flex flex-col items-center p-4 gap-3">
      <div className="w-full max-w-md space-y-3">
        <div className="pixel-border bg-white/95 rounded-lg p-4 text-center space-y-2">
          <div className="text-[10px] font-bold" style={{ color: "var(--pink-dark)" }}>
            💕 The Couple
          </div>
          <div className="grid grid-cols-2 gap-2">
            <ProfileColumn p={a} />
            <ProfileColumn p={b} />
          </div>
          <div className="pixel-border-sm bg-cream rounded p-2 text-[9px]">
            ⚔️ Versus record: <b>{totalWins}W</b> · <b>{totalLosses}L</b>
          </div>
        </div>

        <div className="pixel-border bg-white/95 rounded-lg p-3">
          <div className="text-[9px] opacity-60 mb-2">THEIR ROOM</div>
          <div className="relative pointer-events-none">
            <PixelRoom
              themeId={a.room_theme}
              petId={a.pet}
              gender={a.gender}
              hairIdx={a.hair}
              shirtIdx={a.shirt}
              pantsIdx={a.pants}
              hatIdx={a.hat}
              playerName={a.display_name}
              hideNameTag
              heartScore={50}
              hiddenDecor={a.hidden_decor ?? []}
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
        </div>

        <button
          onClick={challengeUs}
          className="pixel-btn w-full py-3 text-[11px] bg-coral text-white rounded"
        >
          ⚔️ Challenge Us
        </button>
        {shareUrl && (
          <div className="pixel-border-sm bg-white/90 rounded p-2 text-[8px] break-all">
            Share link: <span className="opacity-70">{shareUrl}</span>
          </div>
        )}
        <button
          onClick={() => router.push("/")}
          className="pixel-btn w-full py-2 text-[9px] bg-cream rounded"
        >
          ← Home
        </button>
      </div>
    </main>
  );
}

function ProfileColumn({ p }: { p: ProfileData }) {
  return (
    <div className="pixel-border-sm bg-cream rounded p-2">
      <div className="text-[9px] font-bold truncate">{p.display_name}</div>
      <div className="text-[8px] opacity-70">
        ❤️ tier · {p.versus_wins}W/{p.versus_losses}L
      </div>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen w-full flex flex-col items-center justify-center p-6 text-center">
      {children}
    </main>
  );
}
