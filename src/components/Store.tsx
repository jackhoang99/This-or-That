"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import FurnitureSprite from "./FurnitureSprite";
import SpriteSheetPicker from "./SpriteSheetPicker";
import sfx from "@/lib/sfx";
import PixelRoom, { ROOM_THEMES, PETS, PetSprite } from "./PixelRoom";
import { HAIR_COUNT, SHIRT_COUNT, PANTS_COUNT, HAT_COUNT, HAT_NONE } from "./SpriteData";
import SpriteAvatar, { HairTile, ShirtTile, PantsTile, HatTile } from "./SpriteAvatar";

// -------- Catalog ------------------------------------------------------

interface CatalogItem {
  id: string;
  name: string;
  price: number;
  category: "living" | "bedroom" | "lighting" | "tech" | "plants" | "decor" | "special";
}

const FURNITURE: CatalogItem[] = [
  // Living
  { id: "couch",        name: "Couch",        price: 5,  category: "living" },
  { id: "side_table",   name: "Side Table",   price: 4,  category: "living" },
  { id: "desk",         name: "Chair",        price: 4,  category: "living" },
  { id: "rug",          name: "Rug",          price: 3,  category: "living" },
  { id: "sheet_sofa_red",   name: "Red Sofa HD",   price: 14, category: "living" },
  { id: "sheet_sofa_brown", name: "Brown Sofa HD", price: 14, category: "living" },
  { id: "sheet_sofa_green", name: "Green Sofa HD", price: 14, category: "living" },
  { id: "sheet_sofa_blue",  name: "Blue Sofa HD",  price: 14, category: "living" },
  { id: "sofa_red",   name: "Red Sofa",   price: 13, category: "living" },
  { id: "sofa_brown", name: "Brown Sofa", price: 13, category: "living" },
  { id: "sofa_green", name: "Green Sofa", price: 13, category: "living" },
  { id: "sofa_blue",  name: "Blue Sofa",  price: 13, category: "living" },
  { id: "sheet_bench_red",  name: "Bench",          price: 8,  category: "living" },
  // Bedroom
  { id: "bed",          name: "Bed",          price: 10, category: "bedroom" },
  { id: "mirror",       name: "Mirror",       price: 4,  category: "bedroom" },
  { id: "books",        name: "Bookshelf",    price: 5,  category: "bedroom" },
  { id: "clock",        name: "Clock",        price: 6,  category: "bedroom" },
  { id: "painting",     name: "Painting",     price: 4,  category: "bedroom" },
  // Lighting
  { id: "lamp",            name: "Lamp",         price: 2,  category: "lighting" },
  { id: "candle",          name: "Candle",       price: 1,  category: "lighting" },
  { id: "floor_lamp",      name: "Floor Lamp",   price: 6,  category: "lighting" },
  { id: "sheet_lamp_short",name: "Table Lamp",   price: 4,  category: "lighting" },
  { id: "sheet_floor_lamp",name: "Floor Lamp",   price: 6,  category: "lighting" },
  { id: "fireplace",       name: "Fireplace",    price: 18, category: "lighting" },
  // Tech
  { id: "tv",             name: "TV",            price: 8,  category: "tech" },
  { id: "tv_stand",       name: "Flat-screen TV", price: 12, category: "tech" },
  { id: "sheet_tv_stand", name: "TV on Stand",   price: 13, category: "tech" },
  { id: "sheet_tv_red",   name: "TV (Red)",      price: 11, category: "tech" },
  { id: "sheet_tv_brown", name: "TV (Brown)",    price: 11, category: "tech" },
  { id: "sheet_tv_green", name: "TV (Green)",    price: 11, category: "tech" },
  { id: "sheet_tv_blue",  name: "TV (Blue)",     price: 11, category: "tech" },
  { id: "console",        name: "Game Console",  price: 9,  category: "tech" },
  { id: "sheet_console",  name: "Game Console",  price: 9,  category: "tech" },
  { id: "arcade",         name: "Arcade",        price: 22, category: "tech" },
  { id: "piano",          name: "Piano",         price: 15, category: "tech" },
  { id: "guitar",         name: "Guitar",        price: 7,  category: "tech" },
  { id: "fish",           name: "Aquarium",      price: 12, category: "tech" },
  // Plants
  { id: "plant",              name: "Plant",        price: 3, category: "plants" },
  { id: "cactus",             name: "Cactus",       price: 5, category: "plants" },
  { id: "topiary",            name: "Topiary",      price: 5, category: "plants" },
  { id: "sheet_cactus",       name: "Cactus",       price: 5, category: "plants" },
  { id: "sheet_plant_potted", name: "Potted Plant", price: 5, category: "plants" },
  { id: "sheet_plant_tall",   name: "Tall Plant",   price: 7, category: "plants" },
  // Decor
  { id: "balloon",        name: "Balloon",        price: 1,  category: "decor" },
  { id: "sheet_heart",    name: "Heart",          price: 1,  category: "decor" },
  { id: "sheet_diamond",  name: "Gem",            price: 2,  category: "decor" },
  { id: "sheet_icecream", name: "Ice Cream",      price: 2,  category: "decor" },
  { id: "sheet_boat",     name: "Boat",           price: 12, category: "decor" },
  { id: "sheet_chest",    name: "Treasure Chest", price: 10, category: "decor" },
  { id: "trophy",         name: "Trophy",         price: 20, category: "decor" },
  { id: "sheet_petbed_red", name: "Pet Bed",      price: 6,  category: "decor" },
];

const FURNITURE_BY_ID = new Map(FURNITURE.map((f) => [f.id, f]));

// -------- Types --------------------------------------------------------

interface FurnitureRow {
  id: string;
  item_id: string;
  x: number;
  y: number;
  placed: boolean;
  rotation: number;
}

type Tab = "furniture" | "fashion" | "room" | "inventory" | "themes";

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
  onPatch: (patch: Record<string, unknown>) => void;
}

// -------- Component ----------------------------------------------------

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
  const [tab, setTab] = useState<Tab>("furniture");
  const [items, setItems] = useState<FurnitureRow[]>([]);
  const [wallet, setWallet] = useState(stars);
  const [error, setError] = useState<string | null>(null);
  const [boughtToast, setBoughtToast] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pendingStarter, setPendingStarter] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [catCategory, setCatCategory] = useState<"all" | CatalogItem["category"]>("all");
  const containerRef = useRef<HTMLDivElement | null>(null);

  // ---- Live preview state for the Fashion tab. These start as the
  //      committed values and update as the user browses items, giving
  //      instant visual feedback on the mannequin without hitting the
  //      DB. Apply flushes them to Supabase + parent state.
  const [preview, setPreview] = useState({
    gender,
    hair: hairIdx,
    shirt: shirtIdx,
    pants: pantsIdx,
    hat: hatIdx,
    pet: petId,
  });
  // Reset preview any time the committed props change (e.g. realtime
  // partner update while Store is open).
  useEffect(() => {
    setPreview({ gender, hair: hairIdx, shirt: shirtIdx, pants: pantsIdx, hat: hatIdx, pet: petId });
  }, [gender, hairIdx, shirtIdx, pantsIdx, hatIdx, petId]);

  const hasPendingFashion =
    preview.gender !== gender ||
    preview.hair !== hairIdx ||
    preview.shirt !== shirtIdx ||
    preview.pants !== pantsIdx ||
    preview.hat !== hatIdx ||
    preview.pet !== petId;

  useEffect(() => setWallet(stars), [stars]);

  // Load the room's furniture on mount so placed items + inventory are
  // hydrated before the first render reaches the canvas.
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
        error,
      });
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
    return () => {
      cancelled = true;
    };
  }, [roomId, playerNumber]);

  const placedItems = useMemo(() => items.filter((i) => i.placed), [items]);
  const storedItems = useMemo(() => items.filter((i) => !i.placed), [items]);

  // ---- Furniture collision + free-spot helpers --------------------------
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

  // ---- Star / inventory bookkeeping -------------------------------------
  const awardStarLocally = () => { /* Stars are earned elsewhere; here we only spend. */ };
  void awardStarLocally;

  const buy = async (cat: CatalogItem) => {
    console.log("[Store] buy clicked", { item: cat, wallet, roomId, playerNumber });
    if (wallet < cat.price) {
      setError(`Need ${cat.price} ⭐ — you have ${wallet}.`);
      setTimeout(() => setError(null), 2000);
      return;
    }
    const newStars = wallet - cat.price;
    setWallet(newStars);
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
    if (insertErr) {
      const fallback = await tryInsert(false);
      created = fallback.data;
      insertErr = fallback.error;
    }
    if (insertErr || !created) {
      setWallet(wallet);
      setError(`Couldn't buy: ${insertErr?.message ?? "unknown DB error"}`);
      setTimeout(() => setError(null), 5000);
      return;
    }
    setItems((prev) => [...prev, { ...(created as FurnitureRow), placed: false, rotation: 0 }]);
    await supabase.from("game_rooms").update({ stars: newStars }).eq("id", roomId);
    setBoughtToast(`Bought ${cat.name} — check 📦 Inventory!`);
    sfx.buy();
    setTimeout(() => setBoughtToast(null), 2200);
  };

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
      setError(`Couldn't store item: ${error.message}`);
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
    if (error) {
      await supabase.from("room_furniture").update({ x, y }).eq("id", id);
    }
    setTab("room");
  };
  const rotate = async (id: string) => {
    const current = items.find((i) => i.id === id);
    if (!current) return;
    const next = (current.rotation + 90) % 360;
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, rotation: next } : i)));
    await supabase.from("room_furniture").update({ rotation: next }).eq("id", id);
  };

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

  // ---- Fashion apply ----------------------------------------------------
  const applyFashion = async () => {
    const p = preview;
    const patch: Record<string, unknown> = {};
    const col = (field: string) =>
      playerNumber === 1 ? `player1_${field}` : `player2_${field}`;
    if (p.gender !== gender) patch[col("gender")] = p.gender;
    if (p.hair !== hairIdx) patch[col("hair")] = p.hair;
    if (p.shirt !== shirtIdx) patch[col("shirt")] = p.shirt;
    if (p.pants !== pantsIdx) patch[col("pants")] = p.pants;
    if (p.hat !== hatIdx) patch[col("hat")] = p.hat;
    if (p.pet !== petId) patch[col("pet")] = p.pet;
    if (Object.keys(patch).length === 0) return;
    onPatch(patch);
    await supabase.from("game_rooms").update(patch).eq("id", roomId);
    sfx.click();
  };

  const resetFashionPreview = () =>
    setPreview({ gender, hair: hairIdx, shirt: shirtIdx, pants: pantsIdx, hat: hatIdx, pet: petId });

  // ---- Theme immediate-apply (no preview flow, just equip) --------------
  const setTheme = async (id: string) => {
    const field = playerNumber === 1 ? "player1_room" : "player2_room";
    onPatch({ [field]: id });
    await supabase.from("game_rooms").update({ [field]: id }).eq("id", roomId);
  };

  // ---- Which tab shows the room preview on mobile ----------------------
  // Mobile (< sm) only renders the big pixel room on the My Room tab.
  const showRoomCanvas = tab === "room";
  const showMannequin = tab === "fashion" || tab === "themes";

  // ---- Render -----------------------------------------------------------
  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-start sm:items-center justify-center p-2 sm:p-3 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="pixel-border bg-white/95 rounded-lg p-3 sm:p-4 w-full max-w-3xl my-2 sm:my-0 max-h-[95vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold" style={{ color: "var(--pink-dark)" }}>
            🏪 Store
          </h2>
          <div className="flex items-center gap-2 text-[10px] lg:text-xs">
            {process.env.NODE_ENV !== "production" && (
              <button onClick={() => setPickerOpen(true)} title="Sprite coords (dev)">🎯</button>
            )}
            <span className="font-bold" style={{ color: "var(--pink-dark)" }}>
              {wallet} ⭐
            </span>
            <button onClick={onClose} className="opacity-60 hover:opacity-100">close</button>
          </div>
        </div>

        {/* Feedback row */}
        {error && <p className="text-[9px] text-coral mb-2 text-center font-bold">{error}</p>}
        {boughtToast && (
          <p className="text-[9px] text-pink-dark mb-2 text-center font-bold animate-[starsPop_0.55s_ease-out]">
            {boughtToast}
          </p>
        )}

        {/* Top-level tab strip */}
        <div className="grid grid-cols-5 gap-1 mb-3 text-[8px] sm:text-[9px] lg:text-[11px]">
          {[
            { k: "furniture", label: "🪑 Furniture" },
            { k: "fashion",   label: "👗 Fashion" },
            { k: "room",      label: "🛏 My Room" },
            { k: "inventory", label: "📦 Inventory" },
            { k: "themes",    label: "🎨 Themes" },
          ].map(({ k, label }) => (
            <button
              key={k}
              onClick={() => setTab(k as Tab)}
              className={`pixel-border-sm rounded py-1.5 px-1 truncate ${
                tab === k ? "bg-pink text-white" : "bg-cream"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Main content row — tab content on the left, preview on the
            right (desktop). On mobile the preview only renders on the
            tabs where it's meaningful. */}
        <div className={`grid gap-3 ${showRoomCanvas || showMannequin ? "sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}`}>
          {/* Left column — tab content */}
          <div className="space-y-2">
            {tab === "furniture" && (
              <FurnitureTab
                wallet={wallet}
                storedItems={storedItems}
                catCategory={catCategory}
                onCategoryChange={setCatCategory}
                onBuy={buy}
                onPlaceFromCabinet={placeFromCabinet}
              />
            )}

            {tab === "fashion" && (
              <FashionTab
                preview={preview}
                onPreview={(patch) => setPreview((p) => ({ ...p, ...patch }))}
                onApply={applyFashion}
                onReset={resetFashionPreview}
                hasPending={hasPendingFashion}
              />
            )}

            {tab === "room" && (
              <MyRoomTab
                hiddenDecor={hiddenDecor}
                onToggleDecor={async (id) => {
                  const next = hiddenDecor.includes(id)
                    ? hiddenDecor.filter((x) => x !== id)
                    : [...hiddenDecor, id];
                  const col = playerNumber === 1 ? "player1_hidden_decor" : "player2_hidden_decor";
                  onPatch({ [col]: next });
                  await supabase.from("game_rooms").update({ [col]: next }).eq("id", roomId);
                  setPendingStarter(null);
                }}
                pendingStarter={pendingStarter}
                onPendingStarterChange={setPendingStarter}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onMove={(id) => setTimeout(() => setMovingId(id), 0)}
                onRotate={rotate}
                onStow={stowAway}
                onRemove={remove}
                onStartDrag={startDrag}
                placedItems={placedItems}
                movingId={movingId}
              />
            )}

            {tab === "inventory" && (
              <InventoryTab
                stored={storedItems}
                onPlace={placeFromCabinet}
              />
            )}

            {tab === "themes" && (
              <ThemesTab themeId={themeId} onSelect={setTheme} />
            )}
          </div>

          {/* Right column — preview panel */}
          {(showRoomCanvas || showMannequin) && (
            <div className={`${showRoomCanvas ? "" : "hidden sm:block"} space-y-2`}>
              <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60">
                {showRoomCanvas ? "YOUR ROOM" : "PREVIEW"}
              </p>
              <div
                ref={containerRef}
                onPointerDown={(e) => {
                  if (e.target === e.currentTarget) setSelectedId(null);
                }}
                className="relative w-full select-none"
                style={{ touchAction: "none" }}
              >
                <div className={tab === "room" ? "" : "pointer-events-none"}>
                  <PixelRoom
                    themeId={themeId}
                    petId={tab === "fashion" ? preview.pet : petId}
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
                  />
                </div>
                {/* Placed furniture overlay, only on My Room tab */}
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
                      const cat = FURNITURE_BY_ID.get(it.item_id);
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
                            }}
                            title={cat.name}
                          >
                            <FurnitureSprite itemId={it.item_id} size={48} />
                          </div>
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
            </div>
          )}
        </div>
      </div>

      {pickerOpen && <SpriteSheetPicker onClose={() => setPickerOpen(false)} />}
    </div>
  );
}

// =============================================================================
// TAB COMPONENTS
// =============================================================================

function FurnitureTab({
  wallet,
  storedItems,
  catCategory,
  onCategoryChange,
  onBuy,
  onPlaceFromCabinet,
}: {
  wallet: number;
  storedItems: FurnitureRow[];
  catCategory: "all" | CatalogItem["category"];
  onCategoryChange: (c: "all" | CatalogItem["category"]) => void;
  onBuy: (cat: CatalogItem) => void;
  onPlaceFromCabinet: (id: string) => void;
}) {
  const categories: { id: "all" | CatalogItem["category"]; label: string }[] = [
    { id: "all",      label: "All"       },
    { id: "living",   label: "Living"    },
    { id: "bedroom",  label: "Bedroom"   },
    { id: "lighting", label: "Lighting"  },
    { id: "tech",     label: "Tech"      },
    { id: "plants",   label: "Plants"    },
    { id: "decor",    label: "Decor"     },
  ];
  const visible = FURNITURE.filter(
    (f) => catCategory === "all" || f.category === catCategory,
  );
  return (
    <div className="space-y-2">
      {/* Inventory quick-access strip — shows unplaced items right up top
          so buyers can place without tab-hopping. */}
      {storedItems.length > 0 && (
        <div className="space-y-1">
          <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60">
            📦 Ready to place ({storedItems.length})
          </p>
          <div className="grid grid-cols-8 sm:grid-cols-10 gap-1 max-h-20 overflow-y-auto">
            {storedItems.map((it) => (
              <button
                key={it.id}
                onClick={() => onPlaceFromCabinet(it.id)}
                className="pixel-border-sm rounded p-0.5 bg-cream hover:bg-pink-light/30 flex items-center justify-center aspect-square"
                title={`Place ${FURNITURE_BY_ID.get(it.item_id)?.name ?? "item"}`}
              >
                <FurnitureSprite itemId={it.item_id} size={24} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sub-category strip */}
      <div className="flex gap-1 overflow-x-auto pb-1 text-[8px] lg:text-[9px]">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => onCategoryChange(c.id)}
            className={`pixel-border-sm rounded px-2 py-1 shrink-0 ${
              catCategory === c.id ? "bg-purple text-white" : "bg-cream"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Catalog grid */}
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
              <div className="font-bold" style={{ color: "var(--pink-dark)" }}>
                {cat.price} ⭐
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function FashionTab({
  preview,
  onPreview,
  onApply,
  onReset,
  hasPending,
}: {
  preview: { gender: "male" | "female"; hair: number; shirt: number; pants: number; hat: number; pet: string };
  onPreview: (patch: Partial<{ gender: "male" | "female"; hair: number; shirt: number; pants: number; hat: number; pet: string }>) => void;
  onApply: () => void;
  onReset: () => void;
  hasPending: boolean;
}) {
  const [sub, setSub] = useState<"body" | "hair" | "shirt" | "pants" | "hat" | "pet">("hair");
  const tiles = (
    <>
      {sub === "body" && (
        <div className="grid grid-cols-2 gap-2">
          {(["male", "female"] as const).map((g) => (
            <button
              key={g}
              onClick={() => onPreview({ gender: g })}
              className={`pixel-border-sm rounded py-3 text-[9px] lg:text-[11px] ${
                preview.gender === g ? "bg-pink text-white" : "bg-cream"
              }`}
            >
              {g === "male" ? "Male" : "Female"}
            </button>
          ))}
        </div>
      )}
      {sub === "hair" && (
        <div className="grid grid-cols-6 sm:grid-cols-8 gap-1 max-h-[50vh] overflow-y-auto">
          {Array.from({ length: HAIR_COUNT }, (_, i) => (
            <button
              key={i}
              onClick={() => onPreview({ hair: i })}
              className={`pixel-border-sm rounded aspect-square flex items-center justify-center p-0.5 ${
                preview.hair === i ? "bg-pink-light/60 ring-2 ring-pink-dark" : "bg-cream"
              }`}
              title={`Hair ${i + 1}`}
            >
              <HairTile hairIdx={i} scale={2} />
            </button>
          ))}
        </div>
      )}
      {sub === "shirt" && (
        <div className="grid grid-cols-5 sm:grid-cols-7 gap-1 max-h-[50vh] overflow-y-auto">
          {Array.from({ length: SHIRT_COUNT }, (_, i) => (
            <button
              key={i}
              onClick={() => onPreview({ shirt: i })}
              className={`pixel-border-sm rounded aspect-square flex items-center justify-center p-0.5 ${
                preview.shirt === i ? "bg-pink-light/60 ring-2 ring-pink-dark" : "bg-cream"
              }`}
              title={`Shirt ${i + 1}`}
            >
              <ShirtTile shirtIdx={i} scale={4} />
            </button>
          ))}
        </div>
      )}
      {sub === "pants" && (
        <div className="grid grid-cols-6 sm:grid-cols-8 gap-1 max-h-[50vh] overflow-y-auto">
          {Array.from({ length: PANTS_COUNT }, (_, i) => (
            <button
              key={i}
              onClick={() => onPreview({ pants: i })}
              className={`pixel-border-sm rounded aspect-square flex items-center justify-center p-0.5 ${
                preview.pants === i ? "bg-pink-light/60 ring-2 ring-pink-dark" : "bg-cream"
              }`}
              title={`Pants ${i + 1}`}
            >
              <PantsTile pantsIdx={i} gender={preview.gender} scale={2} />
            </button>
          ))}
        </div>
      )}
      {sub === "hat" && (
        <>
          <p className="text-[7px] lg:text-[9px] opacity-50">
            Double-click to remove the hat.
          </p>
          <div className="grid grid-cols-6 sm:grid-cols-8 gap-1 max-h-[50vh] overflow-y-auto">
            {Array.from({ length: HAT_COUNT }, (_, i) => (
              <button
                key={i}
                onClick={() => onPreview({ hat: i })}
                onDoubleClick={() => onPreview({ hat: HAT_NONE })}
                className={`pixel-border-sm rounded aspect-square flex items-center justify-center p-0.5 ${
                  preview.hat === i ? "bg-pink-light/60 ring-2 ring-pink-dark" : "bg-cream"
                }`}
                title={`Hat ${i + 1}`}
              >
                <HatTile hatIdx={i} scale={2} />
              </button>
            ))}
          </div>
        </>
      )}
      {sub === "pet" && (
        <div className="grid grid-cols-4 gap-2 max-h-[50vh] overflow-y-auto">
          {PETS.map((p) => (
            <button
              key={p.id}
              onClick={() => onPreview({ pet: p.id })}
              className={`pixel-border-sm rounded aspect-square flex items-center justify-center bg-cream ${
                preview.pet === p.id ? "ring-2 ring-pink-dark" : ""
              }`}
              title={p.label}
            >
              <PetSprite petId={p.id} />
            </button>
          ))}
        </div>
      )}
    </>
  );

  return (
    <div className="space-y-2">
      {/* Mobile-only inline mannequin preview (since the right pane is hidden on mobile). */}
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
          Tap any item below to preview it on your character.
        </p>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1 text-[8px] lg:text-[9px]">
        {[
          ["hair", "Hair"],
          ["hat", "Hats"],
          ["shirt", "Tops"],
          ["pants", "Bottoms"],
          ["body", "Body"],
          ["pet", "Pets"],
        ].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setSub(k as typeof sub)}
            className={`pixel-border-sm rounded px-2 py-1 shrink-0 ${
              sub === k ? "bg-purple text-white" : "bg-cream"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tiles}

      {/* Apply / reset bar — sticky at the bottom of the panel */}
      <div className="flex gap-2 pt-2">
        <button
          onClick={onReset}
          disabled={!hasPending}
          className="pixel-btn flex-1 py-2 text-[9px] lg:text-[10px] bg-gray-200 rounded disabled:opacity-50"
        >
          Reset
        </button>
        <button
          onClick={onApply}
          disabled={!hasPending}
          className="pixel-btn flex-[2] py-2 text-[9px] lg:text-[10px] bg-pink text-white rounded disabled:opacity-50"
        >
          {hasPending ? "✓ Apply changes" : "Nothing to apply"}
        </button>
      </div>
    </div>
  );
}

function MyRoomTab({
  hiddenDecor,
  onToggleDecor,
  pendingStarter,
  onPendingStarterChange,
  placedItems,
  selectedId,
  onSelect,
  onMove,
  onRotate,
  onStow,
  onRemove,
  onStartDrag,
  movingId,
}: {
  hiddenDecor: string[];
  onToggleDecor: (id: string) => void;
  pendingStarter: string | null;
  onPendingStarterChange: (id: string | null) => void;
  placedItems: FurnitureRow[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onMove: (id: string) => void;
  onRotate: (id: string) => void;
  onStow: (id: string) => void;
  onRemove: (id: string) => void;
  onStartDrag: (e: React.PointerEvent<HTMLDivElement>, id: string) => void;
  movingId: string | null;
}) {
  void pendingStarter;
  void onPendingStarterChange;
  void placedItems;
  void selectedId;
  void onSelect;
  void onMove;
  void onRotate;
  void onStow;
  void onRemove;
  void onStartDrag;
  void movingId;
  return (
    <div className="space-y-2">
      <p className="text-[8px] lg:text-[10px] opacity-70">
        Your room preview is on the right (or above on mobile). Drag items
        to move, tap to select, or use the starter decor toggles below.
      </p>
      <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60 mb-1.5">
        STARTER DECOR (tap to toggle)
      </p>
      <div className="grid grid-cols-3 gap-1.5">
        {[
          { id: "window",     label: "Window"   },
          { id: "painting",   label: "Painting" },
          { id: "bookshelf",  label: "Bookshelf"},
          { id: "bed",        label: "Bed"      },
          { id: "desk",       label: "Desk / TV"},
          { id: "rug",        label: "Rug"      },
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
  );
}

function InventoryTab({
  stored,
  onPlace,
}: {
  stored: FurnitureRow[];
  onPlace: (id: string) => void;
}) {
  if (stored.length === 0) {
    return (
      <div className="py-6 text-center space-y-2">
        <div className="text-3xl">📦</div>
        <p className="text-[10px] font-bold" style={{ color: "var(--pink-dark)" }}>
          Your inventory is empty
        </p>
        <p className="text-[8px] lg:text-[9px] opacity-60">
          Buy furniture from the 🪑 Furniture tab and it'll appear here
          before you place it in your room.
        </p>
      </div>
    );
  }
  return (
    <div>
      <p className="text-[8px] lg:text-[10px] tracking-wide opacity-60 mb-2">
        Owned & unplaced ({stored.length}) — tap to drop into your room
      </p>
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-[60vh] overflow-y-auto pr-1">
        {stored.map((it) => {
          const cat = FURNITURE_BY_ID.get(it.item_id);
          return (
            <button
              key={it.id}
              onClick={() => onPlace(it.id)}
              className="pixel-border-sm rounded p-2 bg-cream hover:bg-pink-light/30 flex flex-col items-center gap-1"
              title={`Place ${cat?.name ?? "item"} in your room`}
            >
              <div className="h-10 flex items-center justify-center">
                <FurnitureSprite itemId={it.item_id} size={36} />
              </div>
              <div className="text-[7px] lg:text-[9px] opacity-70 truncate w-full text-center">
                {cat?.name ?? it.item_id}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ThemesTab({
  themeId,
  onSelect,
}: {
  themeId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-[8px] lg:text-[10px] opacity-70">
        Pick your bedroom's wall + floor palette. Updates instantly and
        syncs with your partner.
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {ROOM_THEMES.map((t) => (
          <button
            key={t.id}
            onClick={() => onSelect(t.id)}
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
  );
}
