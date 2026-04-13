"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import FurnitureSprite from "./FurnitureSprite";
import SpriteSheetPicker from "./SpriteSheetPicker";
import sfx from "@/lib/sfx";
import PixelRoom, { ROOM_THEMES, PETS, PetSprite } from "./PixelRoom";
import { HAIR_COUNT, SHIRT_COUNT, PANTS_COUNT, HAT_COUNT, HAT_NONE } from "./SpriteData";
import { HairTile, ShirtTile, PantsTile, HatTile } from "./SpriteAvatar";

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
  // Gamer-pack additions
  { id: "side_table", name: "Side Table", price: 4 },
  { id: "cactus", name: "Cactus", price: 5 },
  { id: "topiary", name: "Topiary", price: 5 },
  { id: "floor_lamp", name: "Floor Lamp", price: 6 },
  { id: "console", name: "Game Console", price: 9 },
  { id: "tv_stand", name: "Flat-screen TV", price: 12 },
  { id: "sofa_red", name: "Red Sofa", price: 13 },
  { id: "sofa_brown", name: "Brown Sofa", price: 13 },
  { id: "sofa_green", name: "Green Sofa", price: 13 },
  { id: "sofa_blue", name: "Blue Sofa", price: 13 },
  { id: "arcade", name: "Arcade", price: 22 },
  // ---- Gamer Pixel Pack tiles (rendered from /public/GamerPixelPack.png) ----
  { id: "sheet_heart",       name: "Heart",          price: 1 },
  { id: "sheet_diamond",     name: "Gem",            price: 2 },
  { id: "sheet_icecream",    name: "Ice Cream",      price: 2 },
  { id: "sheet_lamp_short",  name: "Table Lamp",     price: 4 },
  { id: "sheet_floor_lamp",  name: "Floor Lamp",     price: 6 },
  { id: "sheet_cactus",      name: "Cactus",         price: 5 },
  { id: "sheet_plant_potted",name: "Potted Plant",   price: 5 },
  { id: "sheet_plant_tall",  name: "Tall Plant",     price: 7 },
  { id: "sheet_console",     name: "Game Console",   price: 9 },
  { id: "sheet_chest",       name: "Treasure Chest", price: 10 },
  { id: "sheet_boat",        name: "Boat",           price: 12 },
  { id: "sheet_tv_red",      name: "TV (Red)",       price: 11 },
  { id: "sheet_tv_brown",    name: "TV (Brown)",     price: 11 },
  { id: "sheet_tv_green",    name: "TV (Green)",     price: 11 },
  { id: "sheet_tv_blue",     name: "TV (Blue)",      price: 11 },
  { id: "sheet_tv_stand",    name: "TV on Stand",    price: 13 },
  { id: "sheet_bench_red",   name: "Bench",          price: 8 },
  { id: "sheet_petbed_red",  name: "Pet Bed",        price: 6 },
  { id: "sheet_sofa_red",    name: "Red Sofa HD",    price: 14 },
  { id: "sheet_sofa_brown",  name: "Brown Sofa HD",  price: 14 },
  { id: "sheet_sofa_green",  name: "Green Sofa HD",  price: 14 },
  { id: "sheet_sofa_blue",   name: "Blue Sofa HD",   price: 14 },
];

interface FurnitureRow {
  id: string;
  item_id: string;
  x: number;
  y: number;
  placed: boolean;
  rotation: number;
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
  hiddenDecor: string[];
  // Merge a partial room update into the parent's local state. The
  // postgres_changes listener in Game.tsx skips echoes of the current
  // player's own columns, so updates made from the Store won't surface
  // unless we notify the parent directly.
  onPatch: (patch: Record<string, unknown>) => void;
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
  hiddenDecor,
  onPatch,
}: Props) {
  const [items, setItems] = useState<FurnitureRow[]>([]);
  const [wallet, setWallet] = useState(stars);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<"buy" | "edit">("buy");
  const [pendingStarter, setPendingStarter] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [boughtToast, setBoughtToast] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => setWallet(stars), [stars]);

  // Stardew-style "follow the cursor" move mode. Tapping ✋ Move on an
  // item's chip enters this mode — the item glides under the pointer
  // until the next click commits its position. Tapping outside the
  // canvas cancels.
  useEffect(() => {
    if (!movingId) return;
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const onMove = (ev: PointerEvent) => {
      const x = Math.max(0, Math.min(95, ((ev.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(95, ((ev.clientY - rect.top) / rect.height) * 100));
      // Live preview — don't commit to DB yet.
      setItems((prev) => prev.map((it) => (it.id === movingId ? { ...it, x, y } : it)));
    };
    const onClick = async (ev: PointerEvent) => {
      const x = Math.max(0, Math.min(95, ((ev.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(95, ((ev.clientY - rect.top) / rect.height) * 100));
      // Reject overlaps — keep the item where it last was if invalid.
      if (!wouldOverlap(x, y, movingId)) {
        await supabase.from("room_furniture").update({ x, y }).eq("id", movingId);
      }
      setMovingId(null);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("click", onClick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movingId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("room_furniture")
        .select("id, item_id, x, y, placed, rotation")
        .eq("room_id", roomId)
        .eq("player_number", playerNumber)
        .order("created_at", { ascending: true });
      console.log("[Store] initial furniture load", {
        roomId,
        playerNumber,
        rows: data?.length ?? 0,
        placedRows: (data ?? []).filter((r: { placed?: boolean }) => r.placed !== false).length,
        inventoryRows: (data ?? []).filter((r: { placed?: boolean }) => r.placed === false).length,
        error,
      });
      if (!cancelled) {
        // Defaults for rows that predate the placed/rotation columns.
        setItems(
          ((data as FurnitureRow[]) ?? []).map((r) => ({
            ...r,
            placed: r.placed ?? true,
            rotation: r.rotation ?? 0,
          })),
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [roomId, playerNumber]);

  const buy = async (cat: CatalogItem) => {
    console.log("[Store] buy clicked", { item: cat, wallet, roomId, playerNumber });
    if (wallet < cat.price) {
      setError(`Need ${cat.price} ⭐ — you have ${wallet}.`);
      setTimeout(() => setError(null), 2000);
      console.warn("[Store] buy aborted — not enough stars", { needed: cat.price, have: wallet });
      return;
    }
    // Optimistic: deduct stars, add a temp item
    const newStars = wallet - cat.price;
    setWallet(newStars);
    console.log("[Store] optimistic deduct", { newStars });
    // Newly bought items land in the inventory (placed: false) so the
    // user can choose where to put them. We try the full insert first
    // and fall back to a minimal insert if the optional columns
    // (placed/rotation) don't exist yet on the schema — that way the
    // store still works on databases that haven't run every migration.
    const tryInsert = async (full: boolean) =>
      supabase
        .from("room_furniture")
        .insert(
          full
            ? { room_id: roomId, player_number: playerNumber, item_id: cat.id, x: 50, y: 50, placed: false, rotation: 0 }
            : { room_id: roomId, player_number: playerNumber, item_id: cat.id, x: 50, y: 50 },
        )
        .select()
        .single();

    let { data: created, error: insertErr } = await tryInsert(true);
    console.log("[Store] insert (full) result", { data: created, error: insertErr });
    if (insertErr) {
      console.warn("[Store] full insert failed, trying fallback without placed/rotation");
      const fallback = await tryInsert(false);
      created = fallback.data;
      insertErr = fallback.error;
      console.log("[Store] insert (fallback) result", { data: created, error: insertErr });
    }
    if (insertErr || !created) {
      console.error("[Store] BUY FAILED — rolling back wallet", insertErr);
      setWallet(wallet);
      setError(`Couldn't buy: ${insertErr?.message ?? "unknown DB error"}. Run pending migrations?`);
      setTimeout(() => setError(null), 5000);
      return;
    }
    setItems((prev) => {
      const next = [...prev, { ...(created as FurnitureRow), placed: false, rotation: 0 }];
      console.log("[Store] items state after buy", {
        total: next.length,
        placed: next.filter((i) => i.placed).length,
        inventory: next.filter((i) => !i.placed).length,
        newRow: created,
      });
      return next;
    });
    const { error: starsErr } = await supabase
      .from("game_rooms")
      .update({ stars: newStars })
      .eq("id", roomId);
    console.log("[Store] stars updated in DB", { newStars, error: starsErr });
    setBoughtToast(`Bought ${cat.name} — added to 📦 Inventory`);
    sfx.buy();
    setTimeout(() => setBoughtToast(null), 2200);
    console.log("[Store] ✅ buy success", { item: cat.id, walletAfter: newStars });
  };

  const remove = async (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
    const { error } = await supabase.from("room_furniture").delete().eq("id", id);
    console.log("[Store] delete result", { id, error });
  };

  // Move an item from the room into the cabinet (kept in inventory but
  // hidden from the room canvas).
  const stowAway = async (id: string) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, placed: false } : i)));
    setSelectedId((cur) => (cur === id ? null : cur));
    const { error } = await supabase.from("room_furniture").update({ placed: false }).eq("id", id);
    console.log("[Store] stowAway → DB update", { id, placed: false, error });
    if (error) {
      setError(`Couldn't store item: ${error.message}. The 'placed' column may be missing — run pending migrations.`);
      setTimeout(() => setError(null), 5000);
    }
  };

  // Pull an item back out of the cabinet and drop it into the room at
  // a free spot.
  const placeFromCabinet = async (id: string) => {
    const { x, y } = findFreeSpot(50, 50);
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, placed: true, x, y } : i)));
    const { error } = await supabase
      .from("room_furniture")
      .update({ placed: true, x, y })
      .eq("id", id);
    console.log("[Store] placeFromCabinet → DB update", { id, placed: true, x, y, error });
    if (error) {
      // Fallback: try without `placed` (legacy schema).
      const { error: fbErr } = await supabase
        .from("room_furniture")
        .update({ x, y })
        .eq("id", id);
      console.log("[Store] placeFromCabinet fallback (no placed)", { id, error: fbErr });
      if (fbErr) {
        setError(`Couldn't place: ${error.message}`);
        setTimeout(() => setError(null), 5000);
      }
    }
  };

  // Cycle rotation in 90° steps — Stardew-style spin.
  const rotate = async (id: string) => {
    const current = items.find((i) => i.id === id);
    if (!current) return;
    const next = (current.rotation + 90) % 360;
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, rotation: next } : i)));
    const { error } = await supabase.from("room_furniture").update({ rotation: next }).eq("id", id);
    console.log("[Store] rotate → DB update", { id, rotation: next, error });
  };

  const placedItems = items.filter((i) => i.placed);
  const storedItems = items.filter((i) => !i.placed);

  // Two placed items can't sit on the same spot. We treat each piece as
  // a circle in the canvas's 0..100 coordinate space; new positions
  // closer than this radius to another item are rejected.
  const COLLISION_RADIUS = 14;
  const wouldOverlap = (x: number, y: number, ignoreId?: string): boolean =>
    placedItems.some((it) => {
      if (it.id === ignoreId) return false;
      const dx = it.x - x;
      const dy = it.y - y;
      return Math.sqrt(dx * dx + dy * dy) < COLLISION_RADIUS;
    });

  // Find a free spot near a preferred location (used when buying / re-
  // placing from the cabinet). Falls back to the preferred spot if the
  // canvas is too crowded to find an empty one in a reasonable number
  // of attempts.
  const findFreeSpot = (px: number, py: number): { x: number; y: number } => {
    for (let i = 0; i < 30; i++) {
      const x = 10 + Math.random() * 80;
      const y = 10 + Math.random() * 80;
      if (!wouldOverlap(x, y)) return { x, y };
    }
    return { x: px, y: py };
  };

  const startDrag = (e: React.PointerEvent<HTMLDivElement>, id: string) => {
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    // Snapshot of other items at drag-start so we can collision-check
    // against them. Drag-target itself is excluded via id.
    const others = placedItems.filter((it) => it.id !== id);
    const collides = (x: number, y: number) =>
      others.some((it) => Math.sqrt((it.x - x) ** 2 + (it.y - y) ** 2) < COLLISION_RADIUS);
    // Track the last position that didn't collide so we can fall back
    // to it when the pointer wanders into another item.
    let lastGood = { x: items.find((it) => it.id === id)?.x ?? 0, y: items.find((it) => it.id === id)?.y ?? 0 };
    const onMove = (ev: PointerEvent) => {
      const rawX = Math.max(0, Math.min(95, ((ev.clientX - rect.left) / rect.width) * 100));
      const rawY = Math.max(0, Math.min(95, ((ev.clientY - rect.top) / rect.height) * 100));
      if (collides(rawX, rawY)) return; // refuse to move onto another piece
      lastGood = { x: rawX, y: rawY };
      setItems((prev) => prev.map((it) => (it.id === id ? { ...it, x: rawX, y: rawY } : it)));
    };
    const onUp = async (ev: PointerEvent) => {
      el.releasePointerCapture(ev.pointerId);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      await supabase.from("room_furniture").update({ x: lastGood.x, y: lastGood.y }).eq("id", id);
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
            {process.env.NODE_ENV !== "production" && (
              <button
                onClick={() => setPickerOpen(true)}
                className="text-[10px] opacity-60 hover:opacity-100"
                title="Sprite sheet coordinate picker (dev only)"
              >
                🎯
              </button>
            )}
            <span className="text-[10px] lg:text-xs font-bold" style={{ color: "var(--pink-dark)" }}>
              {wallet} ⭐
            </span>
            <button onClick={onClose} className="text-xs opacity-60 hover:opacity-100">
              close
            </button>
          </div>
        </div>

        {error && (
          <p className="text-[9px] text-coral mb-2 text-center font-bold">{error}</p>
        )}
        {boughtToast && (
          <p className="text-[9px] text-pink-dark mb-2 text-center font-bold animate-[starsPop_0.55s_ease-out]">
            {boughtToast}
          </p>
        )}

        <div className="flex gap-1 mb-3 text-[9px] lg:text-[10px]">
          <button
            onClick={() => setTab("buy")}
            className={`pixel-border-sm rounded px-2 py-1 flex-1 ${
              tab === "buy" ? "bg-pink text-white" : "bg-cream"
            }`}
          >
            🏪 Buy
          </button>
          <button
            onClick={() => setTab("edit")}
            className={`pixel-border-sm rounded px-2 py-1 flex-1 ${
              tab === "edit" ? "bg-purple text-white" : "bg-cream"
            }`}
          >
            ✏️ Edit room
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Left panel — catalog or room editor depending on tab */}
          {tab === "buy" ? (
          <div className="space-y-2">
            {/* Inventory — items you've bought but haven't placed yet.
                Click one to drop it into your room. Hidden when empty. */}
            {storedItems.length > 0 && (
              <div className="space-y-1">
                <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60">
                  📦 INVENTORY ({storedItems.length}) — tap to place in room
                </p>
                <div className="grid grid-cols-6 gap-1 max-h-24 overflow-y-auto">
                  {storedItems.map((it) => (
                    <button
                      key={it.id}
                      onClick={() => placeFromCabinet(it.id)}
                      className="pixel-border-sm rounded p-1 bg-cream hover:bg-pink-light/30 flex items-center justify-center"
                      title={`Place ${itemById(it.item_id)?.name ?? "item"} in your room`}
                    >
                      <FurnitureSprite itemId={it.item_id} size={28} />
                    </button>
                  ))}
                </div>
              </div>
            )}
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
          ) : (
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
            <div>
              <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60 mb-1.5">BEDROOM THEME</p>
              <div className="grid grid-cols-3 gap-1.5">
                {ROOM_THEMES.map((t) => (
                  <button
                    key={t.id}
                    onClick={async () => {
                      const field = playerNumber === 1 ? "player1_room" : "player2_room";
                      onPatch({ [field]: t.id });
                      await supabase.from("game_rooms").update({ [field]: t.id }).eq("id", roomId);
                    }}
                    className={`pixel-border-sm rounded h-12 flex flex-col items-center justify-center text-[7px] ${
                      themeId === t.id ? "ring-2 ring-pink-dark scale-105" : ""
                    } hover:brightness-110`}
                    style={{ backgroundColor: t.swatch, color: "#fff", textShadow: "1px 1px 0 rgba(0,0,0,0.5)" }}
                    title={t.name}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60 mb-1.5">BODY</p>
              <div className="flex gap-1">
                {(["male", "female"] as const).map((g) => (
                  <button
                    key={g}
                    onClick={async () => {
                      const field = playerNumber === 1 ? "player1_gender" : "player2_gender";
                      onPatch({ [field]: g });
                      await supabase.from("game_rooms").update({ [field]: g }).eq("id", roomId);
                    }}
                    className={`pixel-border-sm rounded px-3 py-2 text-[9px] flex-1 ${
                      gender === g ? "bg-pink text-white" : "bg-cream"
                    }`}
                  >
                    {g === "male" ? "Male" : "Female"}
                  </button>
                ))}
              </div>
            </div>

            {([
              { label: "HAIR", field: "hair", count: HAIR_COUNT, current: hairIdx, Tile: HairTile, scale: 2 },
              { label: "SHIRT", field: "shirt", count: SHIRT_COUNT, current: shirtIdx, Tile: ShirtTile, scale: 4 },
              { label: "PANTS", field: "pants", count: PANTS_COUNT, current: pantsIdx, Tile: PantsTile, scale: 2 },
            ] as const).map(({ label, field, count, current, Tile, scale }) => (
              <div key={field}>
                <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60 mb-1.5">{label}</p>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: count }, (_, i) => (
                    <button
                      key={i}
                      onClick={async () => {
                        const col = playerNumber === 1 ? `player1_${field}` : `player2_${field}`;
                        onPatch({ [col]: i });
                        await supabase.from("game_rooms").update({ [col]: i }).eq("id", roomId);
                      }}
                      className={`shrink-0 pixel-border-sm rounded w-10 h-10 flex items-center justify-center p-0.5 ${
                        current === i ? "bg-pink-light/60 ring-2 ring-pink-dark scale-105" : "bg-cream"
                      }`}
                    >
                      {field === "pants"
                        ? <PantsTile pantsIdx={i} gender={gender} scale={scale} />
                        : field === "hair"
                        ? <HairTile hairIdx={i} scale={scale} />
                        : <ShirtTile shirtIdx={i} scale={scale} />}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div>
              <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60 mb-1.5">
                HAT <span className="opacity-50">(double-click to remove)</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: HAT_COUNT }, (_, i) => (
                  <button
                    key={i}
                    onClick={async () => {
                      const col = playerNumber === 1 ? "player1_hat" : "player2_hat";
                      onPatch({ [col]: i });
                      await supabase.from("game_rooms").update({ [col]: i }).eq("id", roomId);
                    }}
                    onDoubleClick={async () => {
                      const col = playerNumber === 1 ? "player1_hat" : "player2_hat";
                      onPatch({ [col]: HAT_NONE });
                      await supabase.from("game_rooms").update({ [col]: HAT_NONE }).eq("id", roomId);
                    }}
                    className={`shrink-0 pixel-border-sm rounded w-10 h-10 flex items-center justify-center p-0.5 ${
                      hatIdx === i ? "bg-pink-light/60 ring-2 ring-pink-dark scale-105" : "bg-cream"
                    }`}
                  >
                    <HatTile hatIdx={i} scale={2} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60 mb-1.5">PET</p>
              <div className="grid grid-cols-4 gap-1.5">
                {PETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={async () => {
                      const field = playerNumber === 1 ? "player1_pet" : "player2_pet";
                      onPatch({ [field]: p.id });
                      await supabase.from("game_rooms").update({ [field]: p.id }).eq("id", roomId);
                    }}
                    className={`pixel-border-sm rounded h-12 flex items-center justify-center bg-cream ${
                      petId === p.id ? "ring-2 ring-pink-dark scale-105" : ""
                    }`}
                    title={p.label}
                  >
                    <PetSprite petId={p.id} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60 mb-1.5">
                STARTER DECOR (tap to toggle)
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: "window", label: "Window" },
                  { id: "painting", label: "Painting" },
                  { id: "bookshelf", label: "Bookshelf" },
                  { id: "bed", label: "Bed" },
                  { id: "desk", label: "Desk / TV" },
                  { id: "rug", label: "Rug" },
                ].map((d) => {
                  const isHidden = hiddenDecor.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      onClick={async () => {
                        const next = isHidden
                          ? hiddenDecor.filter((x) => x !== d.id)
                          : [...hiddenDecor, d.id];
                        const col = playerNumber === 1 ? "player1_hidden_decor" : "player2_hidden_decor";
                        onPatch({ [col]: next });
                        await supabase.from("game_rooms").update({ [col]: next }).eq("id", roomId);
                      }}
                      className={`pixel-border-sm rounded py-2 text-[8px] lg:text-[9px] ${
                        isHidden ? "bg-gray-200 opacity-60 line-through" : "bg-cream"
                      }`}
                    >
                      {isHidden ? `+ ${d.label}` : `– ${d.label}`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60 mb-1.5">
                📦 INVENTORY ({storedItems.length})
              </p>
              {storedItems.length === 0 ? (
                <p className="text-[7px] lg:text-[9px] opacity-50">
                  Empty. Buy something from the catalog or tap a placed
                  item and hit <span className="font-bold">🗄</span> to tuck it away here.
                </p>
              ) : (
                <div className="grid grid-cols-4 gap-1.5">
                  {storedItems.map((it) => (
                    <button
                      key={it.id}
                      onClick={() => placeFromCabinet(it.id)}
                      className="pixel-border-sm rounded p-1 bg-cream hover:bg-pink-light/30 flex items-center justify-center"
                      title={`Place ${itemById(it.item_id)?.name ?? "item"} back in your room`}
                    >
                      <FurnitureSprite itemId={it.item_id} size={32} />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="text-[7px] lg:text-[9px] opacity-60">
              Theme &amp; pet sync to both players in real time. Tap a cabinet
              item to put it back in your room.
            </p>
          </div>
          )}

          {/* Decoration canvas */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60">
                YOUR ROOM
              </p>
            </div>
            {tab === "buy" && placedItems.length === 0 && (
              <p className="text-[8px] lg:text-[10px] text-center opacity-60">
                {storedItems.length > 0
                  ? "Tap an item from your inventory to drop it in the room."
                  : "Buy something on the left to start decorating!"}
              </p>
            )}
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
                  their real room, not a blank rectangle. In Edit mode
                  the starter decor (window, bookshelf, etc.) becomes
                  tap-to-hide directly from the room. */}
              <div className={tab === "buy" ? "pointer-events-none" : ""}>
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
                  hiddenDecor={hiddenDecor}
                  // In Edit mode tapping starter decor opens a confirm
                  // chip instead of disappearing it instantly. The chip
                  // gives Hide / Cancel options.
                  onStarterClick={tab === "edit" ? (id) => setPendingStarter(id) : undefined}
                />
              </div>
              {pendingStarter && (
                <div className="absolute inset-x-0 top-2 z-40 flex justify-center pointer-events-none">
                  <div className="pixel-border-sm bg-white/95 rounded px-2 py-1 flex items-center gap-2 text-[9px] lg:text-[10px] pointer-events-auto">
                    <span>Hide <b>{pendingStarter}</b>?</span>
                    <button
                      onClick={async () => {
                        const next = hiddenDecor.includes(pendingStarter)
                          ? hiddenDecor.filter((x) => x !== pendingStarter)
                          : [...hiddenDecor, pendingStarter];
                        const col = playerNumber === 1 ? "player1_hidden_decor" : "player2_hidden_decor";
                        onPatch({ [col]: next });
                        await supabase.from("game_rooms").update({ [col]: next }).eq("id", roomId);
                        setPendingStarter(null);
                      }}
                      className="pixel-btn px-2 py-0.5 bg-coral text-white rounded"
                    >
                      👁 Hide
                    </button>
                    <button
                      onClick={() => setPendingStarter(null)}
                      className="pixel-btn px-2 py-0.5 bg-gray-200 rounded"
                    >
                      ✗
                    </button>
                  </div>
                </div>
              )}
              {placedItems.map((it) => {
                const cat = itemById(it.item_id);
                if (!cat) return null;
                const isSelected = selectedId === it.id;
                return (
                  <div key={it.id}>
                    <div
                      onPointerDown={(e) => {
                        setSelectedId(it.id);
                        startDrag(e, it.id);
                      }}
                      onDoubleClick={() => remove(it.id)}
                      className={`absolute cursor-grab active:cursor-grabbing ${
                        isSelected ? "ring-2 ring-pink-dark rounded" : ""
                      }`}
                      style={{
                        left: `${it.x}%`,
                        top: `${it.y}%`,
                        transform: `translate(-50%, -50%) rotate(${it.rotation}deg)`,
                        transformOrigin: "center",
                      }}
                      title={`${cat.name} — tap to select`}
                    >
                      <FurnitureSprite itemId={it.item_id} size={48} />
                    </div>
                    {/* Stardew-style action chips above the selected
                        item: move / rotate / store / remove. */}
                    {isSelected && (
                      <div
                        className="absolute z-30 flex gap-1 pixel-border-sm bg-white/95 rounded px-1 py-1"
                        style={{
                          left: `${it.x}%`,
                          top: `${it.y}%`,
                          transform: "translate(-50%, calc(-100% - 28px))",
                        }}
                        onPointerDown={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setTimeout(() => setMovingId(it.id), 0);
                          }}
                          className="text-[12px] px-1.5 py-0.5 hover:bg-pink-light/40 rounded"
                          title="Move — follow the cursor, click to place"
                        >
                          ✋
                        </button>
                        <button
                          onClick={() => rotate(it.id)}
                          className="text-[12px] px-1.5 py-0.5 hover:bg-pink-light/40 rounded"
                          title="Rotate 90°"
                        >
                          🔄
                        </button>
                        <button
                          onClick={() => stowAway(it.id)}
                          className="text-[12px] px-1.5 py-0.5 hover:bg-pink-light/40 rounded"
                          title="Send to cabinet"
                        >
                          🗄
                        </button>
                        <button
                          onClick={() => remove(it.id)}
                          className="text-[12px] px-1.5 py-0.5 hover:bg-pink-light/40 rounded"
                          title="Remove permanently"
                        >
                          🗑
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="text-[7px] lg:text-[9px] opacity-50 text-center">
              Tap an item · ✋ move (click to place) · 🔄 rotate · 🗄 store · 🗑 remove
              {movingId ? " · click anywhere to place" : ""}
            </p>
          </div>
        </div>
      </div>
      {pickerOpen && <SpriteSheetPicker onClose={() => setPickerOpen(false)} />}
    </div>
  );
}
