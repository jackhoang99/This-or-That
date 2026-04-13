"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

interface Slide {
  icon: string;
  title: string;
  body: string;
}

const SLIDES: Slide[] = [
  {
    icon: "💕",
    title: "Welcome to Soulbond!",
    body: "A cozy pixel-art game for two. See how well you really know the person on the other side of the room.",
  },
  {
    icon: "🃏",
    title: "Answer, match, earn hearts",
    body: "Pick topics together. Each round you both secretly pick A or B — matching answers fill up your Love Journey bar.",
  },
  {
    icon: "🎨",
    title: "Challenges & doodles",
    body: "Between rounds you'll hit personal questions about each other and quick drawing challenges. No skill required — giggles guaranteed.",
  },
  {
    icon: "🏪",
    title: "Build your shared room",
    body: "Every match earns a ⭐ star. Spend them in the Store on furniture, decorations, and gifts — then drag pieces around your own pixel bedroom.",
  },
];

interface Props {
  onDone: () => void;
}

// Four-slide onboarding carousel shown once after signup. Marks
// `seen_onboarding=true` on the user's metadata when finished so it
// never pops up again.
export default function OnboardingScreen({ onDone }: Props) {
  const [idx, setIdx] = useState(0);
  const last = idx === SLIDES.length - 1;
  const slide = SLIDES[idx];

  const finish = async () => {
    await supabase.auth.updateUser({ data: { seen_onboarding: true } });
    onDone();
  };

  return (
    <div className="w-full max-w-sm lg:max-w-md space-y-4 z-10 my-auto">
      <div className="pixel-border bg-white/90 rounded-lg p-6 lg:p-8 space-y-5 text-center">
        <div className="text-4xl lg:text-6xl leading-none">{slide.icon}</div>
        <h2 className="text-sm lg:text-lg font-bold" style={{ color: "var(--pink-dark)" }}>
          {slide.title}
        </h2>
        <p className="text-[9px] sm:text-[10px] lg:text-xs leading-relaxed opacity-80">
          {slide.body}
        </p>

        {/* Dots + controls */}
        <div className="flex items-center justify-center gap-1.5 pt-1">
          {SLIDES.map((_, i) => (
            <span
              key={i}
              className={`w-2 h-2 rounded-full transition-colors ${
                i === idx ? "bg-pink-dark" : "bg-pink-light/60"
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={finish}
            className="pixel-btn py-2 text-[9px] lg:text-[11px] bg-gray-200 rounded"
          >
            Skip
          </button>
          <button
            onClick={() => (last ? finish() : setIdx((i) => i + 1))}
            className="pixel-btn py-2 text-[9px] lg:text-[11px] bg-pink text-white rounded"
          >
            {last ? "Let's play" : "Next →"}
          </button>
        </div>
      </div>
    </div>
  );
}
