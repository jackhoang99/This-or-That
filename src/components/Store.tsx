"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import FurnitureSprite from "./FurnitureSprite";
import SpriteSheetPicker from "./SpriteSheetPicker";
import sfx from "@/lib/sfx";
import PixelRoom, { ROOM_THEMES, PETS, PetSprite } from "./PixelRoom";
import { HAIR_COUNT, SHIRT_COUNT, PANTS_COUNT, HAT_COUNT, HAT_NONE } from "./SpriteData";
import SpriteAvatar, { HairTile, ShirtTile, PantsTile, HatTile } from "./SpriteAvatar";

// =============================================================================
// Catalogs
// =============================================================================

export interface CatalogItem {
  id: string;
  name: string;
  price: number;
  category: "living" | "bedroom" | "lighting" | "tech" | "plants" | "decor";
}

export const FURNITURE: CatalogItem[] = [
  { id: "couch", name: "Couch", price: 5, category: "living" },
  { id: "side_table", name: "Side Table", price: 4, category: "living" },
  { id: "desk", name: "Chair", price: 4, category: "living" },
  { id: "rug", name: "Rug", price: 3, category: "living" },
  { id: "sheet_sofa_red", name: "Red Sofa HD", price: 14, category: "living" },
  { id: "sheet_sofa_brown", name: "Brown Sofa HD", price: 14, category: "living" },
  { id: "sheet_sofa_green", name: "Green Sofa HD", price: 14, category: "living" },
  { id: "sheet_sofa_blue", name: "Blue Sofa HD", price: 14, category: "living" },
  { id: "sofa_red", name: "Red Sofa", price: 13, category: "living" },
  { id: "sofa_brown", name: "Brown Sofa", price: 13, category: "living" },
  { id: "sofa_green", name: "Green Sofa", price: 13, category: "living" },
  { id: "sofa_blue", name: "Blue Sofa", price: 13, category: "living" },
  { id: "sheet_bench_red", name: "Bench", price: 8, category: "living" },
  { id: "bed", name: "Bed", price: 10, category: "bedroom" },
  { id: "mirror", name: "Mirror", price: 4, category: "bedroom" },
  { id: "books", name: "Bookshelf", price: 5, category: "bedroom" },
  { id: "clock", name: "Clock", price: 6, category: "bedroom" },
  { id: "painting", name: "Painting", price: 4, category: "bedroom" },
  { id: "lamp", name: "Lamp", price: 2, category: "lighting" },
  { id: "candle", name: "Candle", price: 1, category: "lighting" },
  { id: "floor_lamp", name: "Floor Lamp", price: 6, category: "lighting" },
  { id: "sheet_lamp_short", name: "Table Lamp", price: 4, category: "lighting" },
  { id: "sheet_floor_lamp", name: "Floor Lamp", price: 6, category: "lighting" },
  { id: "fireplace", name: "Fireplace", price: 18, category: "lighting" },
  { id: "tv", name: "TV", price: 8, category: "tech" },
  { id: "tv_stand", name: "Flat-screen TV", price: 12, category: "tech" },
  { id: "sheet_tv_stand", name: "TV on Stand", price: 13, category: "tech" },
  { id: "sheet_tv_red", name: "TV (Red)", price: 11, category: "tech" },
  { id: "sheet_tv_brown", name: "TV (Brown)", price: 11, category: "tech" },
  { id: "sheet_tv_green", name: "TV (Green)", price: 11, category: "tech" },
  { id: "sheet_tv_blue", name: "TV (Blue)", price: 11, category: "tech" },
  { id: "console", name: "Game Console", price: 9, category: "tech" },
  { id: "sheet_console", name: "Game Console", price: 9, category: "tech" },
  { id: "arcade", name: "Arcade", price: 22, category: "tech" },
  { id: "piano", name: "Piano", price: 15, category: "tech" },
  { id: "guitar", name: "Guitar", price: 7, category: "tech" },
  { id: "fish", name: "Aquarium", price: 12, category: "tech" },
  { id: "plant", name: "Plant", price: 3, category: "plants" },
  { id: "cactus", name: "Cactus", price: 5, category: "plants" },
  { id: "topiary", name: "Topiary", price: 5, category: "plants" },
  { id: "sheet_cactus", name: "Cactus", price: 5, category: "plants" },
  { id: "sheet_plant_potted", name: "Potted Plant", price: 5, category: "plants" },
  { id: "sheet_plant_tall", name: "Tall Plant", price: 7, category: "plants" },
  { id: "balloon", name: "Balloon", price: 1, category: "decor" },
  { id: "sheet_heart", name: "Heart", price: 1, category: "decor" },
  { id: "sheet_diamond", name: "Gem", price: 2, category: "decor" },
  { id: "sheet_icecream", name: "Ice Cream", price: 2, category: "decor" },
  { id: "sheet_boat", name: "Boat", price: 12, category: "decor" },
  { id: "sheet_chest", name: "Treasure Chest", price: 10, category: "decor" },
  { id: "trophy", name: "Trophy", price: 20, category: "decor" },
  { id: "sheet_petbed_red", name: "Pet Bed", price: 6, category: "decor" },
];
const FURNITURE_BY_ID = new Map(FURNITURE.map((f) => [f.id, f]));

// Fashion item pricing — fixed per category for simplicity.
const FASHION_PRICE = { hair: 3, shirt: 4, pants: 3, hat: 3 };

// =============================================================================
// Types
// =============================================================================

interface FurnitureRow {
  id: string;
  item_id: string;
  x: number;
  y: number;
  placed: boolean;
  rotation: number;
}

type Tab = "furniture" | "fashion" | "room" | "themes";

interface Props {
  roomId: string;
  playerNumber: 1 | 2;
  stars: number;
  onClose: () => void;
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
  ownedFashion: string[];
  onPatch: (patch: Record<string, unknown>) => void;
}

// =============================================================================
// Main component
// =============================================================================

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
  ownedFashion,
  onPatch,
}: Props) {
  const [tab, setTab] = useState<Tab>("furniture");
  const [items, setItems] = useState<FurnitureRow[]>([]);
  const [wallet, setWallet] = useState(stars);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pendingStarter, setPendingStarter] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [catCategory, setCatCategory] = useState<"all" | CatalogItem["category"]>("all");
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Fashion preview is decoupled from ownership/equip. These fields only
  // drive the mannequin — nothing gets committed until the user actually
  // buys an item (which also auto-equips).
  const [preview, setPreview] = useState({
    gender, hair: hairIdx, shirt: shirtIdx, pants: pantsIdx, hat: hatIdx,
  });
  useEffect(() => {
    setPreview({ gender, hair: hairIdx, shirt: shirtIdx, pants: pantsIdx, hat: hatIdx });
  }, [gender, hairIdx, shirtIdx, pantsIdx, hatIdx]);

  const hasFashionPreview =
    preview.gender !== gender ||
    preview.hair !== hairIdx ||
    preview.shirt !== shirtIdx ||
    preview.pants !== pantsIdx ||
    preview.hat !== hatIdx;

  useEffect(() => setWallet(stars), [stars]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("room_furniture")
        .select("id, item_id, x, y, placed, rotation")
        .eq("room_id", roomId)
        .eq("player_number", playerNumber)
        .order("created_at", { ascending: true });
      if (!cancelled) {
        setItems(
          ((data as FurnitureRow[]) ?? []).map((r) => ({
            ...r,
            placed: r.placed ?? true,
            rotation: r.rotation ?? 0,
          })),
        );
      }
    })();
    return () => { cancelled = true; };
  }, [roomId, playerNumber]);

  const placedItems = useMemo(() => items.filter((i) => i.placed), [items]);
  const storedItems = useMemo(() => items.filter((i) => !i.placed), [items]);

  const COLLISION_RADIUS = 14;
  const wouldOverlap = (x: number, y: number, ignoreId?: string): boolean =>
    placedItems.some((it) => {
      if (it.id === ignoreId) return false;
      const dx = it.x - x;
      const dy = it.y - y;
      return Math.sqrt(dx * dx + dy * dy) < COLLISION_RADIUS;
    });
  const findFreeSpot = (px: number, py: number): { x: number; y: number } => {
    for (let i = 0; i < 30; i++) {
      const x = 10 + Math.random() * 80;
      const y = 10 + Math.random() * 80;
      if (!wouldOverlap(x, y)) return { x, y };
    }
    return { x: px, y: py };
  };

  const flashToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  // ---- Furniture buy ---------------------------------------------------

  const buyFurniture = async (cat: CatalogItem) => {
    if (wallet < cat.price) {
      setError(`Need ${cat.price} ⭐ — you have ${wallet}.`);
      setTimeout(() => setError(null), 2000);
      return;
    }
    const newStars = wallet - cat.price;
    setWallet(newStars);
    const tryInsert = async (full: boolean) =>
      supabase.from("room_furniture").insert(
        full
          ? { room_id: roomId, player_number: playerNumber, item_id: cat.id, x: 50, y: 50, placed: false, rotation: 0 }
          : { room_id: roomId, player_number: playerNumber, item_id: cat.id, x: 50, y: 50 },
      ).select().single();
    let { data: created, error: insertErr } = await tryInsert(true);
    if (insertErr) {
      const fb = await tryInsert(false);
      created = fb.data;
      insertErr = fb.error;
    }
    if (insertErr || !created) {
      setWallet(wallet);
      setError(`Couldn't buy: ${insertErr?.message ?? "unknown DB error"}`);
      setTimeout(() => setError(null), 5000);
      return;
    }
    setItems((prev) => [...prev, { ...(created as FurnitureRow), placed: false, rotation: 0 }]);
    await supabase.from("game_rooms").update({ stars: newStars }).eq("id", roomId);
    sfx.buy();
    flashToast(`✨ Bought ${cat.name} — find it in My Room → Inventory`);
  };

  // ---- Fashion buy + equip --------------------------------------------

  const buyFashion = async (itemId: string, kind: "hair" | "shirt" | "pants" | "hat") => {
    const price = FASHION_PRICE[kind];
    if (wallet < price) {
      setError(`Need ${price} ⭐ — you have ${wallet}.`);
      setTimeout(() => setError(null), 2000);
      return;
    }
    if (ownedFashion.includes(itemId)) {
      // Already owned — just equip via onPatch.
      await equipFashion(itemId, kind);
      return;
    }
    const newStars = wallet - price;
    setWallet(newStars);
    const nextOwned = [...ownedFashion, itemId];
    const ownedCol = playerNumber === 1 ? "player1_owned_fashion" : "player2_owned_fashion";
    onPatch({ [ownedCol]: nextOwned });
    const { error: updErr } = await supabase
      .from("game_rooms")
      .update({ [ownedCol]: nextOwned, stars: newStars })
      .eq("id", roomId);
    if (updErr) {
      setWallet(wallet);
      setError(`Couldn't buy: ${updErr.message}`);
      setTimeout(() => setError(null), 5000);
      return;
    }
    sfx.buy();
    await equipFashion(itemId, kind);
    flashToast(`🎀 Unlocked ${itemId.replace(/_/g, " ")}!`);
  };

  const equipFashion = async (itemId: string, kind: "hair" | "shirt" | "pants" | "hat") => {
    const idx = itemId === "hat_none" ? HAT_NONE : parseInt(itemId.split("_")[1] ?? "0", 10);
    const col = playerNumber === 1 ? `player1_${kind}` : `player2_${kind}`;
    onPatch({ [col]: idx });
    await supabase.from("game_rooms").update({ [col]: idx }).eq("id", roomId);
    sfx.click();
  };

  const isOwned = (id: string) => ownedFashion.includes(id);
  const idFor = (kind: "hair" | "shirt" | "pants" | "hat", i: number) =>
    kind === "hat" && i === HAT_NONE ? "hat_none" : `${kind}_${i}`;

  // ---- Placed item actions ---------------------------------------------

  const remove = async (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
    await supabase.from("room_furniture").delete().eq("id", id);
  };
  const stowAway = async (id: string) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, placed: false } : i)));
    setSelectedId((cur) => (cur === id ? null : cur));
    const { error } = await supabase.from("room_furniture").update({ placed: false }).eq("id", id);
    if (error) {
      setError(`Couldn't store: ${error.message}`);
      setTimeout(() => setError(null), 4000);
    }
  };
  const placeFromCabinet = async (id: string) => {
    const { x, y } = findFreeSpot(50, 50);
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, placed: true, x, y } : i)));
    const { error } = await supabase
      .from("room_furniture")
      .update({ placed: true, x, y })
      .eq("id", id);
    if (error) await supabase.from("room_furniture").update({ x, y }).eq("id", id);
  };
  const rotate = async (id: string) => {
    const current = items.find((i) => i.id === id);
    if (!current) return;
    const next = (current.rotation + 90) % 360;
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, rotation: next } : i)));
    await supabase.from("room_furniture").update({ rotation: next }).eq("id", id);
  };

  // Click outside a placed furniture item (or its action toolbar)
  // deselects it, closing the ✋ / 🔄 / 🗄 / 🗑 popover. The visible
  // selected ring is marked with `data-furn-toolbar` / `data-furn-item`
  // so we can test whether the click landed inside either.
  useEffect(() => {
    if (!selectedId) return;
    const onDocClick = (ev: MouseEvent) => {
      const target = ev.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("[data-furn-item], [data-furn-toolbar]")) return;
      setSelectedId(null);
    };
    // Delay one tick so the click that selected the item doesn't
    // immediately clear it via bubbling.
    const t = setTimeout(() => {
      window.addEventListener("click", onDocClick);
    }, 0);
    return () => {
      clearTimeout(t);
      window.removeEventListener("click", onDocClick);
    };
  }, [selectedId]);

  // ---- Moving / dragging -----------------------------------------------

  useEffect(() => {
    if (!movingId) return;
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const onMove = (ev: PointerEvent) => {
      const x = Math.max(0, Math.min(95, ((ev.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(95, ((ev.clientY - rect.top) / rect.height) * 100));
      setItems((prev) => prev.map((it) => (it.id === movingId ? { ...it, x, y } : it)));
    };
    const onClick = async (ev: PointerEvent) => {
      const x = Math.max(0, Math.min(95, ((ev.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(95, ((ev.clientY - rect.top) / rect.height) * 100));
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

  const startDrag = (e: React.PointerEvent<HTMLDivElement>, id: string) => {
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const others = placedItems.filter((it) => it.id !== id);
    const collides = (x: number, y: number) =>
      others.some((it) => Math.sqrt((it.x - x) ** 2 + (it.y - y) ** 2) < COLLISION_RADIUS);
    let lastGood = {
      x: items.find((it) => it.id === id)?.x ?? 0,
      y: items.find((it) => it.id === id)?.y ?? 0,
    };
    const onMove = (ev: PointerEvent) => {
      const rawX = Math.max(0, Math.min(95, ((ev.clientX - rect.left) / rect.width) * 100));
      const rawY = Math.max(0, Math.min(95, ((ev.clientY - rect.top) / rect.height) * 100));
      if (collides(rawX, rawY)) return;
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

  const setTheme = async (id: string) => {
    const field = playerNumber === 1 ? "player1_room" : "player2_room";
    onPatch({ [field]: id });
    await supabase.from("game_rooms").update({ [field]: id }).eq("id", roomId);
  };
  const setPet = async (id: string) => {
    const field = playerNumber === 1 ? "player1_pet" : "player2_pet";
    onPatch({ [field]: id });
    await supabase.from("game_rooms").update({ [field]: id }).eq("id", roomId);
  };

  const showRoomCanvas = tab === "room";
  const showMannequin = tab === "fashion" || tab === "themes";

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-2 sm:p-3"
      onClick={onClose}
    >
      <div
        className="pixel-border bg-white/95 rounded-lg p-3 sm:p-4 w-full max-w-3xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold" style={{ color: "var(--pink-dark)" }}>🏪 Store</h2>
          <div className="flex items-center gap-2 text-[10px] lg:text-xs">
            {process.env.NODE_ENV !== "production" && (
              <button onClick={() => setPickerOpen(true)} title="Sprite coords (dev)">🎯</button>
            )}
            <span className="font-bold" style={{ color: "var(--pink-dark)" }}>{wallet} ⭐</span>
            <button onClick={onClose} className="opacity-60 hover:opacity-100">close</button>
          </div>
        </div>

        {error && <p className="text-[9px] text-coral mb-2 text-center font-bold">{error}</p>}
        {toast && (
          <p className="text-[9px] text-pink-dark mb-2 text-center font-bold animate-[starsPop_0.55s_ease-out]">
            {toast}
          </p>
        )}

        {/* Tab bar — 2×2 grid on mobile, single row on desktop. No
            horizontal scroll. Each pill has icon + label. */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-3 text-[9px] lg:text-[11px]">
          {[
            { k: "furniture", icon: "🪑", label: "Furniture" },
            { k: "fashion",   icon: "👗", label: "Fashion" },
            { k: "room",      icon: "🛏", label: "My Room" },
            { k: "themes",    icon: "🎨", label: "Themes" },
          ].map(({ k, icon, label }) => (
            <button
              key={k}
              onClick={() => setTab(k as Tab)}
              className={`pixel-border-sm rounded py-2 px-1 flex items-center justify-center gap-1 ${
                tab === k ? "bg-pink text-white" : "bg-cream hover:bg-pink-light/30"
              }`}
            >
              <span>{icon}</span>
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className={`grid gap-3 ${showRoomCanvas || showMannequin ? "sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}`}>
          {/* Left column — tab content */}
          <div className="space-y-2">
            {tab === "furniture" && (
              <FurnitureTab
                wallet={wallet}
                catCategory={catCategory}
                onCategoryChange={setCatCategory}
                onBuy={buyFurniture}
                storedCount={storedItems.length}
              />
            )}

            {tab === "fashion" && (
              <FashionTab
                preview={preview}
                setPreview={setPreview}
                ownedFashion={ownedFashion}
                wallet={wallet}
                currentGender={gender}
                currentHair={hairIdx}
                currentShirt={shirtIdx}
                currentPants={pantsIdx}
                currentHat={hatIdx}
                isOwned={isOwned}
                idFor={idFor}
                onBuy={buyFashion}
                onEquip={equipFashion}
                onApplyGender={async (g) => {
                  const col = playerNumber === 1 ? "player1_gender" : "player2_gender";
                  onPatch({ [col]: g });
                  await supabase.from("game_rooms").update({ [col]: g }).eq("id", roomId);
                }}
                hasPreview={hasFashionPreview}
                onResetPreview={() =>
                  setPreview({ gender, hair: hairIdx, shirt: shirtIdx, pants: pantsIdx, hat: hatIdx })
                }
              />
            )}

            {tab === "room" && (
              <MyRoomTab
                storedItems={storedItems}
                onPlaceFromCabinet={placeFromCabinet}
                hiddenDecor={hiddenDecor}
                onToggleDecor={async (id) => {
                  const next = hiddenDecor.includes(id)
                    ? hiddenDecor.filter((x) => x !== id)
                    : [...hiddenDecor, id];
                  const col = playerNumber === 1 ? "player1_hidden_decor" : "player2_hidden_decor";
                  onPatch({ [col]: next });
                  await supabase.from("game_rooms").update({ [col]: next }).eq("id", roomId);
                }}
                hasPlaced={placedItems.length > 0}
              />
            )}

            {tab === "themes" && (
              <ThemesTab
                themeId={themeId}
                petId={petId}
                onSelectTheme={setTheme}
                onSelectPet={setPet}
              />
            )}
          </div>

          {/* Right column — preview panel (room or mannequin) */}
          {(showRoomCanvas || showMannequin) && (
            <div className={`${showRoomCanvas ? "" : "hidden sm:block"} space-y-2`}>
              <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60">
                {showRoomCanvas ? "YOUR ROOM" : "PREVIEW"}
              </p>
              <div
                ref={containerRef}
                onPointerDown={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}
                className="relative w-full select-none"
                style={{ touchAction: "none" }}
              >
                <div className={tab === "room" ? "" : "pointer-events-none"}>
                  <PixelRoom
                    themeId={themeId}
                    petId={petId}
                    gender={tab === "fashion" ? preview.gender : gender}
                    hairIdx={tab === "fashion" ? preview.hair : hairIdx}
                    shirtIdx={tab === "fashion" ? preview.shirt : shirtIdx}
                    pantsIdx={tab === "fashion" ? preview.pants : pantsIdx}
                    hatIdx={tab === "fashion" ? preview.hat : hatIdx}
                    playerName={playerName}
                    isMe
                    hideNameTag
                    heartScore={heartScore}
                    hiddenDecor={hiddenDecor}
                    onStarterClick={tab === "room" ? (id) => setPendingStarter(id) : undefined}
                  />
                </div>
                {/* Themes tab shows the same placed furniture as My Room,
                    but read-only (no drag / select / rotate). Mirrors
                    the lobby preview so the user can judge a theme
                    swap against their actual decor. */}
                {tab === "themes" && (
                  <>
                    {placedItems.map((it) => (
                      <div
                        key={it.id}
                        className="absolute pointer-events-none"
                        style={{
                          left: `${it.x}%`,
                          top: `${it.y}%`,
                          transform: `translate(-50%, -50%) rotate(${it.rotation}deg)`,
                        }}
                      >
                        <FurnitureSprite itemId={it.item_id} size={48} />
                      </div>
                    ))}
                  </>
                )}

                {showRoomCanvas && (
                  <>
                    {pendingStarter && (
                      <div className="absolute inset-x-0 top-2 z-40 flex justify-center pointer-events-none">
                        <div className="pixel-border-sm bg-white/95 rounded px-2 py-1 flex items-center gap-2 text-[9px] pointer-events-auto">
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
                          >👁 Hide</button>
                          <button onClick={() => setPendingStarter(null)} className="pixel-btn px-2 py-0.5 bg-gray-200 rounded">✗</button>
                        </div>
                      </div>
                    )}
                    {placedItems.map((it) => {
                      const cat = FURNITURE_BY_ID.get(it.item_id);
                      if (!cat) return null;
                      const isSelected = selectedId === it.id;
                      return (
                        <div key={it.id}>
                          <div
                            data-furn-item
                            onPointerDown={(e) => { setSelectedId(it.id); startDrag(e, it.id); }}
                            onDoubleClick={() => remove(it.id)}
                            className={`absolute cursor-grab active:cursor-grabbing ${isSelected ? "ring-2 ring-pink-dark rounded" : ""}`}
                            style={{ left: `${it.x}%`, top: `${it.y}%`, transform: `translate(-50%, -50%) rotate(${it.rotation}deg)` }}
                            title={cat.name}
                          >
                            <FurnitureSprite itemId={it.item_id} size={48} />
                          </div>
                          {isSelected && (
                            <div
                              data-furn-toolbar
                              className="absolute z-30 flex gap-1 pixel-border-sm bg-white/95 rounded px-1 py-1"
                              style={{ left: `${it.x}%`, top: `${it.y}%`, transform: "translate(-50%, calc(-100% - 28px))" }}
                              onPointerDown={(e) => e.stopPropagation()}
                            >
                              <button onClick={(e) => { e.stopPropagation(); setTimeout(() => setMovingId(it.id), 0); }} className="px-1.5 py-0.5 hover:bg-pink-light/40 rounded" title="Move">✋</button>
                              <button onClick={() => rotate(it.id)} className="px-1.5 py-0.5 hover:bg-pink-light/40 rounded" title="Rotate">🔄</button>
                              <button onClick={() => stowAway(it.id)} className="px-1.5 py-0.5 hover:bg-pink-light/40 rounded" title="Store">🗄</button>
                              <button onClick={() => remove(it.id)} className="px-1.5 py-0.5 hover:bg-pink-light/40 rounded" title="Remove">🗑</button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
              {showRoomCanvas && (
                <p className="text-[7px] lg:text-[9px] opacity-50 text-center">
                  Tap item · drag to move · ✋ move · 🔄 rotate · 🗄 store · 🗑 remove
                  {movingId ? " · click to place" : ""}
                </p>
              )}
              {showMannequin && tab === "fashion" && hasFashionPreview && (
                <p className="text-[8px] lg:text-[9px] text-center opacity-70">
                  ✨ Previewing — like it? Buy it below to keep it.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {pickerOpen && <SpriteSheetPicker onClose={() => setPickerOpen(false)} />}
    </div>
  );
}

// =============================================================================
// Tab components
// =============================================================================

function FurnitureTab({
  wallet,
  catCategory,
  onCategoryChange,
  onBuy,
  storedCount,
}: {
  wallet: number;
  catCategory: "all" | CatalogItem["category"];
  onCategoryChange: (c: "all" | CatalogItem["category"]) => void;
  onBuy: (cat: CatalogItem) => void;
  storedCount: number;
}) {
  const categories: { id: "all" | CatalogItem["category"]; label: string }[] = [
    { id: "all", label: "All" },
    { id: "living", label: "Living" },
    { id: "bedroom", label: "Bedroom" },
    { id: "lighting", label: "Lighting" },
    { id: "tech", label: "Tech" },
    { id: "plants", label: "Plants" },
    { id: "decor", label: "Decor" },
  ];
  const visible = FURNITURE.filter(
    (f) => catCategory === "all" || f.category === catCategory,
  );
  return (
    <div className="space-y-2">
      {storedCount > 0 && (
        <p className="text-[8px] lg:text-[10px] opacity-70">
          📦 {storedCount} owned item{storedCount === 1 ? "" : "s"} waiting in
          <b> My Room → Inventory</b>.
        </p>
      )}
      {/* Category pills — wrap to two rows on small screens. */}
      <div className="flex flex-wrap gap-1 text-[8px] lg:text-[9px]">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => onCategoryChange(c.id)}
            className={`pixel-border-sm rounded px-2 py-1 ${
              catCategory === c.id ? "bg-purple text-white" : "bg-cream"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-[55vh] overflow-y-auto pr-1">
        {visible.map((cat) => {
          const canAfford = wallet >= cat.price;
          return (
            <button
              key={cat.id}
              onClick={() => onBuy(cat)}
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
              <div className="font-bold" style={{ color: "var(--pink-dark)" }}>{cat.price} ⭐</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function FashionTab({
  preview,
  setPreview,
  ownedFashion,
  wallet,
  currentGender,
  currentHair,
  currentShirt,
  currentPants,
  currentHat,
  isOwned,
  idFor,
  onBuy,
  onEquip,
  onApplyGender,
  hasPreview,
  onResetPreview,
}: {
  preview: { gender: "male" | "female"; hair: number; shirt: number; pants: number; hat: number };
  setPreview: React.Dispatch<React.SetStateAction<{ gender: "male" | "female"; hair: number; shirt: number; pants: number; hat: number }>>;
  ownedFashion: string[];
  wallet: number;
  currentGender: "male" | "female";
  currentHair: number;
  currentShirt: number;
  currentPants: number;
  currentHat: number;
  isOwned: (id: string) => boolean;
  idFor: (kind: "hair" | "shirt" | "pants" | "hat", i: number) => string;
  onBuy: (itemId: string, kind: "hair" | "shirt" | "pants" | "hat") => void;
  onEquip: (itemId: string, kind: "hair" | "shirt" | "pants" | "hat") => void;
  onApplyGender: (g: "male" | "female") => void;
  hasPreview: boolean;
  onResetPreview: () => void;
}) {
  void ownedFashion;
  const [sub, setSub] = useState<"hair" | "hat" | "shirt" | "pants" | "body">("hair");

  const renderGrid = (kind: "hair" | "hat" | "shirt" | "pants", count: number, scale: number, cols: string) => (
    <div className={`grid ${cols} gap-1 max-h-[50vh] overflow-y-auto`}>
      {Array.from({ length: count }, (_, i) => {
        const id = idFor(kind, i);
        const owned = isOwned(id);
        const equipped =
          (kind === "hair" && currentHair === i) ||
          (kind === "shirt" && currentShirt === i) ||
          (kind === "pants" && currentPants === i) ||
          (kind === "hat" && currentHat === i);
        const previewed =
          (kind === "hair" && preview.hair === i) ||
          (kind === "shirt" && preview.shirt === i) ||
          (kind === "pants" && preview.pants === i) ||
          (kind === "hat" && preview.hat === i);
        const price = FASHION_PRICE[kind];
        return (
          <div
            key={i}
            className={`relative pixel-border-sm rounded p-1 flex flex-col items-center bg-cream ${
              previewed ? "ring-2 ring-pink-dark" : ""
            }`}
          >
            {/* Preview zone — tap to preview */}
            <button
              onClick={() => setPreview((p) => ({ ...p, [kind]: i }))}
              className="relative w-full flex items-center justify-center"
              title={owned ? (equipped ? "Equipped" : "Preview") : `Preview — ${price} ⭐ to unlock`}
            >
              {kind === "hair" && <HairTile hairIdx={i} scale={scale} />}
              {kind === "shirt" && <ShirtTile shirtIdx={i} scale={scale} />}
              {kind === "pants" && <PantsTile pantsIdx={i} gender={preview.gender} scale={scale} />}
              {kind === "hat" && <HatTile hatIdx={i} scale={scale} />}
              {!owned && (
                <div className="absolute inset-0 bg-black/30 rounded flex items-center justify-center">
                  <span className="text-[12px]">🔒</span>
                </div>
              )}
            </button>
            {/* Action — Buy (locked) / Equip (owned) / Equipped (current) */}
            {equipped ? (
              <div className="text-[7px] opacity-60 mt-1">Equipped</div>
            ) : owned ? (
              <button
                onClick={() => onEquip(idFor(kind, i), kind)}
                className="w-full mt-1 pixel-border-sm rounded text-[7px] bg-white hover:bg-pink-light/30 py-0.5"
              >
                Equip
              </button>
            ) : (
              <button
                onClick={() => onBuy(idFor(kind, i), kind)}
                disabled={wallet < price}
                className="w-full mt-1 pixel-border-sm rounded text-[7px] bg-pink text-white py-0.5 disabled:opacity-50"
              >
                Buy {price}⭐
              </button>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-2">
      {/* Mobile inline mannequin */}
      <div className="sm:hidden pixel-border-sm rounded bg-cream p-2 flex items-center gap-3">
        <SpriteAvatar
          gender={preview.gender}
          hairIdx={preview.hair}
          shirtIdx={preview.shirt}
          pantsIdx={preview.pants}
          hatIdx={preview.hat}
          scale={2}
        />
        <p className="text-[8px] opacity-70">
          Tap any item to preview. Buy to unlock & equip it.
        </p>
      </div>

      {/* Sub-tabs wrap instead of scrolling horizontally */}
      <div className="flex flex-wrap gap-1 text-[8px] lg:text-[9px]">
        {[
          ["hair", "Hair"],
          ["hat", "Hats"],
          ["shirt", "Tops"],
          ["pants", "Bottoms"],
          ["body", "Body"],
        ].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setSub(k as typeof sub)}
            className={`pixel-border-sm rounded px-2 py-1 ${
              sub === k ? "bg-purple text-white" : "bg-cream"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {sub === "body" && (
        <div className="space-y-2">
          <p className="text-[8px] opacity-70">
            Body type is free — tap to preview, then Apply to commit.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(["male", "female"] as const).map((g) => (
              <button
                key={g}
                onClick={() => setPreview((p) => ({ ...p, gender: g }))}
                className={`pixel-border-sm rounded py-3 text-[9px] ${
                  preview.gender === g ? "bg-pink text-white" : "bg-cream"
                }`}
              >
                {g === "male" ? "Male" : "Female"}
              </button>
            ))}
          </div>
          {preview.gender !== currentGender && (
            <button
              onClick={() => onApplyGender(preview.gender)}
              className="w-full pixel-btn py-2 text-[9px] bg-pink text-white rounded"
            >
              ✓ Apply body ({preview.gender})
            </button>
          )}
        </div>
      )}
      {sub === "hair" && renderGrid("hair", HAIR_COUNT, 2, "grid-cols-5 sm:grid-cols-6")}
      {sub === "shirt" && renderGrid("shirt", SHIRT_COUNT, 4, "grid-cols-4 sm:grid-cols-5")}
      {sub === "pants" && renderGrid("pants", PANTS_COUNT, 2, "grid-cols-5 sm:grid-cols-6")}
      {sub === "hat" && (
        <>
          <p className="text-[7px] opacity-50">Double-click a hat to clear it on preview.</p>
          {renderGrid("hat", HAT_COUNT, 2, "grid-cols-5 sm:grid-cols-6")}
        </>
      )}

      {hasPreview && (
        <div className="pixel-border-sm rounded bg-pink-light/40 p-2 flex items-center justify-between gap-2">
          <p className="text-[8px] lg:text-[9px] opacity-80 flex-1">
            Like it? Unlock an item via Buy to keep it permanently.
          </p>
          <button
            onClick={onResetPreview}
            className="pixel-btn px-2 py-1 text-[8px] lg:text-[9px] bg-gray-200 rounded"
          >
            Reset
          </button>
        </div>
      )}
    </div>
  );
}

function MyRoomTab({
  storedItems,
  onPlaceFromCabinet,
  hiddenDecor,
  onToggleDecor,
  hasPlaced,
}: {
  storedItems: FurnitureRow[];
  onPlaceFromCabinet: (id: string) => void;
  hiddenDecor: string[];
  onToggleDecor: (id: string) => void;
  hasPlaced: boolean;
}) {
  return (
    <div className="space-y-3">
      {/* Helper note */}
      <p className="text-[8px] lg:text-[10px] opacity-70 pixel-border-sm rounded bg-cream p-2">
        💡 Purchased furniture appears here — tap an inventory item below
        to drop it into your room, then drag it around the room preview.
      </p>

      {/* Inventory panel */}
      <div>
        <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60 mb-1.5">
          📦 INVENTORY ({storedItems.length})
        </p>
        {storedItems.length === 0 ? (
          <p className="text-[8px] lg:text-[9px] opacity-60 py-2 text-center">
            {hasPlaced
              ? "Nothing waiting — you've placed everything you own."
              : "Nothing here yet — visit the 🪑 Furniture tab to start decorating!"}
          </p>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5 max-h-40 overflow-y-auto pr-1">
            {storedItems.map((it) => {
              const cat = FURNITURE_BY_ID.get(it.item_id);
              return (
                <button
                  key={it.id}
                  onClick={() => onPlaceFromCabinet(it.id)}
                  className="pixel-border-sm rounded p-1 bg-cream hover:bg-pink-light/30 flex flex-col items-center gap-0.5"
                  title={`Place ${cat?.name ?? "item"} in your room`}
                >
                  <div className="h-10 flex items-center justify-center">
                    <FurnitureSprite itemId={it.item_id} size={32} />
                  </div>
                  <div className="text-[7px] opacity-70 truncate w-full text-center">
                    {cat?.name ?? it.item_id}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Starter decor toggles */}
      <div>
        <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60 mb-1.5">
          STARTER DECOR (tap to hide / show)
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
                onClick={() => onToggleDecor(d.id)}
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
    </div>
  );
}

function ThemesTab({
  themeId,
  petId,
  onSelectTheme,
  onSelectPet,
}: {
  themeId: string;
  petId: string;
  onSelectTheme: (id: string) => void;
  onSelectPet: (id: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60 mb-1.5">BEDROOM THEME</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {ROOM_THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => onSelectTheme(t.id)}
              className={`pixel-border-sm rounded h-16 flex flex-col items-center justify-center text-[9px] ${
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
        <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60 mb-1.5">PET</p>
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
          {PETS.map((p) => (
            <button
              key={p.id}
              onClick={() => onSelectPet(p.id)}
              className={`pixel-border-sm rounded aspect-square flex items-center justify-center bg-cream ${
                petId === p.id ? "ring-2 ring-pink-dark scale-105" : ""
              }`}
              title={p.label}
            >
              <PetSprite petId={p.id} />
            </button>
          ))}
        </div>
      </div>
      <p className="text-[7px] lg:text-[9px] opacity-60">
        Theme &amp; pet sync to both players in real time.
      </p>
    </div>
  );
}
