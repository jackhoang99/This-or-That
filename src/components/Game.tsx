"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { topics, getRandomQuestions, fillOptionNames, Question } from "@/lib/questions";
import {
  getRandomChallenges,
  resolveChallengePrompt,
  challengeAtSlot,
  regularIndexForSlot,
  StoredChallenge,
} from "@/lib/challenges";
import PixelHeart from "./PixelHeart";
import Confetti from "./Confetti";
import FloatingHearts from "./FloatingHearts";
import PixelHourglass from "./PixelHourglass";
import PixelClouds from "./PixelClouds";
import PixelRoom, { PETS, ROOM_THEMES, PetSprite } from "./PixelRoom";
import TreasureRoom from "./TreasureRoom";
import SettingsMenu from "./SettingsMenu";
import DrawingCanvas, { DrawingCanvasHandle } from "./DrawingCanvas";
import GameAnswersModal from "./GameAnswersModal";
import Store from "./Store";
import StarsPill from "./StarsPill";
import AuthScreen from "./AuthScreen";
import OnboardingScreen from "./OnboardingScreen";
import LobbyScreen from "./LobbyScreen";
import VersusGame from "./VersusGame";
import GroupGame from "./GroupGame";
import ShareResultCard from "./ShareResultCard";
import type { User } from "@supabase/supabase-js";
import sfx from "@/lib/sfx";
import { useLocale } from "@/lib/i18n";
import { HAIR_COUNT, SHIRT_COUNT, PANTS_COUNT, HAT_COUNT, HAT_NONE } from "./SpriteData";
import SpriteAvatar, { HairTile, ShirtTile, PantsTile, HatTile } from "./SpriteAvatar";

type GameStatus = "onboarding" | "lobby" | "home" | "creating" | "joining" | "waiting" | "customizing" | "selecting_topics" | "playing" | "revealing" | "finished" | "pick_player";

interface GameRoom {
  id: string;
  room_code: string;
  player1_name: string;
  player2_name: string | null;
  selected_topics: string[];
  heart_score: number;
  mode?: "couple" | "friends" | "versus" | "group";
  challenge_token?: string | null;
  player3_id?: string | null;
  player4_id?: string | null;
  player3_name?: string | null;
  player4_name?: string | null;
  player3_avatar?: Record<string, unknown> | null;
  player4_avatar?: Record<string, unknown> | null;
  player3_ready?: boolean;
  player4_ready?: boolean;
  versus_score?: { coupleA: number; coupleB: number };
  versus_rounds?: Array<{ questionIndex: number; winner: "A" | "B" | "tie"; matchesA: number; matchesB: number }>;
  group_players?: Array<{ user_id: string | null; name: string; avatar: Record<string, unknown> | null }>;
  group_round_state?: Record<string, unknown>;
  round_phase?: "answering" | "voting" | "reveal";
  round_started_at?: string | null;
  room_tier?: number;
  total_score?: number;
  stars?: number;
  played_question_ids?: number[];
  played_challenge_ids?: number[];
  current_question: number;
  questions: Question[];
  challenges?: StoredChallenge[];
  status: string;
  player1_pet?: string;
  player2_pet?: string;
  player1_room?: string;
  player2_room?: string;
  player1_gender?: "male" | "female";
  player2_gender?: "male" | "female";
  player1_hair?: number;
  player2_hair?: number;
  player1_shirt?: number;
  player2_shirt?: number;
  player1_pants?: number;
  player2_pants?: number;
  player1_hat?: number;
  player2_hat?: number;
  player1_ready?: boolean;
  player2_ready?: boolean;
  player1_hidden_decor?: string[];
  player2_hidden_decor?: string[];
  player1_owned_fashion?: string[];
  player2_owned_fashion?: string[];
  host_user_id?: string | null;
}

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

const SESSION_KEY = "love-trang-session";

function saveSession(roomId: string, playerNumber: 1 | 2, roomCode: string) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ roomId, playerNumber, roomCode }));
}

function loadSession(): { roomId: string; playerNumber: 1 | 2; roomCode: string } | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

// Tiny green/gray dot showing whether the partner is currently connected.
function PresenceDot({ online }: { online: boolean }) {
  return (
    <span
      className={`inline-block w-1.5 h-1.5 rounded-full ${online ? "bg-green-500" : "bg-gray-400"}`}
      title={online ? "online" : "offline"}
    />
  );
}

// Shared button class for every customization picker tile. Same square
// footprint across categories so the rows line up — smaller on mobile so
// long rows stay on screen.
function tileBtnClass(selected: boolean, disabled: boolean): string {
  const base = "shrink-0 pixel-border-sm rounded w-9 h-9 lg:w-12 lg:h-12 flex items-center justify-center p-0.5 lg:p-1 transition-all overflow-hidden";
  const state = selected
    ? "bg-pink-light/60 ring-2 ring-pink-dark scale-105"
    : "bg-cream hover:bg-pink-light/30";
  const dim = disabled ? "opacity-50 pointer-events-none" : "";
  return `${base} ${state} ${dim}`;
}

export default function Game() {
  const { t } = useLocale();
  const [status, setStatus] = useState<GameStatus>("home");
  const [playerName, setPlayerName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [playerNumber, setPlayerNumber] = useState<1 | 2>(1);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [myAnswer, setMyAnswer] = useState<string | null>(null);
  const [partnerAnswer, setPartnerAnswer] = useState<string | null>(null);
  const [heartAnim, setHeartAnim] = useState("");
  const [showConfetti, setShowConfetti] = useState(false);
  const [error, setError] = useState("");
  const [roundResult, setRoundResult] = useState<"match" | "miss" | null>(null);
  const [matchSpeech, setMatchSpeech] = useState<string | null>(null);
  const [partnerHasPicked, setPartnerHasPicked] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [pendingRoom, setPendingRoom] = useState<GameRoom | null>(null);
  const [partnerOnline, setPartnerOnline] = useState(false);
  // Challenge (personal question) state
  const [challengeDraft, setChallengeDraft] = useState("");
  const [myChallengeAnswer, setMyChallengeAnswer] = useState<string | null>(null);
  const [partnerChallengeAnswer, setPartnerChallengeAnswer] = useState<string | null>(null);
  const [challengeJudgment, setChallengeJudgment] = useState<boolean | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [answersOpen, setAnswersOpen] = useState(false);
  const [storeOpen, setStoreOpen] = useState(false);
  const [tierUpBanner, setTierUpBanner] = useState<number | null>(null);
  const [achievementToast, setAchievementToast] = useState<string | null>(null);
  const [guestChipDismissed, setGuestChipDismissed] = useState(false);
  const [mode, setMode] = useState<"couple" | "friends">("couple");
  // Top-level room kind selected from the lobby. "classic" preserves the
  // existing 2-player flow (uses `mode` above as the topic filter sub-
  // toggle). "versus" and "group" route to dedicated game components and
  // store mode='versus'/'group' on game_rooms.
  const [roomKind, setRoomKind] = useState<"classic" | "versus" | "group">("classic");
  // Vs Mode sub-option on the guest home + (eventually) create flow.
  // Display-only for now — match-type doesn't yet gate topics, but
  // having the selected state wired makes the UI feel alive instead of
  // dead. Mirrors LobbyScreen's local state so guest + signed-in users
  // see the same behavior.
  const [vsMatchType, setVsMatchType] = useState<"couple_couple" | "couple_friends" | "friends_friends">("couple_couple");
  // True when the current user joined a versus room as a spectator (both
  // couple slots were already filled). Drives the SpectatorView render
  // path inside VersusGame.
  const [isSpectator, setIsSpectator] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  interface UserProfile {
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
    friend_code?: string;
  }
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [personalRoom, setPersonalRoom] = useState<GameRoom | null>(null);
  const [storeOpenLobby, setStoreOpenLobby] = useState(false);

  const [customizeTab, setCustomizeTab] = useState<
    "body" | "hair" | "shirt" | "pants" | "hat" | "room" | "pet"
  >("body");
  const drawingCanvasRef = useRef<DrawingCanvasHandle | null>(null);

  // Refs to avoid stale closures in subscription callbacks
  const roomRef = useRef(room);
  const playerNumberRef = useRef(playerNumber);
  const statusRef = useRef(status);
  useEffect(() => { roomRef.current = room; }, [room]);
  useEffect(() => { playerNumberRef.current = playerNumber; }, [playerNumber]);
  useEffect(() => { statusRef.current = status; }, [status]);

  // Derived helpers for the current question / challenge. Declared here
  // (above the effects that use them) so TS doesn't complain about
  // temporal-dead-zone access.
  const regularQuestionCount = room?.questions?.length || 0;
  const challengeCount = room?.challenges?.length || 0;
  const totalQuestions = regularQuestionCount + challengeCount;
  const currentIdx = room?.current_question || 0;
  const currentChallenge: StoredChallenge | null = challengeAtSlot(
    room?.challenges,
    currentIdx,
    regularQuestionCount,
  );
  const isChallenge = !!currentChallenge;
  const regularQuestionIdx = regularIndexForSlot(
    room?.challenges,
    currentIdx,
    regularQuestionCount,
  );
  const challengeTargetIsMe = currentChallenge?.target === playerNumber;
  const isDrawingChallenge = currentChallenge?.kind === "drawing";
  const challengePromptText = currentChallenge && room
    ? resolveChallengePrompt(currentChallenge, room.player1_name, room.player2_name)
    : "";
  const currentQuestion = !isChallenge && regularQuestionIdx >= 0
    ? room?.questions?.[regularQuestionIdx]
    : undefined;
  const questionNumber = currentIdx + 1;

  // Initialize the sfx enable flag from localStorage so the user's
  // preference survives across sessions without needing a server round
  // trip.
  useEffect(() => {
    if (typeof window === "undefined") return;
    sfx.setEnabled(localStorage.getItem("love-trang-sfx-on") !== "0");
  }, []);

  // Auto-fill room code from a shared link (?code=ABCDE) so a tapped
  // share URL lands the user on the join screen with the code already
  // in place.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const urlCode = params.get("code");
    if (urlCode) {
      setRoomCode(urlCode.toUpperCase());
      // Only auto-open the join screen if we're on the initial home
      // screen — don't interrupt an active game or saved session.
      if (status === "home") setStatus("joining");
      // Clean up the URL so reloading later doesn't force the join flow.
      const clean = window.location.origin + window.location.pathname;
      window.history.replaceState({}, "", clean);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Versus / group challenge link handler. URL shape: ?challenge=<token>.
  // Looks up the room, then either:
  //   - versus: claim the next free player slot (3 then 4); if both
  //     player slots are taken AND the user is signed in, register them
  //     as a spectator instead.
  //   - group: append to group_players if there's room, else spectate.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const token = params.get("challenge");
    if (!token) return;
    const clean = window.location.origin + window.location.pathname;
    window.history.replaceState({}, "", clean);
    (async () => {
      const { data: target } = await supabase
        .from("game_rooms")
        .select("*")
        .eq("challenge_token", token)
        .maybeSingle();
      if (!target) {
        setError("Challenge link is no longer valid.");
        return;
      }
      const targetRoom = target as GameRoom;
      const joinerName =
        playerName.trim() ||
        ((authUser?.user_metadata as { display_name?: string } | undefined)?.display_name
          ?? authUser?.email?.split("@")[0]
          ?? "Player");

      if (targetRoom.mode === "versus") {
        // Try player 3, then player 4. If both filled, become spectator.
        const slot3Free = !targetRoom.player3_name;
        const slot4Free = !targetRoom.player4_name;
        const claimSlot: 3 | 4 | null = slot3Free ? 3 : slot4Free ? 4 : null;
        if (claimSlot) {
          const updates: Record<string, unknown> = {
            [`player${claimSlot}_name`]: joinerName,
            [`player${claimSlot}_id`]: authUser?.id ?? null,
          };
          await supabase.from("game_rooms").update(updates).eq("id", targetRoom.id);
          const refreshed = { ...targetRoom, ...updates } as GameRoom;
          setRoom(refreshed);
          setPlayerNumber(claimSlot as 1 | 2);
          setStatus("customizing");
          saveSession(targetRoom.id, claimSlot as 1 | 2, targetRoom.room_code);
          return;
        }
        // Spectate path — only signed-in users can spectate; cap at 10.
        if (!authUser) {
          setError("Both couple slots filled. Sign in to spectate.");
          return;
        }
        const { count } = await supabase
          .from("spectators")
          .select("id", { count: "exact", head: true })
          .eq("room_id", targetRoom.id);
        if ((count ?? 0) >= 10) {
          setError("Spectator slots are full (10/10).");
          return;
        }
        await supabase.from("spectators").upsert(
          { room_id: targetRoom.id, user_id: authUser.id, display_name: joinerName },
          { onConflict: "room_id,user_id" },
        );
        setRoom(targetRoom);
        setPlayerNumber(1); // unused but keeps types happy; isSpectator branch keys off myPlayerNumber=null
        // Sentinel: we use a fake playerNumber=0 path in the routing
        // below — simpler to just set status and let VersusGame's
        // myPlayerNumber=null prop drive the spectator UI. The wrapper
        // already handles this via a separate spectator flag.
        // For now: store the spectator flag on a piece of state.
        setIsSpectator(true);
        setStatus("playing");
        return;
      }

      if (targetRoom.mode === "group") {
        const roster =
          (targetRoom.group_players as GameRoom["group_players"]) ?? [];
        if (roster.length >= 8) {
          setError("Group is full (8/8).");
          return;
        }
        const next = [
          ...roster,
          { user_id: authUser?.id ?? null, name: joinerName, avatar: null },
        ];
        await supabase.from("game_rooms").update({ group_players: next }).eq("id", targetRoom.id);
        setRoom({ ...targetRoom, group_players: next });
        setPlayerNumber(1);
        setStatus("customizing");
        saveSession(targetRoom.id, 1, targetRoom.room_code);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Supabase auth subscription — tracks the current user so signed-in
  // players get their display name pre-filled and can show up as the
  // room host on new rooms.
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthUser(session?.user ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      setAuthUser(session?.user ?? null);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  // Load (or seed) the user_profile whenever auth state changes, so
  // the lobby can show persistent stars + customization.
  useEffect(() => {
    if (!authUser) {
      setProfile(null);
      setPersonalRoom(null);
      return;
    }
    (async () => {
      const { data } = await supabase
        .from("user_profiles")
        .select("user_id, stars, room_theme, pet, gender, hair, shirt, pants, hat, hidden_decor, owned_fashion, friend_code")
        .eq("user_id", authUser.id)
        .maybeSingle();
      if (data) {
        setProfile(data as UserProfile);
        return;
      }
      // First login — create a row with defaults.
      const defaults: UserProfile = {
        user_id: authUser.id,
        stars: 10,
        room_theme: "pink_cozy",
        pet: "cat",
        gender: "male",
        hair: 0,
        shirt: 1,
        pants: 0,
        hat: -1,
        hidden_decor: [],
        owned_fashion: ["hair_0","hair_1","hair_2","shirt_0","shirt_1","shirt_2","pants_0","pants_1","hat_none"],
      };
      await supabase.from("user_profiles").upsert(defaults, { onConflict: "user_id" });
      setProfile(defaults);
    })();

    // Find or create the user's hidden "personal room" — a game_rooms
    // row with status = "personal" used as the storage backend for the
    // Store on the lobby. One per user.
    (async () => {
      const { data: existing } = await supabase
        .from("game_rooms")
        .select("*")
        .eq("host_user_id", authUser.id)
        .eq("status", "personal")
        .maybeSingle();
      if (existing) {
        setPersonalRoom(existing as GameRoom);
        return;
      }
      const { data: created } = await supabase
        .from("game_rooms")
        .insert({
          room_code: `ME-${authUser.id.slice(0, 6).toUpperCase()}`,
          player1_name: (authUser.user_metadata as { display_name?: string } | undefined)?.display_name
            || authUser.email?.split("@")[0] || "You",
          status: "personal",
          heart_score: 10,
          room_tier: 1,
          stars: 10,
          mode: "couple",
          host_user_id: authUser.id,
        })
        .select()
        .single();
      if (created) setPersonalRoom(created as GameRoom);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser]);

  // Auto-fill player name from the signed-in user's metadata / email
  // the first time auth state lands. Respects any name the user typed.
  useEffect(() => {
    if (authUser && !playerName) {
      const meta = authUser.user_metadata as { display_name?: string } | undefined;
      const inferred = meta?.display_name || authUser.email?.split("@")[0] || "";
      if (inferred) setPlayerName(inferred);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser]);

  // Mirror the active classic room's current-player slot back to
  // user_profiles. The in-game Store (🏪 top-left during play) writes
  // to game_rooms.player{N}_*, which would otherwise never reach the
  // authoritative user_profiles row — stars spent / fashion swapped
  // in-game would reset next login.
  useEffect(() => {
    if (!authUser || !room || !profile) return;
    const isClassic = !room.mode || room.mode === "couple" || room.mode === "friends";
    if (!isClassic) return;
    if (playerNumber !== 1 && playerNumber !== 2) return;
    const prefix = playerNumber === 1 ? "player1" : "player2";
    const r = room as unknown as Record<string, unknown>;
    const target = {
      gender: (r[`${prefix}_gender`] as "male" | "female" | undefined) ?? profile.gender,
      hair: (r[`${prefix}_hair`] as number | undefined) ?? profile.hair,
      shirt: (r[`${prefix}_shirt`] as number | undefined) ?? profile.shirt,
      pants: (r[`${prefix}_pants`] as number | undefined) ?? profile.pants,
      hat: (r[`${prefix}_hat`] as number | undefined) ?? profile.hat,
      pet: (r[`${prefix}_pet`] as string | undefined) ?? profile.pet,
      room_theme: (r[`${prefix}_room`] as string | undefined) ?? profile.room_theme,
      hidden_decor: (r[`${prefix}_hidden_decor`] as string[] | undefined) ?? profile.hidden_decor,
      owned_fashion: (r[`${prefix}_owned_fashion`] as string[] | undefined) ?? profile.owned_fashion,
      stars: (room.stars as number | undefined) ?? profile.stars,
    };
    const drifted =
      target.gender !== profile.gender ||
      target.hair !== profile.hair ||
      target.shirt !== profile.shirt ||
      target.pants !== profile.pants ||
      target.hat !== profile.hat ||
      target.pet !== profile.pet ||
      target.room_theme !== profile.room_theme ||
      target.stars !== profile.stars ||
      JSON.stringify(target.hidden_decor) !== JSON.stringify(profile.hidden_decor) ||
      JSON.stringify(target.owned_fashion) !== JSON.stringify(profile.owned_fashion);
    if (!drifted) return;
    setProfile((prev) => (prev ? { ...prev, ...target } : prev));
    supabase
      .from("user_profiles")
      .update(target)
      .eq("user_id", authUser.id)
      .then();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    authUser,
    playerNumber,
    room?.mode,
    room?.stars,
    room?.player1_gender,
    room?.player1_hair,
    room?.player1_shirt,
    room?.player1_pants,
    room?.player1_hat,
    room?.player1_pet,
    room?.player1_room,
    room?.player1_hidden_decor,
    room?.player1_owned_fashion,
    room?.player2_gender,
    room?.player2_hair,
    room?.player2_shirt,
    room?.player2_pants,
    room?.player2_hat,
    room?.player2_pet,
    room?.player2_room,
    room?.player2_hidden_decor,
    room?.player2_owned_fashion,
  ]);

  // Mirror personalRoom fashion/theme changes back to user_profiles.
  // The Store writes to game_rooms (personal), but the lobby preview
  // reads from user_profiles. Without this sync the two diverge — you
  // see the new outfit in the Store but the old one in the lobby card.
  useEffect(() => {
    if (!authUser || !personalRoom || !profile) return;
    const target = {
      gender: (personalRoom.player1_gender ?? profile.gender) as "male" | "female",
      hair: personalRoom.player1_hair ?? profile.hair,
      shirt: personalRoom.player1_shirt ?? profile.shirt,
      pants: personalRoom.player1_pants ?? profile.pants,
      hat: personalRoom.player1_hat ?? profile.hat,
      pet: personalRoom.player1_pet ?? profile.pet,
      room_theme: personalRoom.player1_room ?? profile.room_theme,
      hidden_decor: personalRoom.player1_hidden_decor ?? profile.hidden_decor,
    };
    const drifted =
      target.gender !== profile.gender ||
      target.hair !== profile.hair ||
      target.shirt !== profile.shirt ||
      target.pants !== profile.pants ||
      target.hat !== profile.hat ||
      target.pet !== profile.pet ||
      target.room_theme !== profile.room_theme ||
      JSON.stringify(target.hidden_decor) !== JSON.stringify(profile.hidden_decor);
    if (!drifted) return;
    setProfile((prev) => (prev ? { ...prev, ...target } : prev));
    supabase
      .from("user_profiles")
      .update(target)
      .eq("user_id", authUser.id)
      .then();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    authUser,
    personalRoom?.player1_gender,
    personalRoom?.player1_hair,
    personalRoom?.player1_shirt,
    personalRoom?.player1_pants,
    personalRoom?.player1_hat,
    personalRoom?.player1_pet,
    personalRoom?.player1_room,
    personalRoom?.player1_hidden_decor,
  ]);

  // Route signed-in users to the lobby (or onboarding, first time) when
  // they land on the plain "home" screen with no saved room session.
  useEffect(() => {
    if (!authUser) return;
    if (status !== "home") return;
    if (room) return; // let auto-rejoin take precedence
    const meta = authUser.user_metadata as { seen_onboarding?: boolean } | undefined;
    setStatus(meta?.seen_onboarding ? "lobby" : "onboarding");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser, status]);

  // Auto-rejoin from localStorage on mount
  useEffect(() => {
    const session = loadSession();
    if (!session) return;

    const rejoin = async () => {
      const { data: existingRoom } = await supabase
        .from("game_rooms")
        .select("*")
        .eq("id", session.roomId)
        .single();

      if (!existingRoom || existingRoom.status === "finished") {
        clearSession();
        return;
      }

      const pNum = session.playerNumber;
      setRoom(existingRoom);
      setPlayerNumber(pNum);
      setRoomCode(session.roomCode);
      setPlayerName(pNum === 1 ? existingRoom.player1_name : existingRoom.player2_name || "");
      setSelectedTopics(existingRoom.selected_topics || []);

      // Restore answer state if mid-game
      if (existingRoom.status === "playing" && existingRoom.questions?.length > 0) {
        const rIdx = regularIndexForSlot(
          existingRoom.challenges,
          existingRoom.current_question,
          existingRoom.questions.length,
        );
        const currentQ = rIdx >= 0 ? existingRoom.questions[rIdx] : null;
        if (currentQ) {
          const { data: myAns } = await supabase
            .from("answers")
            .select("answer")
            .eq("room_id", existingRoom.id)
            .eq("question_id", currentQ.id)
            .eq("player_number", pNum)
            .maybeSingle();

          const { data: partnerAns } = await supabase
            .from("answers")
            .select("answer")
            .eq("room_id", existingRoom.id)
            .eq("question_id", currentQ.id)
            .eq("player_number", pNum === 1 ? 2 : 1)
            .maybeSingle();

          if (myAns) setMyAnswer(myAns.answer);
          if (partnerAns) {
            setPartnerHasPicked(true);
            setPartnerAnswer(partnerAns.answer);
          }
        }
      }

      setStatus(existingRoom.status as GameStatus);
    };

    rejoin();
  }, []);

  // Polling fallback: if we submitted our answer but haven't received partner's,
  // periodically check the database in case the realtime event was missed
  useEffect(() => {
    if (!myAnswer || partnerAnswer || status !== "playing" || !room) return;

    const rIdx = regularIndexForSlot(room.challenges, room.current_question, room.questions.length);
    if (rIdx < 0) return;
    const questionId = room.questions[rIdx]?.id;
    if (!questionId) return;

    const pollForPartnerAnswer = async () => {
      const { data } = await supabase
        .from("answers")
        .select("answer")
        .eq("room_id", room.id)
        .eq("question_id", questionId)
        .eq("player_number", playerNumber === 1 ? 2 : 1)
        .maybeSingle();

      if (data) {
        setPartnerHasPicked(true);
        setPartnerAnswer(data.answer);
      }
    };

    // Poll every 3 seconds as a fallback
    const interval = setInterval(pollForPartnerAnswer, 3000);
    return () => clearInterval(interval);
  }, [myAnswer, partnerAnswer, status, room?.id, room?.current_question, playerNumber]);

  // Subscribe to room changes — only re-subscribe when room ID changes
  useEffect(() => {
    if (!room?.id) return;
    const roomId = room.id;

    const channel = supabase
      .channel(`room-${roomId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "game_rooms", filter: `id=eq.${roomId}` },
        (payload) => {
          // Supabase postgres_changes UPDATE payloads only contain the
          // CHANGED columns + primary key (unless REPLICA IDENTITY FULL is
          // set). We can't replace the whole row with this partial payload.
          // Instead we merge: start from prev (has every field), then
          // overlay the partial payload — but *skip* my own player fields
          // so my optimistic local updates aren't clobbered by stale echoes.
          const updated = payload.new as Partial<GameRoom>;
          const me = playerNumberRef.current;
          const myPrefix = `player${me}_`;

          // Snapshot the question index BEFORE applying the merge so we
          // can detect when player1's nextQuestion() writes a new value.
          const prevQuestionIdx = roomRef.current?.current_question;

          setRoom((prev) => {
            if (!prev) return updated as GameRoom;
            const merged: Record<string, unknown> = { ...(prev as unknown as Record<string, unknown>) };
            for (const key of Object.keys(updated as unknown as Record<string, unknown>)) {
              if (!key.startsWith(myPrefix)) {
                merged[key] = (updated as unknown as Record<string, unknown>)[key];
              }
            }
            return merged as unknown as GameRoom;
          });

          // Sync topic selections from the other player
          if (updated.selected_topics) {
            setSelectedTopics(updated.selected_topics);
          }

          // Question advanced (player1 called nextQuestion) — reset the
          // reveal/answer state locally so both sides move on together.
          if (
            updated.current_question !== undefined &&
            prevQuestionIdx !== undefined &&
            updated.current_question > prevQuestionIdx
          ) {
            setMyAnswer(null);
            setPartnerAnswer(null);
            setPartnerHasPicked(false);
            setRoundResult(null);
            setCountdown(null);
            setMatchSpeech(null);
            setHeartAnim("");
            setShowConfetti(false);
            setMyChallengeAnswer(null);
            setPartnerChallengeAnswer(null);
            setChallengeJudgment(null);
            setChallengeDraft("");
            if (updated.status === "finished") {
              setStatus("finished");
            } else {
              setStatus("playing");
            }
          }

          const currentStatus = statusRef.current;
          if (updated.status === "customizing" && currentStatus === "waiting") {
            setStatus("customizing");
          }
          if (updated.status === "selecting_topics" && (currentStatus === "waiting" || currentStatus === "customizing" || currentStatus === "finished")) {
            setSelectedTopics([]);
            setMyAnswer(null);
            setPartnerAnswer(null);
            setPartnerHasPicked(false);
            setRoundResult(null);
            setCountdown(null);
            setStatus("selecting_topics");
          }
          if (updated.status === "playing") {
            if (
              currentStatus === "selecting_topics" ||
              currentStatus === "waiting" ||
              currentStatus === "finished" ||
              currentStatus === "customizing"
            ) {
              // Starting a game (fresh, rematch, or from customizing) —
              // drop straight into play and clear any leftover round state.
              setMyAnswer(null);
              setPartnerAnswer(null);
              setPartnerHasPicked(false);
              setRoundResult(null);
              setCountdown(null);
              setStatus("playing");
            }
            // If currently revealing, don't interrupt — the auto-advance timer
            // will handle the transition for both players
          }
          if (updated.status === "finished") {
            setStatus("finished");
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "answers", filter: `room_id=eq.${roomId}` },
        (payload) => {
          const ans = payload.new as { player_number: number; answer: string; question_id: number };
          const currentRoom = roomRef.current;
          const currentPlayerNumber = playerNumberRef.current;
          const rIdx = currentRoom
            ? regularIndexForSlot(currentRoom.challenges, currentRoom.current_question, currentRoom.questions.length)
            : -1;
          if (
            ans.player_number !== currentPlayerNumber &&
            currentRoom &&
            rIdx >= 0 &&
            ans.question_id === currentRoom.questions[rIdx]?.id
          ) {
            setPartnerHasPicked(true);
            setPartnerAnswer(ans.answer);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "challenge_answers", filter: `room_id=eq.${roomId}` },
        (payload) => {
          const row = payload.new as { player_number: number; answer: string; challenge_id: number; judged: boolean | null };
          const currentRoom = roomRef.current;
          const currentPlayerNumber = playerNumberRef.current;
          if (!currentRoom?.challenges) return;
          const active = challengeAtSlot(
            currentRoom.challenges,
            currentRoom.current_question || 0,
            currentRoom.questions?.length ?? 0,
          );
          if (!active || row.challenge_id !== active.id) return;
          if (row.player_number === currentPlayerNumber) return; // my own insert handled locally
          setPartnerChallengeAnswer(row.answer);
          if (row.judged !== null) setChallengeJudgment(row.judged);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "challenge_answers", filter: `room_id=eq.${roomId}` },
        (payload) => {
          const row = payload.new as { player_number: number; answer: string; challenge_id: number; judged: boolean | null };
          const currentRoom = roomRef.current;
          const currentPlayerNumber = playerNumberRef.current;
          if (!currentRoom?.challenges) return;
          const active = challengeAtSlot(
            currentRoom.challenges,
            currentRoom.current_question || 0,
            currentRoom.questions?.length ?? 0,
          );
          if (!active || row.challenge_id !== active.id) return;
          // The guesser's row is the one that gets `judged` set.
          if (row.player_number === currentPlayerNumber && row.judged !== null) {
            setChallengeJudgment(row.judged);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [room?.id]);

  // Presence — show whether the partner is currently connected. Uses a
  // dedicated Supabase Realtime presence channel keyed by player number.
  useEffect(() => {
    if (!room?.id) return;
    const me = String(playerNumber);
    const partnerKey = String(playerNumber === 1 ? 2 : 1);

    const presence = supabase.channel(`presence-${room.id}`, {
      config: { presence: { key: me } },
    });

    const syncPartner = () => {
      const state = presence.presenceState();
      setPartnerOnline(partnerKey in state);
    };

    presence
      .on("presence", { event: "sync" }, syncPartner)
      .on("presence", { event: "join" }, syncPartner)
      .on("presence", { event: "leave" }, syncPartner)
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await presence.track({ at: new Date().toISOString() });
        }
      });

    return () => {
      supabase.removeChannel(presence);
    };
  }, [room?.id, playerNumber]);

  // Advance customizing → selecting_topics when both players are marked ready.
  // Previously this was fired inline inside toggleReady, which had a race: if
  // both players clicked "Ready" before each other's realtime echo arrived,
  // neither saw the partner as ready at click-time and the advance never
  // fired — leaving the game stuck on the "STARTING…" button.
  const advancingToTopicsRef = useRef(false);
  useEffect(() => {
    if (status !== "customizing") {
      advancingToTopicsRef.current = false;
      return;
    }
    if (!room || !room.player1_ready || !room.player2_ready) return;
    if (playerNumber !== 1) return; // only player1 owns the DB write
    if (advancingToTopicsRef.current) return;
    advancingToTopicsRef.current = true;
    (async () => {
      const { error } = await supabase
        .from("game_rooms")
        .update({ status: "selecting_topics" })
        .eq("id", room.id);
      if (error) {
        console.error("advance to selecting_topics failed", error);
        advancingToTopicsRef.current = false;
        setError(`Couldn't start game: ${error.message}`);
      } else {
        setStatus("selecting_topics");
      }
    })();
  }, [status, playerNumber, room]);

  // Rescue effect for classic rooms: once both partners are present,
  // flip both ready flags to true. Fashion + theme now live in the
  // Store, so there's no mid-flow picker for the user to toggle ready
  // themselves. Host-only write guards against races. Also saves
  // legacy rooms that predate the auto-ready insert change.
  useEffect(() => {
    if (status !== "customizing" || !room || playerNumber !== 1) return;
    const isClassic = !room.mode || room.mode === "couple" || room.mode === "friends";
    if (!isClassic) return;
    if (!room.player1_name || !room.player2_name) return;
    if (room.player1_ready && room.player2_ready) return;
    supabase
      .from("game_rooms")
      .update({ player1_ready: true, player2_ready: true })
      .eq("id", room.id)
      .then();
  }, [status, playerNumber, room]);

  // Each signed-in player appends this game's question / challenge ids
  // to their own user_profile so they never see them again in any
  // future room (and their partner, if also signed in, skips them too).
  // Runs for both players independently; each only writes their own row
  // thanks to the "update own" RLS policy.
  const profileInsertedRef = useRef(false);
  useEffect(() => {
    if (status !== "finished") {
      profileInsertedRef.current = false;
      return;
    }
    if (!authUser || !room || profileInsertedRef.current) return;
    profileInsertedRef.current = true;
    (async () => {
      const qIds = (room.questions ?? []).map((q) => q.id);
      const cIds = (room.challenges ?? []).map((c) => c.id);
      const { data: existing } = await supabase
        .from("user_profiles")
        .select("played_question_ids, played_challenge_ids")
        .eq("user_id", authUser.id)
        .maybeSingle();
      const mergedQ = Array.from(new Set([...(existing?.played_question_ids ?? []), ...qIds]));
      const mergedC = Array.from(new Set([...(existing?.played_challenge_ids ?? []), ...cIds]));
      await supabase.from("user_profiles").upsert(
        {
          user_id: authUser.id,
          played_question_ids: mergedQ,
          played_challenge_ids: mergedC,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
    })();
  }, [status, authUser, room]);

  // Persist a row in game_history when the game ends. Only player1 inserts
  // (avoids duplicates) and we guard with a ref so the insert fires once
  // per finish even if the effect re-runs.
  const historyInsertedRef = useRef(false);
  useEffect(() => {
    if (status !== "finished") {
      historyInsertedRef.current = false;
      return;
    }
    if (playerNumber !== 1) return;
    if (!room || historyInsertedRef.current) return;
    historyInsertedRef.current = true;
    const finalScore = room.heart_score ?? 0;
    const newTotal = (room.total_score ?? 0) + finalScore;
    supabase
      .from("game_history")
      .insert({
        room_id: room.id,
        room_code: room.room_code,
        player1_name: room.player1_name,
        player2_name: room.player2_name,
        final_score: finalScore,
        questions_count: room.questions?.length ?? 0,
        selected_topics: room.selected_topics ?? [],
        questions_snapshot: room.questions ?? [],
        challenges_snapshot: room.challenges ?? [],
      })
      .then();
    supabase
      .from("game_rooms")
      .update({ total_score: newTotal })
      .eq("id", room.id)
      .then();
    setRoom((prev) => (prev ? { ...prev, total_score: newTotal } : prev));

    // Achievement: both players get a "full_score_wins" bump whenever the
    // couple finishes a game at the maximum heart score.
    if (finalScore >= 100) {
      (async () => {
        for (const pNum of [1, 2] as const) {
          const { data: existing } = await supabase
            .from("room_achievements")
            .select("full_score_wins")
            .eq("room_id", room.id)
            .eq("player_number", pNum)
            .maybeSingle();
          const nextCount = (existing?.full_score_wins ?? 0) + 1;
          await supabase
            .from("room_achievements")
            .upsert(
              { room_id: room.id, player_number: pNum, full_score_wins: nextCount, updated_at: new Date().toISOString() },
              { onConflict: "room_id,player_number" },
            );
        }
      })();
    }
  }, [status, playerNumber, room]);

  // Challenge reveal — fires when both players have submitted and the
  // target has judged. Mirrors the regular reveal: play the heart anim,
  // pop a match/miss speech bubble, run a 3s countdown, and let player1
  // advance via nextQuestion.
  useEffect(() => {
    if (!isChallenge) return;
    if (status !== "playing") return;
    if (challengeJudgment === null) return;
    if (!myChallengeAnswer || !partnerChallengeAnswer) return;

    setStatus("revealing");
    setRoundResult(challengeJudgment ? "match" : "miss");
    setHeartAnim(challengeJudgment ? "heart-pop" : "heart-break");
    if (challengeJudgment) {
      setShowConfetti(true);
      const cheers = ["WOW!", "YES!", "CORRECT!", "NICE!", "LOVE IT!"];
      setMatchSpeech(cheers[Math.floor(Math.random() * cheers.length)]);
    } else {
      const oops = ["OOPS!", "CLOSE!", "NOT QUITE!", "AWW!"];
      setMatchSpeech(oops[Math.floor(Math.random() * oops.length)]);
    }
    setTimeout(() => {
      setHeartAnim("");
      setShowConfetti(false);
      setMatchSpeech(null);
    }, 2000);
    setCountdown(2);
    const countdownInterval = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(countdownInterval);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    if (playerNumber === 1) {
      setTimeout(() => {
        nextQuestion();
      }, 2000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isChallenge, challengeJudgment, myChallengeAnswer, partnerChallengeAnswer]);

  // Award one star to the shared room wallet whenever the couple matches
  // (or correctly judges a personal/drawing challenge). Stars are spent
  // in the Store to buy furniture for each player's room.
  const awardStar = async () => {
    if (!room) return;
    const newStars = (room.stars ?? 0) + 1;
    setRoom((prev) => (prev ? { ...prev, stars: newStars } : prev));
    await supabase.from("game_rooms").update({ stars: newStars }).eq("id", room.id);
    sfx.star();
    // Mirror to the player's profile so the Lobby's persistent ⭐ wallet
    // grows alongside the room's per-game wallet.
    if (authUser && profile) {
      const next = profile.stars + 1;
      setProfile({ ...profile, stars: next });
      supabase.from("user_profiles").update({ stars: next }).eq("user_id", authUser.id).then();
    }
  };

  // Tiered gift pools — each tier unlocks a fancier set of presents.
  const TREASURE_TIERS: string[][] = [
    ["🎁", "🎀", "🍰", "🌸"],
    ["💎", "🌹", "🧸", "🍫"],
    ["💍", "🍾", "⭐", "🏵"],
    ["🏆", "👑", "🌈", "🪄"],
  ];
  const pickGiftForTier = (tier: number) => {
    const set = TREASURE_TIERS[Math.min(Math.max(0, tier - 1), TREASURE_TIERS.length - 1)];
    return set[Math.floor(Math.random() * set.length)];
  };

  // Apply a heart-score delta. When the bar would fill to 100 the tier
  // auto-increments, a tier-matched gift drops for each player, and the
  // bar resets to 0 so the couple can keep climbing (1000 → 2000 → ...).
  const applyScoreDelta = async (delta: number, canWrite: boolean) => {
    if (!room) return;
    const current = room.heart_score ?? 10;
    const currentTier = room.room_tier ?? 1;
    const raw = current + delta;
    const tierUp = raw >= 100;
    const newScore = tierUp ? 0 : Math.max(0, Math.min(100, raw));
    const newTier = tierUp ? currentTier + 1 : currentTier;

    if (tierUp) {
      setTierUpBanner(currentTier);
      setShowConfetti(true);
      setAchievementToast(`🏆 Tier ${currentTier} completed — a gift was added to your room!`);
      sfx.tierUp();
      setTimeout(() => {
        setTierUpBanner(null);
        setShowConfetti(false);
      }, 2500);
      setTimeout(() => setAchievementToast(null), 3500);
    }

    setRoom((prev) => (prev ? { ...prev, heart_score: newScore, room_tier: newTier } : prev));

    if (canWrite) {
      await supabase
        .from("game_rooms")
        .update({ heart_score: newScore, room_tier: newTier })
        .eq("id", room.id);
      if (tierUp) {
        const gift = pickGiftForTier(currentTier);
        // Pick a tier-themed furniture reward and put one copy in
        // each player's inventory (placed=false). Players choose
        // where to put it via the Store → Inventory flow.
        const TIER_FURNITURE = [
          ["sheet_heart", "trophy", "sheet_chest", "fireplace"],   // tier 1 → 2
          ["painting", "sheet_diamond", "guitar", "fish"],         // tier 2 → 3
          ["piano", "arcade", "sheet_plant_tall", "sheet_tv_stand"], // tier 3+ →
        ];
        const pool = TIER_FURNITURE[Math.min(currentTier - 1, TIER_FURNITURE.length - 1)];
        const itemId = pool[Math.floor(Math.random() * pool.length)];
        for (const pNum of [1, 2] as const) {
          // Treasure chest (visual celebration)
          await supabase.from("room_treasures").insert({
            room_id: room.id,
            player_number: pNum,
            gift_type: gift,
            x: 30 + Math.random() * 40,
            y: 30 + Math.random() * 40,
            opened: false,
          });
          // Furniture inventory item — non-destructive, lives in
          // their inventory until they decide to place it.
          await supabase.from("room_furniture").insert({
            room_id: room.id,
            player_number: pNum,
            item_id: itemId,
            x: 50,
            y: 50,
            placed: false,
            rotation: 0,
          });
        }
      }
    }
  };

  // Check for reveal condition (regular questions)
  useEffect(() => {
    if (isChallenge) return; // challenge reveal handled separately
    if (myAnswer && partnerAnswer && status === "playing") {
      setStatus("revealing");
      const isMatch = myAnswer === partnerAnswer;
      setRoundResult(isMatch ? "match" : "miss");
      setHeartAnim(isMatch ? "heart-pop" : "heart-break");

      if (isMatch) {
        setShowConfetti(true);
        const cheers = ["WOW!", "YES!", "MATCH!", "OMG!", "BOOM!", "COOL!", "LOVE!"];
        setMatchSpeech(cheers[Math.floor(Math.random() * cheers.length)]);
      } else {
        const oops = ["OOPS!", "AWW!", "HMM...", "OH NO!", "WELP!", "UH OH!"];
        setMatchSpeech(oops[Math.floor(Math.random() * oops.length)]);
      }

      // Match = +10, miss = -5. When the bar hits 100 the tier increments
      // and a treasure drops (handled by applyScoreDelta).
      applyScoreDelta(isMatch ? 10 : -5, playerNumber === 1);
      if (isMatch && playerNumber === 1) awardStar();
      if (isMatch) sfx.match(); else sfx.miss();

      setTimeout(() => {
        setHeartAnim("");
        setShowConfetti(false);
        setMatchSpeech(null);
      }, 2000);

      // Start countdown: 2, 1, then advance. Tighter pacing keeps the
      // game moving — players can still see the reveal animation.
      setCountdown(2);
      const countdownInterval = setInterval(() => {
        setCountdown((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(countdownInterval);
            return null;
          }
          return prev - 1;
        });
      }, 1000);

      // Only player 1 schedules the advance and writes the new current_question
      // to the DB. Player 2 reacts to the realtime echo (handled in the main
      // postgres_changes listener), which keeps both clients in lockstep even
      // if one ran its timer slightly earlier than the other.
      if (playerNumber === 1) {
        setTimeout(() => {
          nextQuestion();
        }, 2000);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myAnswer, partnerAnswer]);

  const createRoom = async () => {
    if (!playerName.trim()) {
      setError("Enter your name!");
      return;
    }
    setError("");
    const code = generateRoomCode();

    // Translate top-level room kind into the on-disk mode value. Classic
    // uses the user's couple/friends sub-toggle (existing behavior).
    const dbMode: string =
      roomKind === "versus" ? "versus" : roomKind === "group" ? "group" : mode;
    // Versus + group rooms get a shareable challenge_token so non-hosts
    // can join via /challenge/<token> link without typing a room code.
    const challengeToken =
      roomKind === "versus" || roomKind === "group"
        ? Math.random().toString(36).slice(2, 12)
        : null;

    const insertPayload: Record<string, unknown> = {
      room_code: code,
      player1_name: playerName.trim(),
      status: "customizing",
      heart_score: 10,
      room_tier: 1,
      mode: dbMode,
      stars: 10,
      host_user_id: authUser?.id ?? null,
    };
    if (challengeToken) insertPayload.challenge_token = challengeToken;
    // Seed the game room's avatar + theme from the user's saved
    // profile so the in-game character matches what they customized
    // in the Store. Previously these stayed at defaults and drifted.
    if (profile) {
      insertPayload.player1_gender = profile.gender;
      insertPayload.player1_hair = profile.hair;
      insertPayload.player1_shirt = profile.shirt;
      insertPayload.player1_pants = profile.pants;
      insertPayload.player1_hat = profile.hat;
      insertPayload.player1_pet = profile.pet;
      insertPayload.player1_room = profile.room_theme;
      insertPayload.player1_hidden_decor = profile.hidden_decor ?? [];
      insertPayload.player1_owned_fashion = profile.owned_fashion ?? [];
    }
    // Classic rooms skip the in-game customize screen (the Store is
    // the canonical place for fashion + theme changes). Pre-mark the
    // host ready so the existing "both ready → selecting_topics"
    // effect auto-advances as soon as the partner joins.
    if (roomKind === "classic") {
      insertPayload.player1_ready = true;
    }
    // Group mode seeds the host into group_players so the roster is
    // populated from t=0 instead of waiting for the first realtime tick.
    if (roomKind === "group") {
      insertPayload.group_players = [
        { user_id: authUser?.id ?? null, name: playerName.trim(), avatar: null },
      ];
    }

    const { data, error: err } = await supabase
      .from("game_rooms")
      .insert(insertPayload)
      .select()
      .single();

    if (err) {
      setError("Couldn't create room. Try again!");
      return;
    }

    setRoom(data);
    setRoomCode(code);
    setPlayerNumber(1);
    // Skip the dedicated "waiting" screen — drop the host straight
    // into customizing so they can pick their look while the partner
    // joins. A share-code banner appears inside customizing until
    // player 2 arrives.
    setStatus("customizing");
    saveSession(data.id, 1, code);
  };

  const joinRoom = async () => {
    if (!playerName.trim() || !roomCode.trim()) {
      setError("Enter your name and room code!");
      return;
    }
    setError("");
    const code = roomCode.trim().toUpperCase();
    const name = playerName.trim();

    // First, try to find the room
    const { data: existingRoom } = await supabase
      .from("game_rooms")
      .select("*")
      .eq("room_code", code)
      .single();

    if (!existingRoom) {
      setError("Room not found!");
      return;
    }

    // Versus rooms have 4 slots — route the joiner into the next free
    // one (slot 3 then 4) instead of the classic 2-player path. They'll
    // be able to switch slots from the customize screen.
    if (existingRoom.mode === "versus") {
      const slot3Free = !existingRoom.player3_name;
      const slot4Free = !existingRoom.player4_name;
      const claim: 3 | 4 | null = slot3Free ? 3 : slot4Free ? 4 : null;
      if (!claim) {
        setError("Both challenger slots filled. Try the challenge link to spectate.");
        return;
      }
      const updates: Record<string, unknown> = {
        [`player${claim}_name`]: name,
        [`player${claim}_id`]: authUser?.id ?? null,
      };
      const { data: updated } = await supabase
        .from("game_rooms")
        .update(updates)
        .eq("id", existingRoom.id)
        .select()
        .single();
      if (!updated) {
        setError("Couldn't claim slot. Try again.");
        return;
      }
      setRoom(updated as GameRoom);
      setPlayerNumber(claim as 1 | 2); // PlayerSlot is widened in VersusGame
      setStatus("customizing");
      saveSession(updated.id, claim as 1 | 2, code);
      return;
    }

    // Group rooms append to the roster (capped at 8).
    if (existingRoom.mode === "group") {
      const roster = (existingRoom.group_players as GameRoom["group_players"]) ?? [];
      if (roster.length >= 8) {
        setError("Group is full (8/8).");
        return;
      }
      const next = [...roster, { user_id: authUser?.id ?? null, name, avatar: null }];
      await supabase.from("game_rooms").update({ group_players: next }).eq("id", existingRoom.id);
      setRoom({ ...existingRoom, group_players: next } as GameRoom);
      setPlayerNumber(1);
      setStatus("customizing");
      saveSession(existingRoom.id, 1, code);
      return;
    }

    // If room is full, show pick-player screen to let them choose who
    // they are — unless we can identify them automatically: a signed-in
    // user rejoining a room they hosted is obviously player 1, so we
    // skip the dialog for them.
    if (existingRoom.player2_name) {
      if (authUser && existingRoom.host_user_id === authUser.id) {
        setPendingRoom(existingRoom);
        rejoinAs(1);
        return;
      }
      setPendingRoom(existingRoom);
      setStatus("pick_player");
      return;
    }

    // Seed partner's avatar from their saved profile so the in-game
    // character matches the Store. Both players are auto-marked ready
    // for classic — the "both ready → selecting_topics" effect will
    // immediately advance, skipping the old in-game customize screen.
    const joinPayload: Record<string, unknown> = {
      player2_name: name,
      status: "customizing",
      player1_ready: true,
      player2_ready: true,
      // Stash the joiner's auth id so we can look up their played
      // question/challenge history when the couple starts a game.
      joiner_user_id: authUser?.id ?? null,
    };
    if (profile) {
      joinPayload.player2_gender = profile.gender;
      joinPayload.player2_hair = profile.hair;
      joinPayload.player2_shirt = profile.shirt;
      joinPayload.player2_pants = profile.pants;
      joinPayload.player2_hat = profile.hat;
      joinPayload.player2_pet = profile.pet;
      joinPayload.player2_room = profile.room_theme;
      joinPayload.player2_hidden_decor = profile.hidden_decor ?? [];
      joinPayload.player2_owned_fashion = profile.owned_fashion ?? [];
    }
    const { data, error: err } = await supabase
      .from("game_rooms")
      .update(joinPayload)
      .eq("id", existingRoom.id)
      .is("player2_name", null)
      .select()
      .single();

    if (err) {
      setError("Room is already full!");
      return;
    }

    setRoom(data);
    setPlayerNumber(2);
    setStatus("customizing");
    saveSession(data.id, 2, code);
  };

  const rejoinAs = async (pNum: 1 | 2) => {
    const theRoom = pendingRoom;
    if (!theRoom) return;

    const code = theRoom.room_code;
    setRoom(theRoom);
    setPlayerNumber(pNum);
    setRoomCode(code);
    setPlayerName(pNum === 1 ? theRoom.player1_name : theRoom.player2_name || "");
    setSelectedTopics(theRoom.selected_topics || []);
    setPendingRoom(null);

    // Restore answer state if mid-game
    if (theRoom.status === "playing" && theRoom.questions?.length > 0) {
      const rIdx = regularIndexForSlot(theRoom.challenges, theRoom.current_question, theRoom.questions.length);
      const currentQ = rIdx >= 0 ? theRoom.questions[rIdx] : null;
      if (currentQ) {
        const { data: myAns } = await supabase
          .from("answers")
          .select("answer")
          .eq("room_id", theRoom.id)
          .eq("question_id", currentQ.id)
          .eq("player_number", pNum)
          .maybeSingle();

        const { data: partnerAns } = await supabase
          .from("answers")
          .select("answer")
          .eq("room_id", theRoom.id)
          .eq("question_id", currentQ.id)
          .eq("player_number", pNum === 1 ? 2 : 1)
          .maybeSingle();

        if (myAns) setMyAnswer(myAns.answer);
        if (partnerAns) {
          setPartnerHasPicked(true);
          setPartnerAnswer(partnerAns.answer);
        }
      }
    }

    setStatus(theRoom.status as GameStatus);
    saveSession(theRoom.id, pNum, code);
  };

  const updatePet = async (petId: string) => {
    if (!room) return;
    const field = playerNumber === 1 ? "player1_pet" : "player2_pet";
    const previousValue = (room as unknown as Record<string, unknown>)[field];
    setRoom((prev) => (prev ? { ...prev, [field]: petId } : prev));
    const { error } = await supabase.from("game_rooms").update({ [field]: petId }).eq("id", room.id);
    if (error) {
      console.error(`updatePet`, error);
      setRoom((prev) => (prev ? { ...prev, [field]: previousValue } : prev));
      setError(`Couldn't save pet: ${error.message}`);
    }
  };

  const updateRoomTheme = async (themeId: string) => {
    if (!room) return;
    const field = playerNumber === 1 ? "player1_room" : "player2_room";
    const previousValue = (room as unknown as Record<string, unknown>)[field];
    setRoom((prev) => (prev ? { ...prev, [field]: themeId } : prev));
    const { error } = await supabase.from("game_rooms").update({ [field]: themeId }).eq("id", room.id);
    if (error) {
      console.error(`updateRoomTheme`, error);
      setRoom((prev) => (prev ? { ...prev, [field]: previousValue } : prev));
      setError(`Couldn't save room: ${error.message}`);
    }
  };

  // Generic helper for the per-player customization fields. `suffix` is the
  // column name fragment after `playerN_`, e.g. "gender", "hair", "shirt".
  // Surfaces DB errors loudly so missing-column / RLS failures don't get
  // swallowed (the symptom is "my optimistic update sticks locally but the
  // partner never sees it"). Reverts the optimistic update if the write fails.
  const updateField = async (suffix: string, value: string | number) => {
    if (!room) return;
    const field = `player${playerNumber}_${suffix}`;
    const previousValue = (room as unknown as Record<string, unknown>)[field];
    setRoom((prev) => (prev ? { ...prev, [field]: value } : prev));
    const { error } = await supabase
      .from("game_rooms")
      .update({ [field]: value })
      .eq("id", room.id);
    if (error) {
      console.error(`updateField(${field})`, error);
      setRoom((prev) => (prev ? { ...prev, [field]: previousValue } : prev));
      setError(`Couldn't save ${suffix}: ${error.message}`);
    }
  };

  // Simple flag-flip. The "both ready → advance" transition is handled by a
  // dedicated useEffect below so we don't lose the advance when both players
  // click ready in the same tick (race: neither sees the other's echo yet).
  const toggleReady = async () => {
    if (!room) return;
    const field = playerNumber === 1 ? "player1_ready" : "player2_ready";
    const current = playerNumber === 1 ? room.player1_ready : room.player2_ready;
    const next = !current;
    setRoom((prev) => (prev ? { ...prev, [field]: next } : prev));
    const { error } = await supabase
      .from("game_rooms")
      .update({ [field]: next })
      .eq("id", room.id);
    if (error) {
      console.error("toggleReady", error);
      setRoom((prev) => (prev ? { ...prev, [field]: current } : prev));
      setError(`Couldn't update ready: ${error.message}`);
    }
  };

  const toggleTopic = async (topicId: string) => {
    const updated = selectedTopics.includes(topicId)
      ? selectedTopics.filter((t) => t !== topicId)
      : [...selectedTopics, topicId];
    setSelectedTopics(updated);

    // Sync to DB so the other player sees the selection
    if (room) {
      await supabase
        .from("game_rooms")
        .update({ selected_topics: updated })
        .eq("id", room.id);
    }
  };

  const startGame = async () => {
    if (selectedTopics.length === 0) {
      setError("Pick at least one topic!");
      return;
    }
    setError("");

    const playedQ = room!.played_question_ids ?? [];
    const playedC = room!.played_challenge_ids ?? [];
    // For logged-in users we additionally exclude every question either
    // player has seen in any of their previous rooms — so partners
    // never get a repeat. Per-room history still applies as a fallback
    // for guest players.
    let partnerPlayedQ: number[] = [];
    let partnerPlayedC: number[] = [];
    const r = room as GameRoom & { joiner_user_id?: string | null };
    const otherIds = [r.host_user_id, r.joiner_user_id].filter(Boolean) as string[];
    if (otherIds.length > 0) {
      const { data: profiles } = await supabase
        .from("user_profiles")
        .select("played_question_ids, played_challenge_ids")
        .in("user_id", otherIds);
      for (const p of (profiles ?? []) as { played_question_ids: number[]; played_challenge_ids: number[] }[]) {
        partnerPlayedQ = [...partnerPlayedQ, ...(p.played_question_ids ?? [])];
        partnerPlayedC = [...partnerPlayedC, ...(p.played_challenge_ids ?? [])];
      }
    }
    const allExcludeQ = Array.from(new Set([...playedQ, ...partnerPlayedQ]));
    const allExcludeC = Array.from(new Set([...playedC, ...partnerPlayedC]));
    const gameQuestions = getRandomQuestions(selectedTopics, 10, allExcludeQ);
    // 3 personal + 2 drawing challenges, filtered to the chosen topics and
    // interleaved between the regular questions.
    const gameChallenges = getRandomChallenges(
      gameQuestions.length,
      3,
      2,
      allExcludeC,
      selectedTopics,
    );

    const nextPlayedQ = Array.from(new Set([...playedQ, ...gameQuestions.map((q) => q.id)]));
    const nextPlayedC = Array.from(new Set([...playedC, ...gameChallenges.map((c) => c.id)]));

    await supabase
      .from("game_rooms")
      .update({
        selected_topics: selectedTopics,
        questions: gameQuestions,
        challenges: gameChallenges,
        status: "playing",
        current_question: 0,
        played_question_ids: nextPlayedQ,
        played_challenge_ids: nextPlayedC,
      })
      .eq("id", room!.id);

    setRoom((prev) =>
      prev
        ? {
            ...prev,
            questions: gameQuestions,
            challenges: gameChallenges,
            status: "playing",
            current_question: 0,
            selected_topics: selectedTopics,
            played_question_ids: nextPlayedQ,
            played_challenge_ids: nextPlayedC,
          }
        : prev
    );
    setStatus("playing");
  };

  const submitAnswer = async (answer: string) => {
    if (myAnswer) return;
    setMyAnswer(answer);

    const rIdx = regularIndexForSlot(room!.challenges, room!.current_question, room!.questions.length);
    if (rIdx < 0) return;
    const questionId = room!.questions[rIdx].id;

    // Check if we already answered this question (e.g. after rejoin)
    const { data: existing } = await supabase
      .from("answers")
      .select("id")
      .eq("room_id", room!.id)
      .eq("question_id", questionId)
      .eq("player_number", playerNumber)
      .maybeSingle();

    if (!existing) {
      const { error: insertErr } = await supabase.from("answers").insert({
        room_id: room!.id,
        question_id: questionId,
        player_number: playerNumber,
        answer,
      });

      if (!insertErr) {
        // Touch the room so the 3-day archive timer resets on activity.
        // Fire-and-forget — failure here is non-fatal for gameplay.
        supabase
          .from("game_rooms")
          .update({ last_active_at: new Date().toISOString() })
          .eq("id", room!.id)
          .then();
      }

      if (insertErr) {
        setMyAnswer(null);
        setError("Failed to submit answer. Try again!");
        return;
      }
    }

    // Check if partner already answered (use maybeSingle to avoid error when no rows)
    const { data } = await supabase
      .from("answers")
      .select("answer")
      .eq("room_id", room!.id)
      .eq("question_id", questionId)
      .eq("player_number", playerNumber === 1 ? 2 : 1)
      .maybeSingle();

    if (data) {
      setPartnerHasPicked(true);
      setPartnerAnswer(data.answer);
    }
  };

  // --- Challenge handlers ----------------------------------------------
  const submitChallengeAnswer = async (text: string) => {
    if (!room || !currentChallenge || myChallengeAnswer) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    setMyChallengeAnswer(trimmed);
    setChallengeDraft("");

    // Upsert-safe: check for an existing row first (rejoin scenario).
    const { data: existing } = await supabase
      .from("challenge_answers")
      .select("id")
      .eq("room_id", room.id)
      .eq("challenge_id", currentChallenge.id)
      .eq("player_number", playerNumber)
      .maybeSingle();

    if (!existing) {
      const { error: insertErr } = await supabase.from("challenge_answers").insert({
        room_id: room.id,
        challenge_id: currentChallenge.id,
        player_number: playerNumber,
        answer: trimmed,
      });
      if (insertErr) {
        console.error("submitChallengeAnswer", insertErr);
        setMyChallengeAnswer(null);
        setError("Couldn't submit challenge answer");
        return;
      }
    }

    // Pull partner's answer if they already submitted (closes the realtime
    // race when the INSERT echo is slower than the local DB read).
    const { data } = await supabase
      .from("challenge_answers")
      .select("answer, judged")
      .eq("room_id", room.id)
      .eq("challenge_id", currentChallenge.id)
      .eq("player_number", playerNumber === 1 ? 2 : 1)
      .maybeSingle();
    if (data) {
      setPartnerChallengeAnswer(data.answer);
    }

    // Also check if my own row has already been judged (e.g. after rejoin
    // into a challenge that was judged mid-session).
    const { data: mine } = await supabase
      .from("challenge_answers")
      .select("judged")
      .eq("room_id", room.id)
      .eq("challenge_id", currentChallenge.id)
      .eq("player_number", playerNumber)
      .maybeSingle();
    if (mine && mine.judged !== null) {
      setChallengeJudgment(mine.judged);
    }
  };

  const judgeChallenge = async (isCorrect: boolean) => {
    if (!room || !currentChallenge) return;
    if (!challengeTargetIsMe) return;
    if (challengeJudgment !== null) return;
    if (!myChallengeAnswer || !partnerChallengeAnswer) return;

    setChallengeJudgment(isCorrect);

    // Write the verdict onto the GUESSER's row so the guesser's client
    // receives it via its postgres_changes UPDATE listener.
    const guesserNum = playerNumber === 1 ? 2 : 1;
    const { error: judgeErr } = await supabase
      .from("challenge_answers")
      .update({ judged: isCorrect })
      .eq("room_id", room.id)
      .eq("challenge_id", currentChallenge.id)
      .eq("player_number", guesserNum);
    if (judgeErr) {
      console.error("judgeChallenge", judgeErr);
      setChallengeJudgment(null);
      setError(`Couldn't save judgment: ${judgeErr.message}`);
      return;
    }

    // Score update: +10 if correct, -5 if not. Target writes it (the same
    // "only player 1 writes score" invariant is relaxed here because only
    // the target has the authority to judge their own challenge).
    await applyScoreDelta(isCorrect ? 10 : -5, true);
    if (isCorrect) await awardStar();
    if (isCorrect) sfx.match(); else sfx.miss();
  };

  const nextQuestion = async () => {
    // Only player 1 advances the question to avoid race conditions.
    // Player 2 will receive the update via the realtime subscription.
    if (playerNumber !== 1) return;

    const nextIdx = (room?.current_question || 0) + 1;
    const regularCount = room?.questions.length || 0;
    const challengeCount = room?.challenges?.length || 0;
    const totalCount = regularCount + challengeCount;

    if (nextIdx >= totalCount) {
      await supabase
        .from("game_rooms")
        .update({ status: "finished", current_question: nextIdx })
        .eq("id", room!.id);
      setStatus("finished");
      return;
    }

    await supabase
      .from("game_rooms")
      .update({ current_question: nextIdx, status: "playing" })
      .eq("id", room!.id);

    setRoom((prev) => prev ? { ...prev, current_question: nextIdx } : prev);
    setMyAnswer(null);
    setPartnerAnswer(null);
    setPartnerHasPicked(false);
    setRoundResult(null);
    setCountdown(null);
    setMyChallengeAnswer(null);
    setPartnerChallengeAnswer(null);
    setChallengeJudgment(null);
    setChallengeDraft("");
    setStatus("playing");
  };

  const playAgain = async () => {
    // Reset game state but keep the room and players. heart_score carries
    // over from the previous game so couples start where they left off
    // instead of resetting to 50.
    if (playerNumber === 1) {
      await supabase
        .from("game_rooms")
        .update({
          status: "selecting_topics",
          current_question: 0,
          questions: [],
          challenges: [],
          selected_topics: [],
        })
        .eq("id", room!.id);
    }
    setSelectedTopics([]);
    setMyAnswer(null);
    setPartnerAnswer(null);
    setPartnerHasPicked(false);
    setRoundResult(null);
    setCountdown(null);
    setHeartAnim("");
    setMyChallengeAnswer(null);
    setPartnerChallengeAnswer(null);
    setChallengeJudgment(null);
    setChallengeDraft("");
    setStatus("selecting_topics");
  };

  // Instant rematch — same topics, new questions, straight into play.
  // Skips the topic-picker entirely so couples can keep the momentum
  // from a good round into another one.
  const rematch = async () => {
    if (playerNumber !== 1) return;
    if (!room) return;
    const prevTopics = room.selected_topics?.length ? room.selected_topics : selectedTopics;
    if (prevTopics.length === 0) {
      // Fall back to the topic picker if the previous topics are lost.
      playAgain();
      return;
    }

    const playedQ = room.played_question_ids ?? [];
    const playedC = room.played_challenge_ids ?? [];
    let partnerPlayedQ: number[] = [];
    let partnerPlayedC: number[] = [];
    const r = room as GameRoom & { joiner_user_id?: string | null };
    const otherIds = [r.host_user_id, r.joiner_user_id].filter(Boolean) as string[];
    if (otherIds.length > 0) {
      const { data: profiles } = await supabase
        .from("user_profiles")
        .select("played_question_ids, played_challenge_ids")
        .in("user_id", otherIds);
      for (const p of (profiles ?? []) as { played_question_ids: number[]; played_challenge_ids: number[] }[]) {
        partnerPlayedQ = [...partnerPlayedQ, ...(p.played_question_ids ?? [])];
        partnerPlayedC = [...partnerPlayedC, ...(p.played_challenge_ids ?? [])];
      }
    }
    const allExcludeQ = Array.from(new Set([...playedQ, ...partnerPlayedQ]));
    const allExcludeC = Array.from(new Set([...playedC, ...partnerPlayedC]));
    const gameQuestions = getRandomQuestions(prevTopics, 10, allExcludeQ);
    const gameChallenges = getRandomChallenges(gameQuestions.length, 3, 2, allExcludeC, prevTopics);
    const nextPlayedQ = Array.from(new Set([...playedQ, ...gameQuestions.map((q) => q.id)]));
    const nextPlayedC = Array.from(new Set([...playedC, ...gameChallenges.map((c) => c.id)]));

    await supabase
      .from("game_rooms")
      .update({
        selected_topics: prevTopics,
        questions: gameQuestions,
        challenges: gameChallenges,
        status: "playing",
        current_question: 0,
        played_question_ids: nextPlayedQ,
        played_challenge_ids: nextPlayedC,
      })
      .eq("id", room.id);

    setSelectedTopics(prevTopics);
    setMyAnswer(null);
    setPartnerAnswer(null);
    setPartnerHasPicked(false);
    setRoundResult(null);
    setCountdown(null);
    setHeartAnim("");
    setMyChallengeAnswer(null);
    setPartnerChallengeAnswer(null);
    setChallengeJudgment(null);
    setChallengeDraft("");
    setRoom((prev) => prev ? {
      ...prev,
      questions: gameQuestions,
      challenges: gameChallenges,
      status: "playing",
      current_question: 0,
      selected_topics: prevTopics,
      played_question_ids: nextPlayedQ,
      played_challenge_ids: nextPlayedC,
    } : prev);
    setStatus("playing");
  };

  const resetGame = () => {
    clearSession();
    setStatus("home");
    setRoom(null);
    setPlayerName("");
    setRoomCode("");
    setSelectedTopics([]);
    setMyAnswer(null);
    setPartnerAnswer(null);
    setPartnerHasPicked(false);
    setRoundResult(null);
    setCountdown(null);
    setHeartAnim("");
  };

  // (derived helpers declared earlier, near the top of the component)

  // Versus/group rooms run on a separate state machine inside their own
  // components. Hand off the entire screen as soon as the room exists
  // and we're past the lobby — classic flow ('couple'/'friends') is
  // unaffected.
  const isMultiplayerMode = room?.mode === "versus" || room?.mode === "group";
  const handedOff =
    !!room &&
    isMultiplayerMode &&
    !["home", "lobby", "joining", "creating", "pick_player"].includes(status);
  if (handedOff && room) {
    return (
      <div className="relative min-h-[100dvh] w-full flex flex-col items-center justify-start p-4 sm:p-6 pt-20 lg:pt-6 pb-10 gap-2 z-10">
        <FloatingHearts />
        <PixelClouds />

        {/* Consistent top chrome — Store + Stars on the left, room code +
            close on the right. Mirrors the classic gameplay header so the
            top of the screen looks the same across all modes. */}
        <div className="absolute top-3 left-3 z-30 flex items-center gap-1">
          <button
            onClick={() => setStoreOpen(true)}
            className="pixel-border-sm bg-white/95 rounded w-7 h-7 flex items-center justify-center text-[14px] hover:bg-pink-light/30 transition"
            title="Store"
          >
            🏪
          </button>
          <StarsPill count={room?.stars ?? 0} />
        </div>
        <div className="absolute top-3 right-3 z-30 flex items-center gap-1">
          <button
            onClick={() => navigator.clipboard?.writeText(room.room_code)}
            className="pixel-border-sm bg-white/95 rounded h-7 px-2 flex items-center text-[10px] tracking-[0.2em] font-bold hover:bg-pink-light/30"
            style={{ color: "var(--pink-dark)" }}
            title="Tap to copy room code"
          >
            {room.room_code}
          </button>
          <button
            onClick={() => {
              if (!window.confirm("Leave this room?")) return;
              clearSession();
              setRoom(null);
              setStatus(authUser ? "lobby" : "home");
            }}
            className="pixel-border-sm bg-white/95 rounded w-7 h-7 flex items-center justify-center text-[12px] hover:bg-coral/30 transition"
            title="Leave room"
          >
            ✕
          </button>
        </div>

        {room.mode === "versus" ? (
          <VersusGame
            user={authUser}
            initialRoom={room as unknown as Parameters<typeof VersusGame>[0]["initialRoom"]}
            myPlayerNumber={isSpectator ? null : ((playerNumber as 1 | 2 | 3 | 4) ?? null)}
            myName={playerName || (authUser?.email?.split("@")[0] ?? "Player")}
            onLeave={() => {
              clearSession();
              setRoom(null);
              setStatus(authUser ? "lobby" : "home");
            }}
          />
        ) : (
          <GroupGame
            user={authUser}
            initialRoom={room as unknown as Parameters<typeof GroupGame>[0]["initialRoom"]}
            myKey={authUser?.id ?? `guest:${playerName}`}
            myName={playerName || (authUser?.email?.split("@")[0] ?? "Player")}
            onLeave={() => {
              clearSession();
              setRoom(null);
              setStatus(authUser ? "lobby" : "home");
            }}
          />
        )}

        {/* Store overlay — shared with the classic flow but mounted
            here too because the multiplayer return short-circuits the
            main render. Uses the same room as the backing storage so
            star spends/furniture purchases land on the active game. */}
        {storeOpen && room && (() => {
          const isP1 = playerNumber === 1;
          return (
            <Store
              roomId={room.id}
              playerNumber={playerNumber}
              stars={room.stars ?? 0}
              onClose={() => setStoreOpen(false)}
              themeId={isP1 ? (room.player1_room || "pink_cozy") : (room.player2_room || "blue_chill")}
              petId={isP1 ? (room.player1_pet || "cat") : (room.player2_pet || "dog")}
              gender={isP1 ? ((room.player1_gender ?? "male") as "male" | "female") : ((room.player2_gender ?? "female") as "male" | "female")}
              hairIdx={isP1 ? (room.player1_hair ?? 0) : (room.player2_hair ?? 16)}
              shirtIdx={isP1 ? (room.player1_shirt ?? 1) : (room.player2_shirt ?? 5)}
              pantsIdx={isP1 ? (room.player1_pants ?? 0) : (room.player2_pants ?? 1)}
              hatIdx={isP1 ? (room.player1_hat ?? -1) : (room.player2_hat ?? -1)}
              playerName={isP1 ? room.player1_name : (room.player2_name || "")}
              heartScore={room.heart_score ?? 10}
              hiddenDecor={isP1 ? (room.player1_hidden_decor ?? []) : (room.player2_hidden_decor ?? [])}
              ownedFashion={isP1 ? (room.player1_owned_fashion ?? []) : (room.player2_owned_fashion ?? [])}
              onPatch={(patch) => setRoom((prev) => (prev ? { ...prev, ...patch } as GameRoom : prev))}
            />
          );
        })()}
      </div>
    );
  }

  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col items-center justify-start p-4 sm:p-6 lg:p-6 pt-20 sm:pt-20 lg:pt-3 pb-10 gap-2 lg:gap-3 z-10">
      <FloatingHearts />
      <PixelClouds />

      {/* Top-left cluster: Store button + Stars wallet, two separate
          elements so the wallet can animate independently when stars
          are earned or spent. */}
      {room && (roomCode || room.room_code) &&
        !["home", "creating", "joining", "waiting", "pick_player"].includes(status) && (
        <div className="absolute top-3 left-3 z-30 flex items-center gap-1">
          <button
            onClick={() => setStoreOpen(true)}
            className="pixel-border-sm bg-white/95 rounded w-7 h-7 flex items-center justify-center text-[14px] hover:bg-pink-light/30 transition"
            title="Store"
          >
            🏪
          </button>
          <StarsPill count={room?.stars ?? 0} />
          {/* Guest chip — on mobile just an icon to save space; the full
              label + sign-in only shows on md+ screens. */}
          {!authUser && !guestChipDismissed && (
            <button
              onClick={() => setAuthModalOpen(true)}
              onContextMenu={(e) => { e.preventDefault(); setGuestChipDismissed(true); }}
              className="pixel-border-sm bg-white/95 rounded h-7 flex items-center text-[10px] lg:text-[11px] gap-1 px-1.5 lg:px-2"
              title="Sign in to save your hearts, stars & room (right-click to dismiss)"
            >
              <span>👤</span>
              <span className="hidden md:inline">Guest · <u>sign in</u></span>
              <span
                onClick={(e) => { e.stopPropagation(); setGuestChipDismissed(true); }}
                className="opacity-40 hover:opacity-100 ml-0.5"
              >
                ×
              </span>
            </button>
          )}
        </div>
      )}

      {/* Room code + settings + leave cluster — sits at the very top of
          the page in document flow (absolute to the relative Game root),
          so it scrolls away as the user scrolls down and returns when
          they scroll back up. */}
      {room && (roomCode || room.room_code) && (
        <div className="absolute top-3 right-3 z-30 flex items-center gap-1">
          <button
            onClick={async () => {
              const code = roomCode || room.room_code;
              try {
                if (navigator.share) {
                  const url = `${window.location.origin}?code=${code}`;
                  await navigator.share({ title: "Join my Soulbond game", text: `Room code ${code}`, url });
                  return;
                }
              } catch {}
              try {
                await navigator.clipboard.writeText(code);
                setAchievementToast(`📋 Code "${code}" copied to clipboard!`);
                setTimeout(() => setAchievementToast(null), 2200);
              } catch {}
            }}
            className="pixel-border-sm bg-white/90 rounded h-7 px-2 flex flex-col items-center justify-center hover:bg-pink-light/30 transition leading-none"
            title="Tap to share the link"
          >
            <p className="text-[6px] lg:text-[8px] opacity-50 leading-none">ROOM</p>
            <p className="text-[9px] lg:text-[10px] font-bold tracking-[0.15em] leading-none mt-0.5" style={{ color: "var(--pink-dark)" }}>
              {roomCode || room.room_code}
            </p>
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="pixel-border-sm bg-white/90 rounded w-7 h-7 opacity-80 hover:opacity-100 transition-opacity"
            title="Settings"
          >
            <span className="flex items-center justify-center w-full h-full text-[13px] leading-none">
              ⚙
            </span>
          </button>
          <button
            onClick={() => {
              const inGame = ["playing", "revealing", "customizing", "selecting_topics"].includes(status);
              if (inGame && !window.confirm("Leave this room? Your current progress in this game will pause.")) return;
              resetGame();
            }}
            className="pixel-border-sm bg-white/90 rounded w-7 h-7 opacity-80 hover:opacity-100 hover:bg-red-50 transition-opacity"
            title="Leave room"
          >
            <span className="flex items-center justify-center w-full h-full text-[13px] leading-none">
              ✕
            </span>
          </button>
        </div>
      )}

      {achievementToast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <div className="pixel-border-sm bg-white/95 rounded px-3 py-2 text-[10px] lg:text-xs animate-[starsPop_0.55s_ease-out]">
            {achievementToast}
          </div>
        </div>
      )}

      {tierUpBanner !== null && (
        <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
          <div className="pixel-border bg-white/95 rounded-lg px-6 py-4 text-center animate-bounce">
            <p className="text-[10px] lg:text-sm tracking-[0.3em] opacity-70">TIER UP!</p>
            <p className="text-2xl lg:text-3xl font-bold mt-1" style={{ color: "var(--pink-dark)" }}>
              🎁 Tier {tierUpBanner + 1}
            </p>
            <p className="text-[9px] lg:text-xs opacity-70 mt-1">A gift has been added to your room!</p>
          </div>
        </div>
      )}

      {settingsOpen && room && (
        <SettingsMenu
          roomId={room.id}
          playerNumber={playerNumber}
          player1Name={room.player1_name}
          player2Name={room.player2_name}
          totalScore={room.total_score ?? 0}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Lobby Store — opens against the user's hidden personal_room so
          purchases + customization persist for them across game sessions. */}
      {storeOpenLobby && personalRoom && (
        <Store
          roomId={personalRoom.id}
          playerNumber={1}
          stars={personalRoom.stars ?? 0}
          onClose={() => setStoreOpenLobby(false)}
          themeId={personalRoom.player1_room || "pink_cozy"}
          petId={personalRoom.player1_pet || "cat"}
          gender={(personalRoom.player1_gender ?? "male") as "male" | "female"}
          hairIdx={personalRoom.player1_hair ?? 0}
          shirtIdx={personalRoom.player1_shirt ?? 1}
          pantsIdx={personalRoom.player1_pants ?? 0}
          hatIdx={personalRoom.player1_hat ?? -1}
          playerName={personalRoom.player1_name}
          heartScore={personalRoom.heart_score ?? 10}
          hiddenDecor={personalRoom.player1_hidden_decor ?? []}
          ownedFashion={personalRoom.player1_owned_fashion ?? []}
          onPatch={(patch) => setPersonalRoom((prev) => (prev ? { ...prev, ...patch } as GameRoom : prev))}
        />
      )}

      {storeOpen && room && (() => {
        const isP1 = playerNumber === 1;
        return (
          <Store
            roomId={room.id}
            playerNumber={playerNumber}
            stars={room.stars ?? 0}
            onClose={() => setStoreOpen(false)}
            themeId={isP1 ? (room.player1_room || "pink_cozy") : (room.player2_room || "blue_chill")}
            petId={isP1 ? (room.player1_pet || "cat") : (room.player2_pet || "dog")}
            gender={isP1 ? ((room.player1_gender ?? "male") as "male" | "female") : ((room.player2_gender ?? "female") as "male" | "female")}
            hairIdx={isP1 ? (room.player1_hair ?? 0) : (room.player2_hair ?? 16)}
            shirtIdx={isP1 ? (room.player1_shirt ?? 1) : (room.player2_shirt ?? 5)}
            pantsIdx={isP1 ? (room.player1_pants ?? 0) : (room.player2_pants ?? 1)}
            hatIdx={isP1 ? (room.player1_hat ?? -1) : (room.player2_hat ?? -1)}
            playerName={isP1 ? room.player1_name : (room.player2_name || "")}
            heartScore={room.heart_score ?? 10}
            hiddenDecor={isP1 ? (room.player1_hidden_decor ?? []) : (room.player2_hidden_decor ?? [])}
            ownedFashion={isP1 ? (room.player1_owned_fashion ?? []) : (room.player2_owned_fashion ?? [])}
            onPatch={(patch) => setRoom((prev) => (prev ? { ...prev, ...patch } as GameRoom : prev))}
          />
        );
      })()}

      {answersOpen && room && (
        <GameAnswersModal
          roomId={room.id}
          questions={room.questions ?? []}
          challenges={room.challenges ?? []}
          player1Name={room.player1_name}
          player2Name={room.player2_name}
          onClose={() => setAnswersOpen(false)}
        />
      )}

      {/* Header — only on the initial entry screens. Once the user is in a
          room the game UI takes over; hiding the title gives us vertical
          room for the "Our Love Journey" bar and the two pixel rooms. */}
      {(status === "home" || status === "creating" || status === "joining") && (
        <header className="text-center mb-3 sm:mb-4 z-10 mt-auto">
          <h1
            className="text-xl sm:text-3xl lg:text-4xl tracking-tight flex items-center justify-center gap-1 lg:gap-2"
            style={{ color: "var(--pink-dark)" }}
          >
            <img src="/pixel-heart.gif" alt="" className="w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10" />
            {" Soulbond "}
            <img src="/pixel-heart.gif" alt="" className="w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10" />
          </h1>
          <p className="text-[8px] sm:text-[10px] lg:text-sm mt-2 opacity-70">
            {t("brand.subtitle")}
          </p>
        </header>
      )}

      {/* AUTH — renders as a MODAL so players mid-game can sign in
          without losing their room / session. Opens when the user taps
          any "Sign in" affordance (lobby, guest chip, finish CTA). */}
      {authModalOpen && (
        <AuthScreen
          modal
          onClose={() => setAuthModalOpen(false)}
          onAuthed={() => {
            setAuthModalOpen(false);
            // Seamless: stay exactly where they were. If they were on
            // the home screen, route them to the lobby/onboarding as
            // normal; otherwise don't touch the status.
            if (status === "home") {
              supabase.auth.getUser().then(({ data: { user } }) => {
                const meta = user?.user_metadata as { seen_onboarding?: boolean } | undefined;
                setStatus(meta?.seen_onboarding ? "lobby" : "onboarding");
              });
            }
          }}
          onGuest={() => setAuthModalOpen(false)}
        />
      )}

      {/* ONBOARDING — first-login setup flow (name, avatar, pet, room),
          or a short "how to play" info carousel for users who've
          already set up. Route back to lobby if signed in, else home. */}
      {status === "onboarding" && (
        authUser ? (
          <OnboardingScreen
            user={authUser}
            profile={profile}
            infoOnly={
              !!(authUser.user_metadata as { seen_onboarding?: boolean } | undefined)?.seen_onboarding
            }
            onDone={(updated) => {
              if (updated) {
                setProfile(updated);
                const displayName =
                  (authUser.user_metadata as { display_name?: string } | undefined)?.display_name
                  || authUser.email?.split("@")[0]
                  || "";
                if (!playerName && displayName) setPlayerName(displayName);
              }
              setStatus("lobby");
            }}
          />
        ) : (
          // Guest viewing "how to play" from the home screen — no
          // profile to customize, so fall back to the info-only flow
          // with a stub user object.
          <OnboardingScreen
            user={{ id: "", email: "", user_metadata: {} } as unknown as User}
            profile={null}
            infoOnly
            onDone={() => setStatus("home")}
          />
        )
      )}

      {/* LOBBY — signed-in hub: past rooms + create/join. */}
      {status === "lobby" && authUser && (
        <LobbyScreen
          user={authUser}
          profile={profile}
          onOpenStore={() => setStoreOpenLobby(true)}
          playerName={playerName}
          onPlayerNameChange={setPlayerName}
          mode={mode}
          onModeChange={setMode}
          roomKind={roomKind}
          onRoomKindChange={setRoomKind}
          onCreate={createRoom}
          onJoinClick={() => { setError(""); setStatus("joining"); }}
          onRejoin={async (id, code) => {
            // Touch last_active_at on resume — counts as activity that
            // resets the 3-day archive timer. Also flips archived=false
            // so a previously archived room comes back to the active list.
            const nowIso = new Date().toISOString();
            await supabase
              .from("game_rooms")
              .update({ last_active_at: nowIso, archived: false })
              .eq("id", id);
            const { data: existing } = await supabase
              .from("game_rooms")
              .select("*")
              .eq("id", id)
              .single();
            if (!existing) return;
            setPendingRoom(existing as GameRoom);
            setRoomCode(code);
            setRoom(existing as GameRoom);
            // Lobby rooms listed here were hosted by the current user,
            // so whenever host_user_id matches they're player 1. Only
            // fall through to pick_player for ambiguous edge cases
            // (e.g. legacy rooms without host_user_id).
            const isHost = authUser && existing.host_user_id === authUser.id;
            if (isHost) {
              setPlayerNumber(1);
              setPlayerName(existing.player1_name || playerName);
              setStatus(existing.status as GameStatus);
              saveSession(existing.id, 1, code);
            } else if (existing.player2_name) {
              setStatus("pick_player");
            } else {
              setPlayerNumber(1);
              setStatus(existing.status as GameStatus);
              saveSession(existing.id, 1, code);
            }
          }}
          onLogout={async () => {
            await supabase.auth.signOut();
            setStatus("home");
          }}
          onSeeOnboarding={() => setStatus("onboarding")}
        />
      )}

      {/* HOME */}
      {status === "home" && (
        <div className="w-full max-w-sm lg:max-w-md space-y-4 z-10 mb-auto">
          {/* Pixel art couple */}
          <div className="flex justify-center mb-6"><PixelHourglass /></div>

          {/* Auth chip — signed in → shows name + logout; guest → sign
              in link. Sits above the card so it's easy to find. */}
          <div className="text-center text-[9px] lg:text-[10px]">
            {authUser ? (
              <span className="inline-flex items-center gap-2 pixel-border-sm bg-white/80 rounded px-2 py-1">
                Signed in as{" "}
                <b style={{ color: "var(--pink-dark)" }}>
                  {(authUser.user_metadata as { display_name?: string } | undefined)?.display_name
                    || authUser.email?.split("@")[0]}
                </b>
                <button
                  onClick={async () => { await supabase.auth.signOut(); }}
                  className="opacity-60 hover:opacity-100 underline"
                >
                  log out
                </button>
              </span>
            ) : (
              <div className="flex items-center justify-center gap-3">
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="pixel-border-sm bg-white/80 rounded px-3 py-1"
                >
                  {t("home.signInCta")}
                </button>
                <button
                  onClick={() => setStatus("onboarding")}
                  className="opacity-60 hover:opacity-100 underline"
                >
                  {t("home.howToPlay")}
                </button>
              </div>
            )}
          </div>

          <div className="pixel-border bg-white/90 rounded-lg p-5 lg:p-7 space-y-4">
            <input
              type="text"
              placeholder={t("home.yourName")}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              maxLength={15}
              className="w-full px-4 py-3 text-[10px] sm:text-xs lg:text-sm pixel-border-sm rounded bg-cream text-pink-dark placeholder:text-pink-dark/60 focus:outline-none focus:border-pink focus:ring-2 focus:ring-pink"
            />

            <div className="flex items-center gap-2 text-[8px] lg:text-[10px] opacity-50">
              <div className="flex-1 h-px bg-pink-dark/30" />
              <span>{t("home.orStartNew")}</span>
              <div className="flex-1 h-px bg-pink-dark/30" />
            </div>

            {/* Top-level room kind — same 3 cards as the lobby so guest
                home and signed-in lobby offer the same game modes. */}
            <div className="grid grid-cols-3 gap-1.5">
              {([
                { id: "classic", label: t("home.classic"), desc: t("home.classicDesc"), color: "bg-pink" },
                { id: "versus",  label: t("home.versus"),  desc: t("home.versusDesc"),  color: "bg-coral" },
                { id: "group",   label: t("home.group"),   desc: t("home.groupDesc"),   color: "bg-purple" },
              ] as const).map((opt) => {
                const selected = roomKind === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setRoomKind(opt.id)}
                    className={`pixel-border-sm rounded p-2 text-left transition-all ${
                      selected
                        ? `${opt.color} text-white shadow-[0_0_0_2px_var(--pink-dark)] scale-[1.02]`
                        : "bg-cream/60 hover:bg-cream"
                    }`}
                  >
                    <div className="text-[8px] lg:text-[9px] font-bold tracking-wide leading-tight">
                      {opt.label}
                    </div>
                    <div className={`text-[6px] lg:text-[7px] mt-0.5 leading-snug ${selected ? "opacity-95" : "opacity-55"}`}>
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Hint + contextual sub-panel, pulled tight to the cards
                above so the configure → create flow reads as one group. */}
            <div className="space-y-1.5 -mt-2">
              <p className="text-[8px] lg:text-[9px] opacity-50 text-center">
                {roomKind === "classic"
                  ? "↓ your relationship type?"
                  : roomKind === "versus"
                  ? "↓ who's competing?"
                  : "↓ how many friends?"}
              </p>
              <div className="pixel-border-sm bg-white rounded p-3 space-y-2">
                {roomKind === "classic" && (
                  <>
                    <p className="text-[8px] lg:text-[9px] opacity-60 tracking-wide">YOUR RELATIONSHIP</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setMode("couple")}
                        className={`pixel-border-sm rounded py-2 text-[9px] lg:text-xs tracking-wide transition-all ${
                          mode === "couple"
                            ? "bg-pink text-white shadow-[0_0_0_2px_var(--pink-dark)] scale-[1.02]"
                            : "bg-cream/60 text-pink-dark hover:bg-cream"
                        }`}
                      >
                        💕 Couple
                      </button>
                      <button
                        onClick={() => setMode("friends")}
                        className={`pixel-border-sm rounded py-2 text-[9px] lg:text-xs tracking-wide transition-all ${
                          mode === "friends"
                            ? "bg-purple text-white shadow-[0_0_0_2px_var(--pink-dark)] scale-[1.02]"
                            : "bg-cream/60 text-purple hover:bg-cream"
                        }`}
                      >
                        🤝 Friends
                      </button>
                    </div>
                  </>
                )}

                {roomKind === "versus" && (
                  <>
                    <p className="text-[8px] lg:text-[9px] opacity-60 tracking-wide">MATCH TYPE</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([
                        { id: "couple_couple",   label: "Couple vs Couple" },
                        { id: "couple_friends",  label: "Couple vs Friends" },
                        { id: "friends_friends", label: "Friends vs Friends" },
                      ] as const).map((opt) => {
                        const selected = vsMatchType === opt.id;
                        return (
                          <button
                            key={opt.id}
                            onClick={() => setVsMatchType(opt.id)}
                            className={`pixel-border-sm rounded p-1.5 text-center text-[7px] lg:text-[8px] leading-snug tracking-wide transition-all ${
                              selected
                                ? "bg-coral text-white shadow-[0_0_0_2px_var(--pink-dark)] scale-[1.02]"
                                : "bg-cream/60 hover:bg-cream"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[7px] lg:text-[8px] opacity-50 text-center">
                      invite the other couple with a share link.
                    </p>
                  </>
                )}

                {roomKind === "group" && (
                  <>
                    <p className="text-[8px] lg:text-[9px] opacity-60 tracking-wide">GROUP SIZE</p>
                    <p className="text-[7px] lg:text-[8px] opacity-60">
                      3–8 solo players. Others will join with a room code.
                    </p>
                  </>
                )}
              </div>
            </div>

            <button
              onClick={createRoom}
              className="pixel-btn w-full py-3 text-[10px] sm:text-xs lg:text-sm bg-pink text-white rounded"
            >
              {roomKind === "versus"
                ? "CREATE CHALLENGE"
                : roomKind === "group"
                ? "CREATE GROUP ROOM"
                : t("home.createRoom").toUpperCase()}
            </button>

            <div className="flex items-center gap-2 text-[8px] lg:text-[10px] opacity-50">
              <div className="flex-1 h-px bg-pink-dark/30" />
              <span>or join with a code</span>
              <div className="flex-1 h-px bg-pink-dark/30" />
            </div>
            <button
              onClick={() => { setError(""); setStatus("joining"); }}
              className="pixel-btn w-full py-3 text-[10px] sm:text-xs lg:text-sm bg-purple text-white rounded"
            >
              {t("home.joinRoom")}
            </button>
          </div>

          {error && (
            <div className="pixel-border-sm bg-coral text-white rounded px-3 py-2 text-[9px] text-center shadow-[0_0_0_2px_var(--pink-dark)]">⚠ {error}</div>
          )}
        </div>
      )}

      {/* CREATING */}
      {status === "creating" && (
        <div className="w-full max-w-sm lg:max-w-md space-y-4 z-10 mb-auto">
          <div className="pixel-border bg-white/90 rounded-lg p-5 lg:p-7 space-y-4 lg:space-y-5">
            <p className="text-[10px] lg:text-sm text-center">Enter your name to create a game room!</p>
            <input
              type="text"
              placeholder={t("home.yourName")}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              maxLength={15}
              className="w-full px-4 py-3 text-[10px] sm:text-xs lg:text-sm pixel-border-sm rounded bg-cream focus:outline-none"
            />
            <button
              onClick={createRoom}
              className="pixel-btn w-full py-3 text-[10px] sm:text-xs lg:text-sm bg-pink text-white rounded"
            >
              Create!
            </button>
            <button
              onClick={() => setStatus("home")}
              className="pixel-btn w-full py-2 text-[8px] lg:text-[10px] bg-gray-200 rounded"
            >
              Back
            </button>
          </div>
          {error && <div className="pixel-border-sm bg-coral text-white rounded px-3 py-2 text-[9px] text-center shadow-[0_0_0_2px_var(--pink-dark)]">⚠ {error}</div>}
        </div>
      )}

      {/* JOINING */}
      {status === "joining" && (
        <div className="w-full max-w-sm lg:max-w-md space-y-4 z-10 mb-auto">
          <div className="pixel-border bg-white/90 rounded-lg p-5 lg:p-7 space-y-4 lg:space-y-5">
            <p className="text-[10px] lg:text-sm text-center">Enter the room code from your partner!</p>
            <input
              type="text"
              placeholder={t("home.yourName")}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              maxLength={15}
              className="w-full px-4 py-3 text-[10px] sm:text-xs lg:text-sm pixel-border-sm rounded bg-cream focus:outline-none"
            />
            <input
              type="text"
              placeholder="Room code..."
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              maxLength={5}
              className="w-full px-4 py-3 text-[10px] sm:text-xs lg:text-sm pixel-border-sm rounded bg-cream focus:outline-none text-center tracking-[0.3em]"
            />
            <button
              onClick={joinRoom}
              className="pixel-btn w-full py-3 text-[10px] sm:text-xs lg:text-sm bg-purple text-white rounded"
            >
              Join!
            </button>
            <button
              onClick={() => setStatus("home")}
              className="pixel-btn w-full py-2 text-[8px] lg:text-[10px] bg-gray-200 rounded"
            >
              Back
            </button>
          </div>
          {error && <div className="pixel-border-sm bg-coral text-white rounded px-3 py-2 text-[9px] text-center shadow-[0_0_0_2px_var(--pink-dark)]">⚠ {error}</div>}
        </div>
      )}

      {/* PICK PLAYER (rejoin) */}
      {status === "pick_player" && pendingRoom && (
        <div className="w-full max-w-sm lg:max-w-md space-y-4 z-10 my-auto">
          <div className="pixel-border bg-white/90 rounded-lg p-5 lg:p-7 space-y-4 lg:space-y-5">
            <div className="text-center">
              <div className="text-3xl mb-2">👋</div>
              <p className="text-[10px]">Who are you?</p>
            </div>

            <button
              onClick={() => rejoinAs(1)}
              className="pixel-btn w-full py-3 text-[10px] sm:text-xs lg:text-sm bg-pink text-white rounded"
            >
              {pendingRoom.player1_name}
            </button>

            <button
              onClick={() => rejoinAs(2)}
              className="pixel-btn w-full py-3 text-[10px] sm:text-xs lg:text-sm bg-purple text-white rounded"
            >
              {pendingRoom.player2_name}
            </button>

            <button
              onClick={() => { setPendingRoom(null); setStatus("home"); }}
              className="pixel-btn w-full py-2 text-[8px] lg:text-[10px] bg-gray-200 rounded"
            >
              Back
            </button>
          </div>
        </div>
      )}

      {/* WAITING FOR PARTNER */}
      {status === "waiting" && (
        <div className="w-full max-w-sm lg:max-w-md space-y-6 z-10 text-center my-auto">
          <div className="pixel-border bg-white/90 rounded-lg p-6 lg:p-8 space-y-5 lg:space-y-6">
            <div className="text-3xl heartbeat">💌</div>
            <p className="text-[10px]">
              {(room?.mode ?? mode) === "friends"
                ? t("waiting.shareFriend")
                : t("waiting.shareCouple")}
            </p>
            <button
              onClick={async () => {
                // Just the code itself — short, easy to type into the
                // partner's Join Room field. The native share sheet still
                // includes a join URL for convenience but the clipboard
                // gets the code only.
                try {
                  if (navigator.share) {
                    const url = `${window.location.origin}?code=${roomCode}`;
                    await navigator.share({
                      title: "Join my Soulbond game",
                      text: `Join my room with code ${roomCode}`,
                      url,
                    });
                    return;
                  }
                } catch {}
                try {
                  await navigator.clipboard.writeText(roomCode);
                  setAchievementToast(`📋 Code "${roomCode}" copied to clipboard!`);
                  setTimeout(() => setAchievementToast(null), 2200);
                } catch {
                  setError("Copy failed — share the code manually.");
                  setTimeout(() => setError(""), 2500);
                }
              }}
              className="w-full pixel-border-sm bg-yellow/30 rounded py-4 px-6 text-2xl tracking-[0.4em] font-bold hover:bg-yellow/50 transition"
              style={{ color: "var(--pink-dark)" }}
              title="Tap to share / copy"
            >
              {roomCode}
            </button>
            <p className="text-[8px] opacity-60">{t("waiting.tapShare")}</p>
            <div className="flex justify-center gap-1">
              <span className="w-2 h-2 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0s" }} />
              <span className="w-2 h-2 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
              <span className="w-2 h-2 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0.4s" }} />
            </div>
          </div>
          <button onClick={resetGame} className="pixel-btn py-2 px-4 text-[8px] lg:text-[10px] bg-gray-200 rounded">
            Cancel
          </button>
        </div>
      )}

      {/* CUSTOMIZING (Scene 2) — for classic rooms the big tabbed
          picker below is retired. Fashion + theme now live exclusively
          in the Store (🏪 top-left); the game room's avatar is seeded
          from user_profiles on create/join. Render a compact waiting
          card for classic that auto-advances as soon as the partner
          joins (both are pre-marked ready). The original picker UI
          stays for any legacy rows / non-classic modes. */}
      {status === "customizing" && room && (room.mode === "couple" || room.mode === "friends" || !room.mode) && (
        <div className="w-full max-w-md mx-auto space-y-3 z-10">
          <div className="pixel-border bg-white/90 rounded-lg p-5 text-center space-y-3">
            <p className="text-[10px] lg:text-xs" style={{ color: "var(--pink-dark)" }}>
              {room.player2_name
                ? `Starting game with ${room.player2_name}…`
                : "Share your code — the game starts as soon as they join."}
            </p>
            {!room.player2_name && (
              <button
                onClick={async () => {
                  try {
                    if (navigator.share) {
                      const url = `${window.location.origin}?code=${roomCode}`;
                      await navigator.share({
                        title: "Join my Soulbond game",
                        text: `Join my room with code ${roomCode}`,
                        url,
                      });
                      return;
                    }
                  } catch {}
                  try {
                    await navigator.clipboard.writeText(roomCode);
                    setAchievementToast(`📋 Code "${roomCode}" copied to clipboard!`);
                    setTimeout(() => setAchievementToast(null), 2200);
                  } catch {}
                }}
                className="w-full pixel-border-sm bg-yellow/30 rounded py-3 px-4 text-xl tracking-[0.4em] font-bold hover:bg-yellow/50 transition"
                style={{ color: "var(--pink-dark)" }}
                title="Tap to share / copy"
              >
                {roomCode}
              </button>
            )}
            <div className="flex justify-center gap-1">
              <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0s" }} />
              <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
              <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0.4s" }} />
            </div>
            <p className="text-[8px] opacity-60">
              ✨ Fashion & theme live in the 🏪 Store — tap the top-left icon anytime.
            </p>
          </div>
        </div>
      )}

      {/* CUSTOMIZING (Scene 2) — legacy picker for non-classic modes. */}
      {status === "customizing" && room && !(room.mode === "couple" || room.mode === "friends" || !room.mode) && (() => {
        // Helpers to read each player's customization with sensible defaults
        const p1Gender = (room.player1_gender ?? "male") as "male" | "female";
        const p2Gender = (room.player2_gender ?? "female") as "male" | "female";
        const p1 = {
          gender: p1Gender,
          hair: room.player1_hair ?? 0,
          shirt: room.player1_shirt ?? 1,
          pants: room.player1_pants ?? 0,
          hat: room.player1_hat ?? HAT_NONE,
        };
        const p2 = {
          gender: p2Gender,
          hair: room.player2_hair ?? 16,
          shirt: room.player2_shirt ?? 5,
          pants: room.player2_pants ?? 1,
          hat: room.player2_hat ?? HAT_NONE,
        };
        const me = playerNumber === 1 ? p1 : p2;

        const myPetId = playerNumber === 1 ? (room.player1_pet || "cat") : (room.player2_pet || "dog");
        const myThemeId = playerNumber === 1 ? (room.player1_room || "pink_cozy") : (room.player2_room || "blue_chill");
        const meReady = playerNumber === 1 ? !!room.player1_ready : !!room.player2_ready;
        const partnerReady = playerNumber === 1 ? !!room.player2_ready : !!room.player1_ready;

        const partnerPending = !room.player2_name;

        return (
          <div className="w-full max-w-md lg:max-w-3xl space-y-3 z-10">
            <div className="text-center">
              <p className="text-[9px] lg:text-xs" style={{ color: "var(--pink-dark)" }}>
                {((room?.mode ?? mode) as string) === "friends" ? t("custom.squadUp") : t("custom.connecting")}
              </p>
              <p className="text-[7px] lg:text-[10px] opacity-60 mt-0.5">
                {t("custom.mixMatch")}
              </p>
            </div>

            {/* Share-code banner — shown only while the host is waiting
                for their partner to join. Lets the host customize
                their look instead of staring at a dead "waiting" screen. */}
            {partnerPending && (
              <div className="pixel-border bg-white/90 rounded-lg p-3 text-center space-y-2">
                <p className="text-[9px] lg:text-[10px]">
                  💌 Share your code — you can customize while you wait
                </p>
                <button
                  onClick={async () => {
                    try {
                      if (navigator.share) {
                        const url = `${window.location.origin}?code=${roomCode}`;
                        await navigator.share({
                          title: "Join my Soulbond game",
                          text: `Join my room with code ${roomCode}`,
                          url,
                        });
                        return;
                      }
                    } catch {}
                    try {
                      await navigator.clipboard.writeText(roomCode);
                      setAchievementToast(`📋 Code "${roomCode}" copied to clipboard!`);
                      setTimeout(() => setAchievementToast(null), 2200);
                    } catch {}
                  }}
                  className="w-full pixel-border-sm bg-yellow/30 rounded py-3 px-4 text-xl tracking-[0.4em] font-bold hover:bg-yellow/50 transition"
                  style={{ color: "var(--pink-dark)" }}
                  title="Tap to share / copy"
                >
                  {roomCode}
                </button>
                <div className="flex justify-center gap-1">
                  <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0s" }} />
                  <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                  <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0.4s" }} />
                </div>
              </div>
            )}

            {/* Ready button up top — the pickers below scroll a long way on
                mobile so burying the CTA at the bottom hides it. Disabled
                until the partner actually joins — otherwise Ready has no
                game to start. */}
            <button
              onClick={toggleReady}
              disabled={partnerPending}
              className={`pixel-btn w-full py-2.5 text-[9px] lg:text-xs rounded ${
                partnerPending ? "bg-gray-200 opacity-60" : meReady ? "bg-gray-300" : "bg-pink text-white"
              }`}
            >
              {partnerPending
                ? "Waiting for your partner to join..."
                : meReady
                  ? partnerReady
                    ? t("custom.starting")
                    : `${t("custom.waitingFor")} ${playerNumber === 1 ? room.player2_name : room.player1_name}...`
                  : t("custom.ready")}
            </button>

            {/* Side-by-side rooms */}
            <div className="grid grid-cols-2 gap-2 lg:gap-4">
              <div className="space-y-1">
                <PixelRoom
                  themeId={room.player1_room || "pink_cozy"}
                  petId={room.player1_pet || "cat"}
                  gender={p1.gender}
                  hairIdx={p1.hair}
                  shirtIdx={p1.shirt}
                  pantsIdx={p1.pants}
                  hatIdx={p1.hat}
                  playerName={room.player1_name}
                  isMe={playerNumber === 1}
                  heartScore={room.heart_score ?? 10}
                  hiddenDecor={room.player1_hidden_decor ?? []}
                />
                {room.player1_ready && (
                  <p className="text-[7px] lg:text-[9px] text-center text-pink font-bold">READY ♥</p>
                )}
              </div>
              <div className="space-y-1">
                <PixelRoom
                  themeId={room.player2_room || "blue_chill"}
                  petId={room.player2_pet || "dog"}
                  gender={p2.gender}
                  hairIdx={p2.hair}
                  shirtIdx={p2.shirt}
                  pantsIdx={p2.pants}
                  hatIdx={p2.hat}
                  playerName={room.player2_name || "..."}
                  isMe={playerNumber === 2}
                  heartScore={room.heart_score ?? 10}
                  hiddenDecor={room.player2_hidden_decor ?? []}
                />
                {room.player2_ready && (
                  <p className="text-[7px] lg:text-[9px] text-center text-pink font-bold">READY ♥</p>
                )}
              </div>
            </div>

            {/* My customization controls — compact tabbed panel so the
                whole outfit picker stays within a single viewport-height
                and the Ready button at the top remains reachable without
                scrolling past a long stack of pickers. */}
            <div className="pixel-border bg-white/90 rounded-lg p-3 lg:p-4 space-y-2">
              {/* Live preview */}
              <div className="flex items-center gap-3 pb-1 border-b border-pink-light/40">
                <div className="pixel-border-sm bg-cream rounded p-2">
                  <SpriteAvatar
                    gender={me.gender}
                    hairIdx={me.hair}
                    shirtIdx={me.shirt}
                    pantsIdx={me.pants}
                    hatIdx={me.hat}
                    scale={2}
                  />
                </div>
                <p className="text-[8px] lg:text-[10px] opacity-60">
                  Preview — pick a category below.
                </p>
              </div>

              {/* Category tabs */}
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-1 text-[7px] lg:text-[9px]">
                {(
                  [
                    ["body", "BODY"],
                    ["hair", "HAIR"],
                    ["shirt", "SHIRT"],
                    ["pants", "PANTS"],
                    ["hat", "HAT"],
                    ["room", "ROOM"],
                    ["pet", "PET"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setCustomizeTab(key)}
                    className={`pixel-border-sm rounded py-1.5 tracking-wide ${
                      customizeTab === key ? "bg-pink text-white" : "bg-cream"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* One picker visible at a time */}
              <div className="min-h-[68px] max-h-[30vh] overflow-y-auto pt-1">
                {customizeTab === "body" && (
                  <div className="flex gap-1">
                    {(["male", "female"] as const).map((g) => (
                      <button
                        key={g}
                        onClick={() => updateField("gender", g)}
                        disabled={meReady}
                        className={`pixel-border-sm rounded px-3 py-2 text-[9px] lg:text-[11px] flex-1 ${
                          me.gender === g ? "bg-pink text-white" : "bg-cream"
                        } ${meReady ? "opacity-50" : ""}`}
                      >
                        {g === "male" ? "Male" : "Female"}
                      </button>
                    ))}
                  </div>
                )}
                {customizeTab === "hair" && (
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: HAIR_COUNT }, (_, i) => (
                      <button
                        key={i}
                        onClick={() => updateField("hair", i)}
                        disabled={meReady}
                        className={tileBtnClass(me.hair === i, meReady)}
                        title={`Hair ${i}`}
                      >
                        <HairTile hairIdx={i} scale={2} />
                      </button>
                    ))}
                  </div>
                )}
                {customizeTab === "shirt" && (
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: SHIRT_COUNT }, (_, i) => (
                      <button
                        key={i}
                        onClick={() => updateField("shirt", i)}
                        disabled={meReady}
                        className={tileBtnClass(me.shirt === i, meReady)}
                        title={`Shirt ${i}`}
                      >
                        <ShirtTile shirtIdx={i} scale={4} />
                      </button>
                    ))}
                  </div>
                )}
                {customizeTab === "pants" && (
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: PANTS_COUNT }, (_, i) => (
                      <button
                        key={i}
                        onClick={() => updateField("pants", i)}
                        disabled={meReady}
                        className={tileBtnClass(me.pants === i, meReady)}
                        title={`Pants ${i}`}
                      >
                        <PantsTile pantsIdx={i} gender={me.gender} scale={2} />
                      </button>
                    ))}
                  </div>
                )}
                {customizeTab === "hat" && (
                  <div>
                    <p className="text-[7px] lg:text-[9px] opacity-50 mb-1">
                      Double-click a hat to remove it.
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from({ length: HAT_COUNT }, (_, i) => (
                        <button
                          key={i}
                          onClick={() => updateField("hat", i)}
                          onDoubleClick={() => updateField("hat", HAT_NONE)}
                          disabled={meReady}
                          className={tileBtnClass(me.hat === i, meReady)}
                          title={`Hat ${i} — double-click to remove`}
                        >
                          <HatTile hatIdx={i} scale={2} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {customizeTab === "room" && (
                  <div className="flex flex-wrap gap-1.5">
                    {ROOM_THEMES.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => updateRoomTheme(t.id)}
                        disabled={meReady}
                        className={`shrink-0 pixel-border-sm rounded w-14 h-14 flex flex-col items-center justify-center text-[7px] ${
                          myThemeId === t.id ? "ring-2 ring-pink-dark scale-105" : ""
                        } ${meReady ? "opacity-50" : "hover:brightness-110"}`}
                        style={{ backgroundColor: t.swatch, color: "#fff", textShadow: "1px 1px 0 rgba(0,0,0,0.5)" }}
                        title={t.name}
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                )}
                {customizeTab === "pet" && (
                  <div className="flex flex-wrap gap-1.5">
                    {PETS.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => updatePet(p.id)}
                        disabled={meReady}
                        className={tileBtnClass(myPetId === p.id, meReady)}
                        title={p.label}
                      >
                        <PetSprite petId={p.id} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* TOPIC SELECTION */}
      {status === "selecting_topics" && (
        <div className="w-full max-w-md lg:max-w-lg space-y-4 z-10">
          <div className="pixel-border bg-white/90 rounded-lg p-5">
            <div className="text-center mb-4">
              <p className="text-xs" style={{ color: "var(--pink-dark)" }}>
                {room?.player1_name} & {room?.player2_name}
              </p>
              <p className="text-[9px] mt-2 opacity-70">{t("topics.pickTopics")}</p>
              <p className="text-[7px] lg:text-[9px] mt-1 opacity-50">
                {t("topics.hint")}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:gap-4">
              {topics
                .filter((topic) => {
                  const isFriends = (room?.mode ?? "couple") === "friends";
                  // Romance + 18+ are couple-only; Friendship is
                  // friends-only. Everything else is universal.
                  if (isFriends && (topic.id === "romance" || topic.id === "adult18")) return false;
                  if (!isFriends && topic.id === "friendship") return false;
                  return true;
                })
                .map((topic) => (
                <button
                  key={topic.id}
                  onClick={() => toggleTopic(topic.id)}
                  className={`pixel-card pixel-border-sm rounded p-3 lg:p-4 text-[8px] sm:text-[9px] lg:text-xs text-center transition-colors ${
                    selectedTopics.includes(topic.id)
                      ? "bg-pink text-white"
                      : "bg-white hover:bg-pink-light/20"
                  }`}
                >
                  <div className="text-xl lg:text-2xl mb-1">
                    {topic.id === "food" && "🍕"}
                    {topic.id === "travel" && "✈️"}
                    {topic.id === "movies" && "🎬"}
                    {topic.id === "lifestyle" && "🌿"}
                    {topic.id === "romance" && "💘"}
                    {topic.id === "wouldyou" && "🤔"}
                    {topic.id === "scenarios" && "🎭"}
                    {topic.id === "dreams" && "🌙"}
                    {topic.id === "adult18" && "🔥"}
                    {topic.id === "friendship" && "🤝"}
                  </div>
                  {topic.name}
                </button>
              ))}
            </div>

            {playerNumber === 1 ? (
              <button
                onClick={startGame}
                className="pixel-btn w-full py-3 mt-4 text-[10px] sm:text-xs lg:text-sm bg-pink text-white rounded"
              >
                Start Game! ({selectedTopics.length} topics)
              </button>
            ) : (
              <p className="text-[9px] text-center opacity-60 mt-4">
                Waiting for {room?.player1_name} to start the game...
              </p>
            )}
            <button
              onClick={() => {
                if (window.confirm("Leave this room? Your topic selections will be lost.")) resetGame();
              }}
              className="pixel-btn w-full py-2 mt-2 text-[8px] lg:text-[10px] bg-gray-200 rounded"
            >
              Leave room
            </button>
          </div>
          {error && <div className="pixel-border-sm bg-coral text-white rounded px-3 py-2 text-[9px] text-center shadow-[0_0_0_2px_var(--pink-dark)]">⚠ {error}</div>}
        </div>
      )}

      {/* PLAYING */}
      {status === "playing" && (currentQuestion || currentChallenge) && room && (
        <div className="w-full max-w-sm lg:max-w-xl mx-auto space-y-2 lg:space-y-3 z-10">
          {/* Love-journey bar — same single-column layout on every screen.
              On desktop the page padding is reduced so this sits near the
              very top, at the same level as the room badge cluster. */}
          <div className="flex flex-col items-center">
            <PixelHeart percentage={room?.heart_score ?? 10} animClass={heartAnim} size="large" tier={room?.room_tier ?? 1} label={(room?.mode ?? "couple") === "friends" ? "OUR FRIENDSHIP" : "OUR LOVE JOURNEY"} />
            <span className="text-[8px] lg:text-xs opacity-60 mt-1">Q {questionNumber}/{totalQuestions}</span>
          </div>

          <div className="space-y-2 lg:space-y-3">
          {/* Two rooms side-by-side. */}
          <div className="grid grid-cols-2 gap-2 lg:gap-3 items-end max-w-xl mx-auto w-full">
            <div className="flex flex-col">
              <p className="text-[8px] lg:text-[10px] font-bold mb-1 self-start truncate max-w-full flex items-center gap-1" style={{ color: "var(--pink-dark)" }}>
                {playerNumber === 1 && <PresenceDot online={partnerOnline} />}
                <span className="truncate">{room.player1_name}</span>
              </p>
              <PixelRoom
                themeId={room.player1_room || "pink_cozy"}
                petId={room.player1_pet || "cat"}
                gender={(room.player1_gender ?? "male") as "male" | "female"}
                hairIdx={room.player1_hair ?? 0}
                shirtIdx={room.player1_shirt ?? 1}
                pantsIdx={room.player1_pants ?? 0}
                hatIdx={room.player1_hat ?? -1}
                playerName={room.player1_name}
                isMe={playerNumber === 1}
                hideNameTag
                heartScore={room.heart_score ?? 10}
                hiddenDecor={room.player1_hidden_decor ?? []}
              />
            </div>
            <div className="flex flex-col">
              <p className="text-[8px] lg:text-[10px] font-bold mb-1 self-end truncate max-w-full text-right flex items-center gap-1" style={{ color: "var(--pink-dark)" }}>
                <span className="truncate">{room.player2_name || "..."}</span>
                {playerNumber === 2 && <PresenceDot online={partnerOnline} />}
              </p>
              <PixelRoom
                themeId={room.player2_room || "blue_chill"}
                petId={room.player2_pet || "dog"}
                gender={(room.player2_gender ?? "female") as "male" | "female"}
                hairIdx={room.player2_hair ?? 16}
                shirtIdx={room.player2_shirt ?? 5}
                pantsIdx={room.player2_pants ?? 1}
                hatIdx={room.player2_hat ?? -1}
                playerName={room.player2_name || "..."}
                isMe={playerNumber === 2}
                hideNameTag
                heartScore={room.heart_score ?? 10}
                hiddenDecor={room.player2_hidden_decor ?? []}
              />
            </div>
          </div>

          <div className="space-y-2 lg:space-y-3">
          {/* Progress bar */}
          <div className="pixel-progress h-2 lg:h-3 rounded-full max-w-xl mx-auto w-full">
            <div
              className="pixel-progress-fill rounded-full"
              style={{ width: `${(questionNumber / totalQuestions) * 100}%` }}
            />
          </div>

          {/* Regular question card */}
          {!isChallenge && currentQuestion && (
            <div className="pixel-border bg-white/90 rounded-lg p-3 lg:p-6 max-w-xl mx-auto w-full">
              <p className="text-[9px] sm:text-[10px] lg:text-sm text-center leading-snug mb-3">
                {currentQuestion.question}
              </p>

              {!myAnswer && partnerHasPicked && (
                <div className="text-center mb-2 py-1.5 rounded bg-purple/10">
                  <p className="text-[7px] lg:text-[9px]" style={{ color: "var(--purple)" }}>
                    {playerNumber === 1 ? room?.player2_name : room?.player1_name} picked! Your turn!
                  </p>
                </div>
              )}

              {(() => {
                // Each player gets a deterministic but different ordering
                // of the two options per question, so partners can't just
                // copy each other's letter. Internally we still submit
                // canonical "A" / "B" (mapping back to optionA / optionB)
                // so match detection is unchanged.
                const swapOrder = (currentQuestion.id + playerNumber) % 2 === 1;
                const firstValue = swapOrder ? "B" : "A";
                const secondValue = swapOrder ? "A" : "B";
                const optA = fillOptionNames(currentQuestion.optionA, room.player1_name, room.player2_name);
                const optB = fillOptionNames(currentQuestion.optionB, room.player1_name, room.player2_name);
                const firstText = swapOrder ? optB : optA;
                const secondText = swapOrder ? optA : optB;
                return (
                  <div className="space-y-2 lg:space-y-3">
                    <button
                      onClick={() => submitAnswer(firstValue)}
                      disabled={!!myAnswer}
                      className={`pixel-btn w-full py-2 lg:py-3 px-3 lg:px-4 text-[8px] sm:text-[9px] lg:text-xs rounded text-left leading-snug ${
                        myAnswer === firstValue
                          ? "bg-pink text-white"
                          : myAnswer
                          ? "bg-gray-100 opacity-50"
                          : "bg-peach/40 hover:bg-peach/70"
                      }`}
                    >
                      A: {firstText}
                    </button>

                    <button
                      onClick={() => submitAnswer(secondValue)}
                      disabled={!!myAnswer}
                      className={`pixel-btn w-full py-2 lg:py-3 px-3 lg:px-4 text-[8px] sm:text-[9px] lg:text-xs rounded text-left leading-snug ${
                        myAnswer === secondValue
                          ? "bg-purple text-white"
                          : myAnswer
                          ? "bg-gray-100 opacity-50"
                          : "bg-baby-blue/40 hover:bg-baby-blue/70"
                      }`}
                    >
                      B: {secondText}
                    </button>
                  </div>
                );
              })()}

              {myAnswer && !partnerAnswer && (
                <div className="text-center mt-3">
                  <p className="text-[7px] lg:text-[9px] opacity-60">Waiting for your partner...</p>
                  <div className="flex justify-center gap-1 mt-1.5">
                    <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0s" }} />
                    <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                    <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0.4s" }} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Challenge card — free-text guess + judge UI */}
          {isChallenge && currentChallenge && (
            <div className="pixel-border bg-white/90 rounded-lg p-3 lg:p-6 max-w-xl mx-auto w-full">
              <p className="text-[7px] lg:text-[9px] text-center tracking-[0.2em] mb-1" style={{ color: "var(--pink-dark)" }}>
                {isDrawingChallenge ? "🎨 DRAWING CHALLENGE 🎨" : "⚡ PERSONAL CHALLENGE ⚡"}
              </p>
              {/* Role banner — immediately tells the user what they're
                  expected to do so first-timers aren't confused about
                  who draws / who guesses / who judges. */}
              <p className="text-[8px] lg:text-[10px] text-center opacity-70 mb-2">
                {isDrawingChallenge
                  ? challengeTargetIsMe
                    ? "You're the artist — draw the prompt below!"
                    : "You're the guesser — wait for the drawing, then guess."
                  : challengeTargetIsMe
                    ? "This one's about you — type the honest answer."
                    : "Guess your partner's answer — they'll judge how close you got."}
              </p>
              {/* In a drawing challenge the prompt is a secret — only the
                  artist (target) sees it; the guesser sees only the sketch. */}
              {(!isDrawingChallenge || challengeTargetIsMe) && (
                <p className="text-[9px] sm:text-[10px] lg:text-sm text-center leading-snug mb-3">
                  {isDrawingChallenge ? `Draw: ${challengePromptText}` : challengePromptText}
                </p>
              )}
              {isDrawingChallenge && !challengeTargetIsMe && (
                <p className="text-[9px] sm:text-[10px] lg:text-sm text-center leading-snug mb-3 opacity-70">
                  {currentChallenge.target === 1 ? room?.player1_name : room?.player2_name} is drawing — guess what it is!
                </p>
              )}

              {/* ================= DRAWING CHALLENGE BRANCH ================= */}
              {isDrawingChallenge && (
                <>
                  {/* A: Artist drawing / Guesser waiting */}
                  {!myChallengeAnswer && challengeTargetIsMe && (
                    <div className="space-y-2">
                      <DrawingCanvas ref={drawingCanvasRef} />
                      <div className="flex gap-2">
                        <button
                          onClick={() => drawingCanvasRef.current?.undo()}
                          className="pixel-btn flex-1 py-2 text-[10px] bg-cream rounded"
                          title="Undo last stroke"
                        >
                          ↶ Undo
                        </button>
                        <button
                          onClick={() => drawingCanvasRef.current?.clear()}
                          className="pixel-btn flex-1 py-2 text-[10px] bg-gray-200 rounded"
                          title="Clear the whole drawing"
                        >
                          Clear all
                        </button>
                        <button
                          onClick={() => {
                            const data = drawingCanvasRef.current?.toDataURL();
                            if (data && !drawingCanvasRef.current?.isEmpty()) {
                              submitChallengeAnswer(data);
                            }
                          }}
                          className="pixel-btn flex-[2] py-2 text-[10px] bg-pink text-white rounded"
                        >
                          Submit drawing
                        </button>
                      </div>
                    </div>
                  )}
                  {!myChallengeAnswer && !challengeTargetIsMe && !partnerChallengeAnswer && (
                    <div className="text-center space-y-2">
                      <p className="text-[9px] lg:text-xs opacity-70">
                        {currentChallenge.target === 1 ? room?.player1_name : room?.player2_name} is sketching...
                      </p>
                      <div className="flex justify-center gap-1">
                        <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0s" }} />
                        <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                        <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0.4s" }} />
                      </div>
                    </div>
                  )}

                  {/* B: Guesser sees drawing (artist already submitted),
                         types a guess. */}
                  {!myChallengeAnswer && !challengeTargetIsMe && partnerChallengeAnswer && (
                    <div className="space-y-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={partnerChallengeAnswer}
                        alt="Partner's drawing"
                        className="pixel-border-sm rounded bg-white w-full"
                      />
                      <input
                        type="text"
                        value={challengeDraft}
                        onChange={(e) => setChallengeDraft(e.target.value)}
                        maxLength={50}
                        placeholder="What did they draw?"
                        className="w-full px-3 py-2 text-[10px] lg:text-xs pixel-border-sm rounded bg-cream focus:outline-none"
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") submitChallengeAnswer(challengeDraft);
                        }}
                      />
                      <button
                        onClick={() => submitChallengeAnswer(challengeDraft)}
                        disabled={!challengeDraft.trim()}
                        className="pixel-btn w-full py-2 text-[10px] lg:text-xs bg-pink text-white rounded disabled:opacity-50"
                      >
                        Submit guess
                      </button>
                    </div>
                  )}

                  {/* C: Artist submitted, waiting for the guess. */}
                  {myChallengeAnswer && challengeTargetIsMe && !partnerChallengeAnswer && (
                    <div className="text-center space-y-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={myChallengeAnswer}
                        alt="Your drawing"
                        className="pixel-border-sm rounded bg-white w-full"
                      />
                      <p className="text-[9px] lg:text-xs opacity-70">Waiting for a guess...</p>
                    </div>
                  )}

                  {/* D: Both answered, artist judges the guess. */}
                  {myChallengeAnswer && partnerChallengeAnswer && challengeTargetIsMe && challengeJudgment === null && (
                    <div className="space-y-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={myChallengeAnswer} alt="Your drawing" className="pixel-border-sm rounded bg-white w-full" />
                      <div className="pixel-border-sm bg-peach/30 rounded p-2">
                        <p className="text-[7px] lg:text-[9px] opacity-60 mb-0.5">
                          {playerNumber === 1 ? room?.player2_name : room?.player1_name}&apos;s guess:
                        </p>
                        <p className="text-[10px] lg:text-sm font-bold">{partnerChallengeAnswer}</p>
                      </div>
                      <p className="text-[7px] lg:text-[9px] text-center opacity-70">
                        Prompt: <span className="font-bold">{challengePromptText}</span>
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => judgeChallenge(true)}
                          className="pixel-btn flex-1 py-2 text-[9px] lg:text-xs bg-pink text-white rounded"
                        >
                          ✓ CLOSE ENOUGH
                        </button>
                        <button
                          onClick={() => judgeChallenge(false)}
                          className="pixel-btn flex-1 py-2 text-[9px] lg:text-xs bg-purple text-white rounded"
                        >
                          ✗ NOT QUITE
                        </button>
                      </div>
                    </div>
                  )}

                  {/* E: Guess submitted, artist judging. */}
                  {myChallengeAnswer && partnerChallengeAnswer && !challengeTargetIsMe && challengeJudgment === null && (
                    <div className="text-center space-y-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={partnerChallengeAnswer} alt="Partner's drawing" className="pixel-border-sm rounded bg-white w-full" />
                      <div className="pixel-border-sm bg-peach/30 rounded p-2 text-left">
                        <p className="text-[7px] lg:text-[9px] opacity-60 mb-0.5">Your guess:</p>
                        <p className="text-[10px] lg:text-sm font-bold">{myChallengeAnswer}</p>
                      </div>
                      <p className="text-[7px] lg:text-[9px] opacity-60">
                        {currentChallenge.target === 1 ? room?.player1_name : room?.player2_name} is judging...
                      </p>
                    </div>
                  )}
                </>
              )}

              {/* ================= PERSONAL CHALLENGE BRANCH ================ */}
              {!isDrawingChallenge && (
              <>
              {/* Sub-state A: I haven't submitted yet */}
              {!myChallengeAnswer && (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={challengeDraft}
                    onChange={(e) => setChallengeDraft(e.target.value)}
                    maxLength={50}
                    placeholder={challengeTargetIsMe ? "Type your answer..." : `Guess ${currentChallenge.target === 1 ? room?.player1_name : room?.player2_name}'s answer...`}
                    className="w-full px-3 py-2 text-[10px] lg:text-xs pixel-border-sm rounded bg-cream focus:outline-none"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") submitChallengeAnswer(challengeDraft);
                    }}
                    onBlur={() => {
                      const toTop = () => {
                        window.scrollTo(0, 0);
                        document.documentElement.scrollTop = 0;
                        document.body.scrollTop = 0;
                      };
                      toTop();
                      setTimeout(toTop, 50);
                      setTimeout(toTop, 250);
                      setTimeout(toTop, 600);
                      setTimeout(toTop, 1000);
                    }}
                  />
                  <button
                    onClick={() => submitChallengeAnswer(challengeDraft)}
                    disabled={!challengeDraft.trim()}
                    className="pixel-btn w-full py-2 text-[10px] lg:text-xs bg-pink text-white rounded disabled:opacity-50"
                  >
                    Submit
                  </button>
                  {partnerChallengeAnswer && (
                    <p className="text-[7px] lg:text-[9px] text-center opacity-60">
                      {playerNumber === 1 ? room?.player2_name : room?.player1_name} has answered!
                    </p>
                  )}
                </div>
              )}

              {/* Sub-state B: I submitted, waiting for partner */}
              {myChallengeAnswer && !partnerChallengeAnswer && (
                <div className="text-center space-y-2">
                  <div className="pixel-border-sm bg-cream rounded p-2">
                    <p className="text-[7px] lg:text-[9px] opacity-60 mb-0.5">Your answer:</p>
                    <p className="text-[10px] lg:text-sm font-bold">{myChallengeAnswer}</p>
                  </div>
                  <p className="text-[7px] lg:text-[9px] opacity-60">Waiting for partner...</p>
                  <div className="flex justify-center gap-1">
                    <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0s" }} />
                    <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                    <span className="w-1.5 h-1.5 bg-pink rounded-full animate-bounce" style={{ animationDelay: "0.4s" }} />
                  </div>
                </div>
              )}

              {/* Sub-state C: both answered, I'm the target → judge */}
              {myChallengeAnswer && partnerChallengeAnswer && challengeTargetIsMe && challengeJudgment === null && (
                <div className="space-y-2">
                  <div className="pixel-border-sm bg-peach/30 rounded p-2">
                    <p className="text-[7px] lg:text-[9px] opacity-60 mb-0.5">
                      {playerNumber === 1 ? room?.player2_name : room?.player1_name}&apos;s guess:
                    </p>
                    <p className="text-[10px] lg:text-sm font-bold">{partnerChallengeAnswer}</p>
                  </div>
                  <div className="pixel-border-sm bg-baby-blue/30 rounded p-2">
                    <p className="text-[7px] lg:text-[9px] opacity-60 mb-0.5">Your answer (reference):</p>
                    <p className="text-[10px] lg:text-sm">{myChallengeAnswer}</p>
                  </div>
                  <p className="text-[7px] lg:text-[9px] text-center opacity-70 mt-1">Was their guess correct?</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => judgeChallenge(true)}
                      className="pixel-btn flex-1 py-2 text-[9px] lg:text-xs bg-pink text-white rounded"
                    >
                      ✓ CORRECT
                    </button>
                    <button
                      onClick={() => judgeChallenge(false)}
                      className="pixel-btn flex-1 py-2 text-[9px] lg:text-xs bg-purple text-white rounded"
                    >
                      ✗ NOT QUITE
                    </button>
                  </div>
                </div>
              )}

              {/* Sub-state D: both answered, I'm the guesser → waiting.
                  Show both answers so the guesser can compare while the
                  target decides on the verdict. */}
              {myChallengeAnswer && partnerChallengeAnswer && !challengeTargetIsMe && challengeJudgment === null && (
                <div className="text-center space-y-2">
                  <div className="pixel-border-sm bg-peach/30 rounded p-2 text-left">
                    <p className="text-[7px] lg:text-[9px] opacity-60 mb-0.5">Your guess:</p>
                    <p className="text-[10px] lg:text-sm font-bold">{myChallengeAnswer}</p>
                  </div>
                  <div className="pixel-border-sm bg-baby-blue/30 rounded p-2 text-left">
                    <p className="text-[7px] lg:text-[9px] opacity-60 mb-0.5">
                      {currentChallenge.target === 1 ? room?.player1_name : room?.player2_name}&apos;s answer:
                    </p>
                    <p className="text-[10px] lg:text-sm font-bold">{partnerChallengeAnswer}</p>
                  </div>
                  <p className="text-[7px] lg:text-[9px] opacity-60">
                    {currentChallenge.target === 1 ? room?.player1_name : room?.player2_name} is judging...
                  </p>
                  <div className="flex justify-center gap-1">
                    <span className="w-1.5 h-1.5 bg-purple rounded-full animate-bounce" style={{ animationDelay: "0s" }} />
                    <span className="w-1.5 h-1.5 bg-purple rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                    <span className="w-1.5 h-1.5 bg-purple rounded-full animate-bounce" style={{ animationDelay: "0.4s" }} />
                  </div>
                </div>
              )}
              </>
              )}
            </div>
          )}
          </div>
          </div>
        </div>
      )}

      {/* REVEALING */}
      {status === "revealing" && (currentQuestion || currentChallenge) && room && (
        <div className="w-full max-w-sm lg:max-w-xl mx-auto space-y-2 lg:space-y-3 z-10">
          <div className="flex flex-col items-center">
            <PixelHeart percentage={room?.heart_score ?? 10} animClass={heartAnim} size="large" tier={room?.room_tier ?? 1} label={(room?.mode ?? "couple") === "friends" ? "OUR FRIENDSHIP" : "OUR LOVE JOURNEY"} />
          </div>
          <div className="space-y-2 lg:space-y-3">
          {/* Two rooms side-by-side (with speech bubbles). */}
          <div className="grid grid-cols-2 gap-2 lg:gap-3 items-end max-w-xl mx-auto w-full">
            <div className="flex flex-col">
              <p className="text-[8px] lg:text-[10px] font-bold mb-1 self-start truncate max-w-full flex items-center gap-1" style={{ color: "var(--pink-dark)" }}>
                {playerNumber === 2 && <PresenceDot online={partnerOnline} />}
                <span className="truncate">{room.player1_name}</span>
              </p>
              <PixelRoom
                themeId={room.player1_room || "pink_cozy"}
                petId={room.player1_pet || "cat"}
                gender={(room.player1_gender ?? "male") as "male" | "female"}
                hairIdx={room.player1_hair ?? 0}
                shirtIdx={room.player1_shirt ?? 1}
                pantsIdx={room.player1_pants ?? 0}
                hatIdx={room.player1_hat ?? -1}
                playerName={room.player1_name}
                isMe={playerNumber === 1}
                speechText={matchSpeech}
                speechTone={roundResult}
                hideNameTag
                heartScore={room.heart_score ?? 10}
                hiddenDecor={room.player1_hidden_decor ?? []}
              />
            </div>
            <div className="flex flex-col">
              <p className="text-[8px] lg:text-[10px] font-bold mb-1 self-end truncate max-w-full text-right flex items-center gap-1" style={{ color: "var(--pink-dark)" }}>
                <span className="truncate">{room.player2_name || "..."}</span>
                {playerNumber === 1 && <PresenceDot online={partnerOnline} />}
              </p>
              <PixelRoom
                themeId={room.player2_room || "blue_chill"}
                petId={room.player2_pet || "dog"}
                gender={(room.player2_gender ?? "female") as "male" | "female"}
                hairIdx={room.player2_hair ?? 16}
                shirtIdx={room.player2_shirt ?? 5}
                pantsIdx={room.player2_pants ?? 1}
                hatIdx={room.player2_hat ?? -1}
                playerName={room.player2_name || "..."}
                isMe={playerNumber === 2}
                speechText={matchSpeech}
                speechTone={roundResult}
                hideNameTag
                heartScore={room.heart_score ?? 10}
                hiddenDecor={room.player2_hidden_decor ?? []}
              />
            </div>
          </div>

          <div className="pixel-border bg-white/90 rounded-lg p-3 lg:p-6 space-y-3 lg:space-y-4 reveal-anim max-w-xl mx-auto w-full">
            {/* Result banner */}
            <div className={`text-center py-2 lg:py-3 rounded ${roundResult === "match" ? "bg-pink/20" : "bg-purple/20"}`}>
              <div className="text-2xl lg:text-3xl mb-1">
                {roundResult === "match" ? "💕" : "💔"}
              </div>
              <p className="text-[10px] lg:text-xs" style={{ color: roundResult === "match" ? "var(--pink-dark)" : "var(--purple)" }}>
                {isChallenge
                  ? (roundResult === "match" ? "Correct guess!" : "Not quite!")
                  : (roundResult === "match" ? "You matched!" : "Different vibes!")}
              </p>
            </div>

            {/* Answers (regular questions) */}
            {!isChallenge && currentQuestion && (() => {
              const optA = fillOptionNames(currentQuestion.optionA, room?.player1_name ?? "", room?.player2_name ?? null);
              const optB = fillOptionNames(currentQuestion.optionB, room?.player1_name ?? "", room?.player2_name ?? null);
              return (
                <div className="space-y-2 text-[8px] lg:text-xs">
                  <p className="text-center opacity-60 text-[7px] lg:text-[9px]">{currentQuestion.question}</p>
                  <div className={`pixel-border-sm rounded p-2 lg:p-3 ${myAnswer === "A" ? "bg-peach/30" : "bg-baby-blue/30"}`}>
                    <span className="font-bold">{playerNumber === 1 ? room?.player1_name : room?.player2_name}:</span>{" "}
                    {myAnswer === "A" ? optA : optB}
                  </div>
                  <div className={`pixel-border-sm rounded p-2 lg:p-3 ${partnerAnswer === "A" ? "bg-peach/30" : "bg-baby-blue/30"}`}>
                    <span className="font-bold">{playerNumber === 1 ? room?.player2_name : room?.player1_name}:</span>{" "}
                    {partnerAnswer === "A" ? optA : optB}
                  </div>
                </div>
              );
            })()}

            {/* Challenge reveal — prompt + both free-text answers */}
            {isChallenge && currentChallenge && (
              <div className="space-y-2 text-[8px] lg:text-xs">
                <p className="text-center opacity-60 text-[7px] lg:text-[9px]">{challengePromptText}</p>
                <div className="pixel-border-sm rounded p-2 lg:p-3 bg-peach/30">
                  <p className="text-[7px] lg:text-[9px] opacity-60 mb-0.5">
                    {(currentChallenge.target === 1 ? room?.player2_name : room?.player1_name)}&apos;s guess:
                  </p>
                  <p className="font-bold">
                    {currentChallenge.target === playerNumber ? partnerChallengeAnswer : myChallengeAnswer}
                  </p>
                </div>
                <div className="pixel-border-sm rounded p-2 lg:p-3 bg-baby-blue/30">
                  <p className="text-[7px] lg:text-[9px] opacity-60 mb-0.5">
                    {(currentChallenge.target === 1 ? room?.player1_name : room?.player2_name)}&apos;s {isDrawingChallenge ? "drawing" : "answer"}:
                  </p>
                  {isDrawingChallenge ? (
                    (() => {
                      const src = currentChallenge.target === playerNumber ? myChallengeAnswer : partnerChallengeAnswer;
                      return src?.startsWith("data:image") ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt="Drawing" className="pixel-border-sm rounded bg-white max-w-full mx-auto" />
                      ) : null;
                    })()
                  ) : (
                    <p className="font-bold">
                      {currentChallenge.target === playerNumber ? myChallengeAnswer : partnerChallengeAnswer}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="text-center">
              <p className="text-[7px] lg:text-[9px] opacity-60">
                {questionNumber >= totalQuestions ? "Results" : "Next"} in...
              </p>
              {countdown !== null && (
                <p className="text-base lg:text-lg mt-0.5" style={{ color: "var(--pink-dark)" }}>
                  {countdown}
                </p>
              )}
            </div>
          </div>
          </div>

          <Confetti active={showConfetti} />
        </div>
      )}

      {/* FINISHED */}
      {status === "finished" && (
        <div className="w-full max-w-sm lg:max-w-md space-y-4 z-10 text-center my-auto">
          <Confetti active={(room?.heart_score || 0) >= 70} />

          <div className="pixel-border bg-white/90 rounded-lg p-6 lg:p-8 space-y-5 lg:space-y-6">
            <PixelHeart percentage={room?.heart_score || 0} animClass="heartbeat" tier={room?.room_tier ?? 1} size="large" label={(room?.mode ?? "couple") === "friends" ? "OUR FRIENDSHIP" : "OUR LOVE JOURNEY"} />

            <div className="space-y-2">
              <p className="text-xs" style={{ color: "var(--pink-dark)" }}>
                {room?.player1_name} & {room?.player2_name}
              </p>
              {(() => {
                const hs = room?.heart_score || 0;
                const friends = (room?.mode ?? "couple") === "friends";
                let msg = "";
                if (hs >= 80) msg = friends ? "Best-friend energy! You two are in full sync." : "Soulmates! You two are perfectly in sync!";
                else if (hs >= 60) msg = friends ? "Solid friendship — you know each other well!" : "Great connection! You know each other well!";
                else if (hs >= 40) msg = friends ? "Not bad — keep hanging out to level this up!" : "Good start! Keep learning about each other!";
                else msg = friends ? "Plot twist duo! Time for more hangouts." : "Opposites attract! Time for more date nights!";
                return <p className="text-[10px]">{msg}</p>;
              })()}
              {(room?.total_score ?? 0) > 0 && (
                <p className="text-[9px] opacity-70">
                  Room total: {room?.total_score} hearts across all games
                </p>
              )}
            </div>

            {room && (
              <TreasureRoom
                roomId={room.id}
                playerNumber={playerNumber}
                awardOnMount={(room.heart_score || 0) >= 70}
                tier={room.room_tier ?? 1}
              />
            )}

            {/* Guest-to-signup nudge on the results screen — peak
                engagement moment, so we pitch saving the game here. */}
            {!authUser && (
              <div className="pixel-border-sm bg-pink-light/40 rounded p-3 space-y-2 text-left">
                <p className="text-[10px] font-bold" style={{ color: "var(--pink-dark)" }}>
                  {t("finish.saveTitle")}
                </p>
                <p className="text-[8px] lg:text-[9px] opacity-75 leading-relaxed">
                  {t("finish.saveBody")}
                </p>
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="pixel-btn w-full py-2 text-[9px] lg:text-[10px] bg-pink text-white rounded"
                >
                  {t("finish.createFree")}
                </button>
              </div>
            )}

            <button
              onClick={() => setAnswersOpen(true)}
              className="pixel-btn w-full py-2 text-[10px] bg-purple text-white rounded"
            >
              {t("finish.seeAnswers")}
            </button>
            {room && (
              <ShareResultCard
                mode="classic"
                player1={room.player1_name}
                player2={room.player2_name ?? "?"}
                matches={Math.min(10, Math.round((room.heart_score ?? 0) / 10))}
                total={10}
              />
            )}
            {/* Instant rematch — same topics, new questions. Only the
                host can trigger it; P2 follows via realtime. */}
            {playerNumber === 1 && (room?.selected_topics?.length ?? 0) > 0 && (
              <button
                onClick={rematch}
                className="pixel-btn w-full py-3 text-[10px] bg-pink text-white rounded"
              >
                🔁 Rematch (same topics)
              </button>
            )}
            <button
              onClick={playAgain}
              className="pixel-btn w-full py-2 text-[10px] bg-cream rounded"
            >
              {t("finish.playAgain")}
            </button>
            <button
              onClick={resetGame}
              className="pixel-btn w-full py-2 text-[8px] lg:text-[10px] bg-gray-200 rounded"
            >
              Leave Room
            </button>
          </div>
        </div>
      )}

      {/* Footer credit moved to the root layout so it appears on every
          screen (multiplayer, profile pages, etc.) instead of only the
          classic Game.tsx render path. */}
    </div>
  );
}
