"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

interface Props {
  onAuthed: () => void;
  onGuest: () => void;
  // When true, render as a centered modal overlay that preserves the
  // underlying screen — perfect for letting a mid-game user sign up
  // without leaving their room.
  modal?: boolean;
  onClose?: () => void;
}

// Pixel-art styled sign-in / sign-up screen. Uses Supabase Auth with
// email + password. Display name is saved to user.user_metadata so it
// auto-prefills the player-name field on the lobby screen.
export default function AuthScreen({ onAuthed, onGuest, modal = false, onClose }: Props) {
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const signInWithGoogle = async () => {
    setError(null);
    setLoading(true);
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        // Return to wherever the user started so the OAuth dance doesn't
        // bounce them to a blank page on completion.
        redirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
      },
    });
    setLoading(false);
    if (err) setError(err.message);
    // On success Supabase performs a full page redirect to Google; when
    // the user returns they're handled by the normal session listener.
  };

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

  const body = (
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
        {/* Google sign-in — one-tap OAuth. Falls back gracefully with
            an error if the Google provider isn't configured yet in the
            Supabase dashboard. */}
        <button
          onClick={signInWithGoogle}
          disabled={loading}
          className="pixel-btn w-full py-3 text-[10px] sm:text-xs lg:text-sm bg-white border-2 border-[#4a3548] rounded flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
            <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.3-.2-2H12v3.8h5.4c-.2 1.2-1 2.3-2 3v2.5h3.3c1.9-1.8 3-4.4 3-7.3z" />
            <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.5l-3.3-2.5c-.9.6-2.1 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3v2.6A10 10 0 0 0 12 22z" />
            <path fill="#FBBC05" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3a10 10 0 0 0 0 9l3.4-2.6z" />
            <path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3 7.5l3.4 2.6C7.2 7.7 9.4 5.9 12 5.9z" />
          </svg>
          Continue with Google
        </button>

        <div className="flex items-center gap-2 text-[8px] opacity-40">
          <div className="flex-1 h-px bg-pink-dark/30" />
          <span>or with email</span>
          <div className="flex-1 h-px bg-pink-dark/30" />
        </div>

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
            {modal ? "Keep playing as guest" : "Continue as guest"}
          </button>
        </div>
      </div>
    </div>
  );

  if (!modal) return body;

  // Modal variant — renders over the current screen with a dimmed
  // backdrop so a mid-game user can sign in without losing their room.
  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 overflow-y-auto"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="relative max-h-[92vh] overflow-y-auto w-full max-w-sm lg:max-w-md">
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-1 right-1 z-10 pixel-border-sm bg-white/95 rounded w-7 h-7 flex items-center justify-center text-xs opacity-70 hover:opacity-100"
            title="Close"
          >
            ×
          </button>
        )}
        {body}
      </div>
    </div>
  );
}
