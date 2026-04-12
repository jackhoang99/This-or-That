"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Treasure {
  id: string;
  room_id: string;
  player_number: number;
  gift_type: string;
  x: number;
  y: number;
  opened: boolean;
}

const GIFT_TIERS: string[][] = [
  ["🎁", "🎀", "🍰", "🌸"],
  ["💎", "🌹", "🧸", "🍫"],
  ["💍", "🍾", "⭐", "🏵"],
  ["🏆", "👑", "🌈", "🪄"],
];

function pickGift(tier: number): string {
  const set = GIFT_TIERS[Math.min(Math.max(0, tier - 1), GIFT_TIERS.length - 1)];
  return set[Math.floor(Math.random() * set.length)];
}

interface Props {
  roomId: string;
  playerNumber: 1 | 2;
  // When true and there isn't already an unopened chest for this game,
  // spawn a fresh one.
  awardOnMount: boolean;
  tier?: number;
}

// A self-contained overlay that lets each player collect and arrange
// treasure chests they've won. Clicking a closed chest reveals a gift;
// both chests and gifts can be dragged anywhere inside the container.
export default function TreasureRoom({ roomId, playerNumber, awardOnMount, tier = 1 }: Props) {
  const [items, setItems] = useState<Treasure[]>([]);
  const awardedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { data } = await supabase
        .from("room_treasures")
        .select("*")
        .eq("room_id", roomId)
        .eq("player_number", playerNumber)
        .order("created_at", { ascending: true });
      if (cancelled) return;
      setItems((data as Treasure[]) ?? []);

      if (awardOnMount && !awardedRef.current) {
        awardedRef.current = true;
        // Give them a new chest for this win; don't bother dedup'ing — each
        // win is its own reward.
        const { data: created } = await supabase
          .from("room_treasures")
          .insert({
            room_id: roomId,
            player_number: playerNumber,
            gift_type: pickGift(tier),
            x: 40 + Math.random() * 20,
            y: 40 + Math.random() * 20,
            opened: false,
          })
          .select()
          .single();
        if (created) setItems((prev) => [...prev, created as Treasure]);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [roomId, playerNumber, awardOnMount]);

  const openChest = async (id: string) => {
    setItems((prev) => prev.map((t) => (t.id === id ? { ...t, opened: true } : t)));
    await supabase.from("room_treasures").update({ opened: true }).eq("id", id);
  };

  const startDrag = (e: React.PointerEvent<HTMLDivElement>, id: string) => {
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const onMove = (ev: PointerEvent) => {
      const relX = ((ev.clientX - rect.left) / rect.width) * 100;
      const relY = ((ev.clientY - rect.top) / rect.height) * 100;
      const x = Math.max(0, Math.min(95, relX));
      const y = Math.max(0, Math.min(95, relY));
      setItems((prev) => prev.map((t) => (t.id === id ? { ...t, x, y } : t)));
    };
    const onUp = async (ev: PointerEvent) => {
      el.releasePointerCapture(ev.pointerId);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      const final = items.find((t) => t.id === id);
      const relX = ((ev.clientX - rect.left) / rect.width) * 100;
      const relY = ((ev.clientY - rect.top) / rect.height) * 100;
      const x = Math.max(0, Math.min(95, relX));
      const y = Math.max(0, Math.min(95, relY));
      if (final) {
        await supabase.from("room_treasures").update({ x, y }).eq("id", id);
      }
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
  };

  if (items.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-48 lg:h-56 bg-cream/40 pixel-border-sm rounded overflow-hidden select-none"
      style={{ touchAction: "none" }}
    >
      <div className="absolute top-1 left-2 text-[7px] opacity-50">Your treasure room</div>
      {items.map((t) => (
        <div
          key={t.id}
          onPointerDown={(e) => startDrag(e, t.id)}
          onClick={() => !t.opened && openChest(t.id)}
          className="absolute cursor-grab active:cursor-grabbing text-2xl lg:text-3xl"
          style={{ left: `${t.x}%`, top: `${t.y}%`, transform: "translate(-50%, -50%)" }}
          title={t.opened ? "Drag me!" : "Click to open"}
        >
          {t.opened ? t.gift_type : "🎁"}
        </div>
      ))}
    </div>
  );
}
