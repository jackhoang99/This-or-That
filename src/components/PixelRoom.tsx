"use client";

export type RoomSide = "her" | "his";

export interface OutfitOption {
  id: string;
  label: string;
  color: string;
  emoji: string;
}

export interface PetOption {
  id: string;
  label: string;
  emoji: string;
}

export const HER_OUTFITS: OutfitOption[] = [
  { id: "pink_hoodie", label: "Pink Hoodie", color: "#ff6b9d", emoji: "👚" },
  { id: "purple_top", label: "Purple Top", color: "#c084fc", emoji: "👚" },
  { id: "red_dress", label: "Red Dress", color: "#ef5350", emoji: "👗" },
  { id: "green_top", label: "Green Top", color: "#66bb6a", emoji: "👚" },
  { id: "yellow_top", label: "Yellow Top", color: "#ffd54f", emoji: "👚" },
  { id: "blue_top", label: "Blue Top", color: "#64b5f6", emoji: "👚" },
];

export const HIS_OUTFITS: OutfitOption[] = [
  { id: "blue_tee", label: "Blue Tee", color: "#42a5f5", emoji: "👕" },
  { id: "white_tee", label: "White Tee", color: "#fafafa", emoji: "👕" },
  { id: "brown_jacket", label: "Jacket", color: "#8d6e63", emoji: "🧥" },
  { id: "green_tee", label: "Green Tee", color: "#66bb6a", emoji: "👕" },
  { id: "red_tee", label: "Red Tee", color: "#ef5350", emoji: "👕" },
  { id: "black_tee", label: "Black Tee", color: "#424242", emoji: "👕" },
];

export const PETS: PetOption[] = [
  { id: "cat", label: "Cat", emoji: "🐱" },
  { id: "dog", label: "Dog", emoji: "🐶" },
  { id: "bunny", label: "Bunny", emoji: "🐰" },
  { id: "hamster", label: "Hamster", emoji: "🐹" },
  { id: "fox", label: "Fox", emoji: "🦊" },
  { id: "panda", label: "Panda", emoji: "🐼" },
];

export function getOutfit(side: RoomSide, id: string): OutfitOption {
  const list = side === "her" ? HER_OUTFITS : HIS_OUTFITS;
  return list.find((o) => o.id === id) ?? list[0];
}

export function getPet(id: string): PetOption {
  return PETS.find((p) => p.id === id) ?? PETS[0];
}

interface PixelRoomProps {
  side: RoomSide;
  outfitId: string;
  petId: string;
  playerName: string;
  isMe?: boolean;
}

export default function PixelRoom({ side, outfitId, petId, playerName, isMe }: PixelRoomProps) {
  const outfit = getOutfit(side, outfitId);
  const pet = getPet(petId);

  const wallStyle =
    side === "her"
      ? {
          background:
            "repeating-linear-gradient(0deg, #ffd6e0 0 8px, #f5c4d2 8px 9px)",
        }
      : {
          background:
            "repeating-linear-gradient(0deg, #f5e6c8 0 8px, #e8d5b0 8px 9px)",
        };

  const floorStyle =
    side === "her"
      ? {
          background:
            "repeating-linear-gradient(90deg, #c19068 0 14px, #a87a52 14px 16px)",
        }
      : {
          background:
            "repeating-linear-gradient(90deg, #6b4423 0 14px, #523318 14px 16px)",
        };

  return (
    <div
      className={`relative w-full aspect-[5/4] pixel-border-sm rounded-lg overflow-hidden ${
        isMe ? "ring-2 ring-pink ring-offset-2 ring-offset-white/40" : ""
      }`}
      style={{ imageRendering: "pixelated" }}
    >
      {/* Wall */}
      <div className="absolute top-0 left-0 right-0 h-[62%]" style={wallStyle} />
      {/* Floor */}
      <div className="absolute bottom-0 left-0 right-0 h-[38%]" style={floorStyle} />

      {side === "her" ? (
        <>
          {/* Fairy lights string */}
          <div className="absolute top-1 left-2 right-2 flex justify-between text-[10px]">
            <span>✨</span>
            <span>•</span>
            <span>✨</span>
            <span>•</span>
            <span>✨</span>
            <span>•</span>
            <span>✨</span>
          </div>

          {/* Window with star */}
          <div className="absolute top-3 right-3 w-10 h-10 border-[3px] border-[#4a3548] bg-[#1a2350] flex items-center justify-center">
            <span className="text-yellow-200 text-[10px]">★</span>
            <div className="absolute inset-0 border-r-[3px] border-b-[3px] border-[#4a3548]" style={{ borderRightWidth: 0, borderBottomWidth: 0 }} />
            <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-[#4a3548]" />
            <div className="absolute left-1/2 top-0 bottom-0 w-[2px] bg-[#4a3548]" />
          </div>

          {/* Lamp on side */}
          <div className="absolute top-8 left-2 flex flex-col items-center">
            <div className="w-6 h-3 bg-[#ffe66d] border-[2px] border-[#4a3548] rounded-t-full" />
            <div className="w-[3px] h-3 bg-[#4a3548]" />
            <div className="w-4 h-1 bg-[#4a3548]" />
          </div>

          {/* Bed */}
          <div className="absolute bottom-1 right-2 w-[55%] h-[42%]">
            {/* Pillow */}
            <div className="absolute -top-1 left-1 w-6 h-3 bg-pink-100 border-[2px] border-[#4a3548] rounded-sm" />
            {/* Quilt */}
            <div
              className="absolute top-1 left-0 right-0 bottom-0 border-[3px] border-[#4a3548] rounded-sm"
              style={{
                background:
                  "repeating-linear-gradient(45deg, #d97b8a 0 6px, #c66575 6px 8px)",
              }}
            />
            {/* Pet on bed */}
            <div className="absolute -top-1 right-2 text-base">{pet.emoji}</div>
          </div>

          {/* Character */}
          <div className="absolute bottom-2 left-[18%] flex flex-col items-center">
            <div className="text-2xl leading-none">👩</div>
            <div
              className="w-7 h-8 -mt-1 border-[3px] border-[#4a3548] rounded-sm"
              style={{ backgroundColor: outfit.color }}
            />
          </div>
        </>
      ) : (
        <>
          {/* Bookshelf */}
          <div className="absolute top-2 left-2 w-12 h-14 border-[3px] border-[#4a3548] bg-[#8d6e63]">
            <div className="absolute top-1 left-1 right-1 h-2 bg-[#5d4037] border-b-[2px] border-[#4a3548]" />
            <div className="absolute top-4 left-1 right-1 h-2 bg-[#5d4037] border-b-[2px] border-[#4a3548]" />
            <div className="absolute top-7 left-1 right-1 h-2 bg-[#5d4037]" />
          </div>

          {/* Plant */}
          <div className="absolute top-2 right-3 flex flex-col items-center">
            <div className="text-xl leading-none">🪴</div>
          </div>

          {/* TV / coffee table area on floor */}
          <div className="absolute bottom-2 left-3 w-10 h-5 border-[3px] border-[#4a3548] bg-[#3e2723] flex items-center justify-center">
            <span className="text-[6px] text-yellow-100">📺</span>
          </div>

          {/* Sofa */}
          <div className="absolute bottom-1 right-2 w-[55%] h-[40%]">
            {/* back */}
            <div className="absolute top-0 left-0 right-0 h-3 bg-[#66bb6a] border-[3px] border-[#4a3548] rounded-t-sm" />
            {/* seat */}
            <div className="absolute top-3 left-0 right-0 bottom-0 bg-[#4caf50] border-[3px] border-[#4a3548] rounded-sm" />
            {/* Pet beside sofa */}
            <div className="absolute -bottom-1 -left-5 text-base">{pet.emoji}</div>
          </div>

          {/* Character */}
          <div className="absolute bottom-2 left-[35%] flex flex-col items-center">
            <div className="text-2xl leading-none">👨</div>
            <div
              className="w-7 h-8 -mt-1 border-[3px] border-[#4a3548] rounded-sm"
              style={{ backgroundColor: outfit.color }}
            />
          </div>
        </>
      )}

      {/* Name tag */}
      <div className="absolute top-1 left-1 pixel-border-sm bg-white/90 px-1.5 py-0.5 rounded text-[7px] tracking-wide">
        {playerName || (side === "her" ? "Her" : "Him")}
      </div>
    </div>
  );
}
