"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import FurnitureSprite from "./FurnitureSprite";
import PixelRoom from "./PixelRoom";

interface CatalogItem {
  id: string;
  name: string;
  price: number;
}

const CATALOG: CatalogItem[] = [
  { id: "candle", name: "Candle", price: 1 },
  { id: "balloon", name: "Balloon", price: 1 },
  { id: "lamp", name: "Lamp", price: 2 },
  { id: "plant", name: "Plant", price: 3 },
  { id: "rug", name: "Rug", price: 3 },
  { id: "painting", name: "Painting", price: 4 },
  { id: "mirror", name: "Mirror", price: 4 },
  { id: "desk", name: "Chair", price: 4 },
  { id: "couch", name: "Couch", price: 5 },
  { id: "books", name: "Bookshelf", price: 5 },
  { id: "clock", name: "Clock", price: 6 },
  { id: "guitar", name: "Guitar", price: 7 },
  { id: "tv", name: "TV", price: 8 },
  { id: "bed", name: "Bed", price: 10 },
  { id: "fish", name: "Aquarium", price: 12 },
  { id: "piano", name: "Piano", price: 15 },
  { id: "fireplace", name: "Fireplace", price: 18 },
  { id: "trophy", name: "Trophy", price: 20 },
];

interface FurnitureRow {
  id: string;
  item_id: string;
  x: number;
  y: number;
}

interface Props {
  roomId: string;
  playerNumber: 1 | 2;
  stars: number;
  onClose: () => void;
  // Room display data so the catalog canvas shows the player's actual
  // pixel bedroom (theme + character + pet) as the backdrop, instead of
  // an empty rectangle.
  themeId: string;
  petId: string;
  gender: "male" | "female";
  hairIdx: number;
  shirtIdx: number;
  pantsIdx: number;
  hatIdx: number;
  playerName: string;
  heartScore: number;
}

const itemById = (id: string) => CATALOG.find((c) => c.id === id);

// Side-by-side store: catalog on the left, your room canvas on the right.
// Click a catalog item → spend stars and drop the item into the room.
// Drag any placed item to reposition it; long-press to remove.
export default function Store({
  roomId,
  playerNumber,
  stars,
  onClose,
  themeId,
  petId,
  gender,
  hairIdx,
  shirtIdx,
  pantsIdx,
  hatIdx,
  playerName,
  heartScore,
}: Props) {
  const [items, setItems] = useState<FurnitureRow[]>([]);
  const [wallet, setWallet] = useState(stars);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => setWallet(stars), [stars]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("room_furniture")
        .select("id, item_id, x, y")
        .eq("room_id", roomId)
        .eq("player_number", playerNumber)
        .order("created_at", { ascending: true });
      if (!cancelled) setItems((data as FurnitureRow[]) ?? []);
    })();
    return () => {
      cancelled = true;
    };
  }, [roomId, playerNumber]);

  const buy = async (cat: CatalogItem) => {
    if (wallet < cat.price) {
      setError(`Need ${cat.price} ⭐ — you have ${wallet}.`);
      setTimeout(() => setError(null), 2000);
      return;
    }
    // Optimistic: deduct stars, add a temp item
    const newStars = wallet - cat.price;
    setWallet(newStars);
    const { data: created } = await supabase
      .from("room_furniture")
      .insert({
        room_id: roomId,
        player_number: playerNumber,
        item_id: cat.id,
        x: 30 + Math.random() * 40,
        y: 30 + Math.random() * 40,
      })
      .select()
      .single();
    if (created) setItems((prev) => [...prev, created as FurnitureRow]);
    await supabase.from("game_rooms").update({ stars: newStars }).eq("id", roomId);
  };

  const remove = async (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
    await supabase.from("room_furniture").delete().eq("id", id);
  };

  const startDrag = (e: React.PointerEvent<HTMLDivElement>, id: string) => {
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const onMove = (ev: PointerEvent) => {
      const x = Math.max(0, Math.min(95, ((ev.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(95, ((ev.clientY - rect.top) / rect.height) * 100));
      setItems((prev) => prev.map((it) => (it.id === id ? { ...it, x, y } : it)));
    };
    const onUp = async (ev: PointerEvent) => {
      el.releasePointerCapture(ev.pointerId);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      const x = Math.max(0, Math.min(95, ((ev.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(95, ((ev.clientY - rect.top) / rect.height) * 100));
      await supabase.from("room_furniture").update({ x, y }).eq("id", id);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3" onClick={onClose}>
      <div
        className="pixel-border bg-white/95 rounded-lg p-4 w-full max-w-3xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold" style={{ color: "var(--pink-dark)" }}>
            🏪 Store
          </h2>
          <div className="flex items-center gap-3">
            <span className="text-[10px] lg:text-xs font-bold" style={{ color: "var(--pink-dark)" }}>
              {wallet} ⭐
            </span>
            <button onClick={onClose} className="text-xs opacity-60 hover:opacity-100">
              close
            </button>
          </div>
        </div>

        {error && (
          <p className="text-[9px] text-coral mb-2 text-center">{error}</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Catalog */}
          <div className="space-y-2">
            <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60">CATALOG</p>
            <div className="grid grid-cols-3 gap-1.5 max-h-[60vh] overflow-y-auto pr-1">
              {CATALOG.map((cat) => {
                const canAfford = wallet >= cat.price;
                return (
                  <button
                    key={cat.id}
                    onClick={() => buy(cat)}
                    disabled={!canAfford}
                    className={`pixel-border-sm rounded p-2 flex flex-col items-center text-[7px] lg:text-[9px] transition ${
                      canAfford ? "bg-cream hover:bg-pink-light/30" : "bg-gray-100 opacity-50"
                    }`}
                    title={`${cat.name} — ${cat.price} ⭐`}
                  >
                    <div className="h-10 lg:h-12 flex items-center justify-center">
                      <FurnitureSprite itemId={cat.id} size={36} />
                    </div>
                    <div className="opacity-70 mt-0.5 truncate w-full text-center">{cat.name}</div>
                    <div className="font-bold" style={{ color: "var(--pink-dark)" }}>
                      {cat.price} ⭐
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Decoration canvas */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60">
                YOUR ROOM
              </p>
              {selectedId && (
                <button
                  onClick={() => remove(selectedId)}
                  className="pixel-btn px-2 py-1 text-[8px] lg:text-[10px] bg-coral text-white rounded"
                >
                  🗑 Remove
                </button>
              )}
            </div>
            <div
              ref={containerRef}
              onPointerDown={(e) => {
                // Tap on empty canvas → deselect.
                if (e.target === e.currentTarget) setSelectedId(null);
              }}
              className="relative w-full select-none"
              style={{ touchAction: "none" }}
            >
              {/* The actual pixel bedroom (theme + character + pet) sits
                  underneath as the backdrop so users decorate inside
                  their real room, not a blank rectangle. */}
              <div className="pointer-events-none">
                <PixelRoom
                  themeId={themeId}
                  petId={petId}
                  gender={gender}
                  hairIdx={hairIdx}
                  shirtIdx={shirtIdx}
                  pantsIdx={pantsIdx}
                  hatIdx={hatIdx}
                  playerName={playerName}
                  isMe
                  hideNameTag
                  heartScore={heartScore}
                />
              </div>
              {items.length === 0 && (
                <p className="absolute top-2 left-0 right-0 flex items-center justify-center text-[8px] opacity-60 text-center px-3 pointer-events-none">
                  Buy something on the left to start decorating!
                </p>
              )}
              {items.map((it) => {
                const cat = itemById(it.item_id);
                if (!cat) return null;
                const isSelected = selectedId === it.id;
                return (
                  <div
                    key={it.id}
                    onPointerDown={(e) => {
                      setSelectedId(it.id);
                      startDrag(e, it.id);
                    }}
                    onDoubleClick={() => remove(it.id)}
                    className={`absolute cursor-grab active:cursor-grabbing ${
                      isSelected ? "ring-2 ring-pink-dark rounded" : ""
                    }`}
                    style={{ left: `${it.x}%`, top: `${it.y}%`, transform: "translate(-50%, -50%)" }}
                    title={`${cat.name} — tap to select, drag to move, double-click or use Remove to delete`}
                  >
                    <FurnitureSprite itemId={it.item_id} size={48} />
                  </div>
                );
              })}
            </div>
            <p className="text-[7px] lg:text-[9px] opacity-50 text-center">
              Tap an item to select · drag to move · Remove or double-click to delete
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
