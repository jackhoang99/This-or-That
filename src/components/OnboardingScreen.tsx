"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";
import SpriteAvatar, { HairTile, ShirtTile, PantsTile } from "./SpriteAvatar";
import { HAIR_COUNT, HAT_NONE } from "./SpriteData";

// Starter fashion pool seeded in user_profiles.owned_fashion — used in
// the onboarding so first-run users pick from what they already own,
// not the full catalog (shirts especially would overwhelm: 128 entries).
const STARTER_SHIRTS = [0, 1, 2];
const STARTER_PANTS = [0, 1];

export interface OnboardingProfile {
  user_id: string;
  stars: number;
  room_theme: string;
  pet: string;
  gender: "male" | "female";
  hair: number;
  shirt: number;
  pants: number;
  hat: number;
  hidden_decor: string[];
  owned_fashion: string[];
}

interface Props {
  user: User;
  profile: OnboardingProfile | null;
  onDone: (updated: OnboardingProfile | null) => void;
  // When true, the user has already set up their profile — show the
  // short info carousel ("how to play") instead of the full setup flow.
  infoOnly?: boolean;
}

type Step =
  | { kind: "info"; icon: string; title: string; body: string }
  | { kind: "name" }
  | { kind: "gender" }
  | { kind: "hair" }
  | { kind: "shirt" }
  | { kind: "pants" }
  | { kind: "done" };

const INFO_SLIDES: Step[] = [
  { kind: "info", icon: "💕", title: "Welcome to Soulbond!", body: "A cozy pixel-art game for two. See how well you really know the person on the other side of the room." },
  { kind: "info", icon: "🃏", title: "Answer, match, earn hearts", body: "Pick topics together. Each round you both secretly pick A or B — matching answers fill up your Love Journey bar." },
  { kind: "info", icon: "🎨", title: "Challenges & doodles", body: "Between rounds you'll hit personal questions about each other and quick drawing challenges. No skill required — giggles guaranteed." },
  { kind: "info", icon: "🏪", title: "Build your shared room", body: "Every match earns a ⭐ star. Spend them in the Store on furniture, decorations, and gifts — then drag pieces around your own pixel bedroom." },
];

// Setup covers the starter fashion (body + hair + shirt + pants) so
// first-run users leave with a complete outfit instead of defaults.
// Hat, pet, and theme stay gated on the Store — the "done" step flags
// those as unlockable there.
const SETUP_STEPS: Step[] = [
  INFO_SLIDES[0],
  { kind: "name" },
  { kind: "gender" },
  { kind: "hair" },
  { kind: "shirt" },
  { kind: "pants" },
  { kind: "done" },
];

export default function OnboardingScreen({ user, profile, onDone, infoOnly = false }: Props) {
  const steps: Step[] = infoOnly ? INFO_SLIDES : SETUP_STEPS;
  const [idx, setIdx] = useState(0);
  const [saving, setSaving] = useState(false);

  const inferredName =
    (user.user_metadata as { display_name?: string } | undefined)?.display_name
    || user.email?.split("@")[0]
    || "";

  const [name, setName] = useState(inferredName);
  const [gender, setGender] = useState<"male" | "female">(profile?.gender ?? "male");
  const [hair, setHair] = useState(profile?.hair ?? 0);
  const [shirt, setShirt] = useState(profile?.shirt ?? 1);
  const [pants, setPants] = useState(profile?.pants ?? 0);
  // pet + theme are still deferred to the Store — the walkthrough
  // focuses on "the character you take into your first game".
  const pet = profile?.pet ?? "cat";
  const theme = profile?.room_theme ?? "pink_cozy";

  const step = steps[idx];
  const isLast = idx === steps.length - 1;
  const isFirst = idx === 0;

  const finishInfoOnly = async () => {
    await supabase.auth.updateUser({ data: { seen_onboarding: true } });
    onDone(profile);
  };

  const finishSetup = async () => {
    if (saving) return;
    setSaving(true);
    const displayName = name.trim() || inferredName || "You";
    const next: OnboardingProfile = {
      user_id: user.id,
      stars: profile?.stars ?? 10,
      room_theme: theme,
      pet,
      gender,
      hair,
      shirt,
      pants,
      hat: profile?.hat ?? HAT_NONE,
      hidden_decor: profile?.hidden_decor ?? [],
      owned_fashion: profile?.owned_fashion
        ?? ["hair_0","hair_1","hair_2","shirt_0","shirt_1","shirt_2","pants_0","pants_1","hat_none"],
    };
    await Promise.all([
      supabase.auth.updateUser({ data: { display_name: displayName, seen_onboarding: true } }),
      supabase.from("user_profiles").upsert(next, { onConflict: "user_id" }),
    ]);
    // Sync the avatar into the user's personal game_room too so the
    // Store (which reads from player1_*) reflects the onboarding
    // picks immediately. Without this, the first time the user opens
    // the Store they'd see stale defaults from when the row was seeded.
    const { data: personal } = await supabase
      .from("game_rooms")
      .select("id")
      .eq("host_user_id", user.id)
      .eq("status", "personal")
      .maybeSingle();
    if (personal?.id) {
      await supabase
        .from("game_rooms")
        .update({
          player1_name: displayName,
          player1_gender: gender,
          player1_hair: hair,
          player1_shirt: shirt,
          player1_pants: pants,
          player1_hat: profile?.hat ?? HAT_NONE,
          player1_pet: pet,
          player1_room: theme,
          player1_hidden_decor: profile?.hidden_decor ?? [],
          player1_owned_fashion: next.owned_fashion,
          stars: next.stars,
        })
        .eq("id", personal.id);
    }
    setSaving(false);
    onDone(next);
  };

  const next = () => {
    if (isLast) {
      if (infoOnly) finishInfoOnly();
      else finishSetup();
    } else {
      setIdx((i) => i + 1);
    }
  };
  const back = () => setIdx((i) => Math.max(0, i - 1));

  const nameReady = (step.kind !== "name") || name.trim().length > 0;

  return (
    <div className="w-full max-w-sm lg:max-w-md space-y-4 z-10 my-auto">
      <div className="pixel-border bg-white/90 rounded-lg p-5 lg:p-6 space-y-4">
        {/* Progress dots */}
        <div className="flex items-center justify-center gap-1.5">
          {steps.map((_, i) => (
            <span
              key={i}
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                i === idx ? "bg-pink-dark" : i < idx ? "bg-pink-light" : "bg-pink-light/40"
              }`}
            />
          ))}
        </div>

        {/* Live avatar preview for all customization steps */}
        {!infoOnly && step.kind !== "info" && step.kind !== "name" && (
          <div className="flex justify-center">
            <div className="pixel-border-sm bg-cream rounded p-2">
              <SpriteAvatar gender={gender} hairIdx={hair} shirtIdx={shirt} pantsIdx={pants} hatIdx={profile?.hat ?? HAT_NONE} scale={3} />
            </div>
          </div>
        )}

        {/* Step body */}
        <StepBody
          step={step}
          name={name} setName={setName}
          gender={gender} setGender={setGender}
          hair={hair} setHair={setHair}
          shirt={shirt} setShirt={setShirt}
          pants={pants} setPants={setPants}
          displayName={name.trim() || inferredName || "friend"}
        />

        {/* Controls — no skip on step 0; new users should see the
            full walkthrough. Back appears from step 2 onward. */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          {isFirst ? (
            <div />
          ) : (
            <button
              onClick={back}
              disabled={saving}
              className="pixel-btn py-2 text-[9px] lg:text-[11px] bg-gray-200 rounded disabled:opacity-50"
            >
              ← Back
            </button>
          )}
          <div />
          <button
            onClick={next}
            disabled={!nameReady || saving}
            className="pixel-btn py-2 text-[9px] lg:text-[11px] bg-pink text-white rounded disabled:opacity-50"
          >
            {saving ? "…" : isLast ? "Let's play" : "Next →"}
          </button>
        </div>
      </div>
    </div>
  );
}

interface StepBodyProps {
  step: Step;
  name: string; setName: (v: string) => void;
  gender: "male" | "female"; setGender: (v: "male" | "female") => void;
  hair: number; setHair: (v: number) => void;
  shirt: number; setShirt: (v: number) => void;
  pants: number; setPants: (v: number) => void;
  displayName: string;
}

function StepBody({
  step, name, setName, gender, setGender, hair, setHair, shirt, setShirt, pants, setPants, displayName,
}: StepBodyProps) {
  if (step.kind === "info") {
    return (
      <div className="text-center space-y-3">
        <div className="text-4xl lg:text-5xl leading-none">{step.icon}</div>
        <h2 className="text-sm lg:text-base font-bold" style={{ color: "var(--pink-dark)" }}>
          {step.title}
        </h2>
        <p className="text-[9px] sm:text-[10px] lg:text-xs leading-relaxed opacity-80">
          {step.body}
        </p>
      </div>
    );
  }
  if (step.kind === "name") {
    return (
      <div className="space-y-3 text-center">
        <h2 className="text-sm lg:text-base font-bold" style={{ color: "var(--pink-dark)" }}>
          What should we call you?
        </h2>
        <p className="text-[9px] lg:text-[10px] opacity-70">
          This name shows up in your rooms and to your partner.
        </p>
        <input
          type="text"
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={20}
          placeholder="Your name"
          className="w-full px-4 py-3 text-[10px] sm:text-xs lg:text-sm pixel-border-sm rounded bg-cream focus:outline-none focus:border-pink text-center"
        />
      </div>
    );
  }
  if (step.kind === "gender") {
    return (
      <div className="space-y-3 text-center">
        <h2 className="text-sm lg:text-base font-bold" style={{ color: "var(--pink-dark)" }}>
          Hi, {displayName}! Pick your look.
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {(["male", "female"] as const).map((g) => (
            <button
              key={g}
              onClick={() => setGender(g)}
              className={`pixel-border-sm rounded py-3 text-[10px] lg:text-xs ${
                gender === g ? "bg-pink text-white" : "bg-cream"
              }`}
            >
              {g === "male" ? "Male" : "Female"}
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (step.kind === "hair") {
    return (
      <StepChoice title="Choose a hairstyle">
        <div className="flex flex-wrap gap-1.5 justify-center">
          {Array.from({ length: HAIR_COUNT }, (_, i) => (
            <button
              key={i}
              onClick={() => setHair(i)}
              className={tileClass(hair === i)}
              title={`Hair ${i}`}
            >
              <HairTile hairIdx={i} scale={2} />
            </button>
          ))}
        </div>
      </StepChoice>
    );
  }
  if (step.kind === "shirt") {
    return (
      <StepChoice title="Pick a shirt">
        <div className="flex flex-wrap gap-1.5 justify-center">
          {STARTER_SHIRTS.map((i) => (
            <button
              key={i}
              onClick={() => setShirt(i)}
              className={tileClass(shirt === i)}
              title={`Shirt ${i}`}
            >
              <ShirtTile shirtIdx={i} scale={2} />
            </button>
          ))}
        </div>
        <p className="text-[8px] opacity-50 text-center mt-2">
          More styles unlock in the 🏪 Store.
        </p>
      </StepChoice>
    );
  }
  if (step.kind === "pants") {
    return (
      <StepChoice title="Pick pants">
        <div className="flex flex-wrap gap-1.5 justify-center">
          {STARTER_PANTS.map((i) => (
            <button
              key={i}
              onClick={() => setPants(i)}
              className={tileClass(pants === i)}
              title={`Pants ${i}`}
            >
              <PantsTile pantsIdx={i} gender="male" scale={2} />
            </button>
          ))}
        </div>
        <p className="text-[8px] opacity-50 text-center mt-2">
          More styles unlock in the 🏪 Store.
        </p>
      </StepChoice>
    );
  }
  // done
  return (
    <div className="text-center space-y-3">
      <div className="text-4xl lg:text-5xl leading-none">✨</div>
      <h2 className="text-sm lg:text-base font-bold" style={{ color: "var(--pink-dark)" }}>
        You&apos;re all set, {displayName}!
      </h2>
      <p className="text-[9px] lg:text-[10px] opacity-80 leading-relaxed">
        Let&apos;s jump into your first game. You can unlock more hairstyles,
        outfits, pets, and room themes any time from the 🏪 <b>Store</b> in
        your lobby — earn ⭐ stars by matching with your partner.
      </p>
    </div>
  );
}

function StepChoice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h2 className="text-sm lg:text-base font-bold text-center" style={{ color: "var(--pink-dark)" }}>
        {title}
      </h2>
      <div className="max-h-[28vh] overflow-y-auto pr-1">{children}</div>
    </div>
  );
}

function tileClass(selected: boolean): string {
  const base = "shrink-0 pixel-border-sm rounded w-10 h-10 lg:w-12 lg:h-12 flex items-center justify-center p-0.5 lg:p-1 transition-all overflow-hidden";
  const state = selected ? "bg-pink-light/60 ring-2 ring-pink-dark scale-105" : "bg-cream hover:bg-pink-light/30";
  return `${base} ${state}`;
}
