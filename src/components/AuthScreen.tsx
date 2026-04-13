"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

interface Props {
  onAuthed: () => void;
  onGuest: () => void;
}

// Pixel-art styled sign-in / sign-up screen. Uses Supabase Auth with
// email + password. Display name is saved to user.user_metadata so it
// auto-prefills the player-name field on the lobby screen.
export default function AuthScreen({ onAuthed, onGuest }: Props) {
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setNotice(null);
    if (!email.trim() || !password.trim()) {
      setError("Email and password required.");
      return;
    }
    if (tab === "signup" && !displayName.trim()) {
      setError("Pick a display name so your partner knows it's you.");
      return;
    }
    setLoading(true);
    try {
      if (tab === "signup") {
        const { error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: displayName.trim() },
          },
        });
        if (err) {
          setError(err.message);
          return;
        }
        // If email confirmation is on, the session won't exist yet.
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          onAuthed();
        } else {
          setNotice("Account made! Check your email to confirm, then sign in.");
          setTab("signin");
        }
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) {
          setError(err.message);
          return;
        }
        onAuthed();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm lg:max-w-md space-y-4 z-10 my-auto">
      {/* Header — mirrors the home-screen style. */}
      <header className="text-center">
        <h1
          className="text-xl sm:text-3xl lg:text-4xl tracking-tight flex items-center justify-center gap-1 lg:gap-2"
          style={{ color: "var(--pink-dark)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/pixel-heart.gif" alt="" className="w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10" />
          {" Soulbond "}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/pixel-heart.gif" alt="" className="w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10" />
        </h1>
        <p className="text-[8px] sm:text-[10px] lg:text-sm mt-2 opacity-70">
          {tab === "signin" ? "Welcome back!" : "Make an account to save your progress"}
        </p>
      </header>

      <div className="pixel-border bg-white/90 rounded-lg p-5 lg:p-6 space-y-4">
        {/* Tab strip */}
        <div className="grid grid-cols-2 gap-2 text-[10px] lg:text-xs">
          <button
            onClick={() => { setTab("signin"); setError(null); setNotice(null); }}
            className={`pixel-border-sm rounded py-2 ${
              tab === "signin" ? "bg-pink text-white" : "bg-cream"
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setTab("signup"); setError(null); setNotice(null); }}
            className={`pixel-border-sm rounded py-2 ${
              tab === "signup" ? "bg-purple text-white" : "bg-cream"
            }`}
          >
            Sign Up
          </button>
        </div>

        {tab === "signup" && (
          <input
            type="text"
            placeholder="Display name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={20}
            className="w-full px-4 py-3 text-[10px] sm:text-xs lg:text-sm pixel-border-sm rounded bg-cream focus:outline-none focus:border-pink"
          />
        )}

        <input
          type="email"
          placeholder="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-4 py-3 text-[10px] sm:text-xs lg:text-sm pixel-border-sm rounded bg-cream focus:outline-none focus:border-pink"
        />

        <input
          type="password"
          placeholder="Password"
          autoComplete={tab === "signup" ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
          className="w-full px-4 py-3 text-[10px] sm:text-xs lg:text-sm pixel-border-sm rounded bg-cream focus:outline-none focus:border-pink"
        />

        <button
          onClick={submit}
          disabled={loading}
          className="pixel-btn w-full py-3 text-[10px] sm:text-xs lg:text-sm bg-pink text-white rounded disabled:opacity-50"
        >
          {loading ? "…" : tab === "signin" ? "Sign in" : "Create account"}
        </button>

        {error && <p className="text-[9px] text-coral text-center font-bold">{error}</p>}
        {notice && <p className="text-[9px] text-pink-dark text-center">{notice}</p>}

        <div className="text-center">
          <button
            onClick={onGuest}
            className="text-[9px] lg:text-[10px] opacity-60 hover:opacity-100 underline"
          >
            Continue as guest
          </button>
        </div>
      </div>
    </div>
  );
}
