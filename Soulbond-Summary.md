# 💕 Soulbond
*How well do you know each other? — In-depth project summary*

Soulbond is a pixel-art web game for couples and friends. It started as a two-player A/B quiz and has grown into a **three-mode multiplayer party game** — Classic (2 players, couple or friends), **Vs Mode** (couple vs couple, 4 players + spectators), and **Friend Group** (3–8 solo players, "who would..." voting). Signed-in users layer on persistent rooms, a stars economy, a pixel bedroom they decorate, a friends list with gifting, and a public couple profile page.

---

## 1. Game Concept

The core mechanic across all modes is the same: players answer prompts, answers reveal simultaneously, matches score points. The three modes differ in *who's playing, what counts as a match, and how winning feels*:

| Mode | Players | Question shape | Scoring |
|---|---|---|---|
| **Classic** `couple` / `friends` | 2 | A/B + personal + drawing | Shared heart bar, +1⭐ per match |
| **Vs Mode** `versus` | 4 (2 couples) + up to 10 spectators | A/B | Couple A vs Couple B points per round. Rounds 3 & 6 are **2× POINTS** |
| **Friend Group** `group` | 3–8 solo | Free-text ("who would...") | Vote-attribution: points to whoever's answer is guessed by the most people |

### Mode rules inside Classic
- **Couple** unlocks Romance + 18+ topics
- **Friends** hides them, surfaces the Friendship topic pool

---

## 2. Core Loops

### Classic (2-player) `SIMPLIFIED`
1. **Create / join** — 5-char code, share via native share sheet or `?code=` link.
2. **Avatar is pre-seeded** `NEW` — the game room's `player1_*` / `player2_*` columns are seeded from each user's `user_profiles` on create / join. No more mid-flow customize step.
3. **Waiting card** — host sees a compact "share your code" card while waiting. Both players are pre-marked ready; the moment partner 2 joins, the room auto-advances.
4. **Pick topics** — both vote; intersection is used.
5. **Play** — 8 regular questions interleaved with 3 personal + 2 drawing challenges.
6. **Reveal** — 2s auto-advance, match/miss sfx, partner speech bubble.
7. **Finish** — tier roll-up, perfect rounds drop treasures, **Rematch** button re-runs with the same topics.
8. **Rewards** — ⭐ stars accrue to the user wallet; spend in the Store.

> The old in-game tabbed customize screen (body/hair/shirt/pants/hat/pet/theme) is retired for classic. Fashion + theme are now exclusively in the **🏪 Store** (accessible any time via the top-left icon during play).

### Vs Mode `NEW`
1. **Create challenge** — generates a `challenge_token`. Share the URL with the other couple.
2. **Lobby fills** — player 2 (couple A) joins by room code; players 3 + 4 (couple B) paste the challenge URL. Slot picker + mutual-confirm swap between occupied slots.
3. **Ready up** — all 4 players tap ready. Host picks topics.
4. **3-2-1 countdown** — synchronized across all 4 clients. Any client can drive the `status=playing` advance (guarded idempotent by `.eq("status", "countdown")`) so a backgrounded host tab doesn't stall everyone.
5. **8 A/B rounds** — each couple answers privately. Live `⏱ Ns` timer on the question card (pulses coral under 5s). Side-by-side reveal. Round winner = whichever couple had more in-couple matches. **Rounds 3 and 6 score 2× points** (strategic twist classic doesn't have). 30s auto-submit timeout keeps slow players from stalling the match.
6. **Podium** — couple avatars, final score, **round-by-round ribbon** (8-cell grid tinted by winner with 2× badges on those specific rounds). Match-result sfx (match / miss per your couple's outcome) during rounds + fanfare on the podium. Rematch + "Challenge a new couple" buttons.
7. **Rewards** — versus W/L counter on `user_profiles`. Match logged to `game_history` with `final_score = coupleA − coupleB`.

### Friend Group `NEW`
1. **Host creates room** — sets group size (3–8). Share room code.
2. **Players join** — each by code; roster shown as a 4×2 avatar grid. Slot positions are cosmetic (swap with any other player, reorders the array).
3. **Host starts** — game begins once ≥3 players are in.
4. **Per question, 3 phases with timers:**
   - **Answering (30s)** — everyone types a free-text answer. `⏱ Ns` timer header.
   - **Voting (20s)** — answers are anonymized + shuffled, each player guesses who wrote each.
   - **Reveal** — attribution shown; points go to authors whose answers the most voters identified correctly. **Consensus banner** fires if everyone typed the same answer ("🎯 Unanimous — everyone picked Alice!"); "Most of the group picked X" fallback for majority picks.
5. **Timer expiry** forces host-side auto-advance on partial data. No one slow player can stall.
6. **Finish** — podium with ranked player list, **Play again** (host-only), logged to `game_history`.

### Spectator mode (Vs only) `NEW`
- Signed-in users can open a full challenge URL on a room with both couple-B slots filled → they land as a spectator.
- Capped at 10 spectators per room (enforced on the `spectators` table).
- Read-only view: reveals visible, answers hidden during the answering phase.
- Ephemeral **reaction bar** (heart / laugh / shocked / fire) broadcast over Supabase realtime — floats up, fades, no DB writes.

---

## 3. Progression Systems

### Hearts & Tiers (classic)
Love Journey bar is 0–100 per tier. At 100 the bar tier-ups (1→2→3…). Display is cumulative: `points = (tier−1) × 1000 + (score/100) × 1000` so it never resets visually.

### Stars Economy + Unified Sync `UPDATED`
Each classic match yields +1 ⭐. Stars live on `user_profiles.stars`.

**Three-way mirror** keeps wallet + fashion + theme consistent across surfaces:
- `personalRoom → user_profiles` — Store writes to the hidden personal `game_rooms` row; a `useEffect` propagates avatar + hidden_decor + owned_fashion back to `user_profiles`.
- `active room → user_profiles` — when the user opens the 🏪 during a classic game, changes to `player{N}_*` on that game's row also sync to `user_profiles` (no more "spent stars in-game, wallet reset next login").
- `onboarding → personalRoom` — `finishSetup` updates both `user_profiles` and the user's personal `game_rooms` row, so the first time they open the Store they see what they just picked.
- `user_profiles → new games` — `createRoom` / `joinRoom` seed `player{N}_*` columns from the user's profile so the in-game character matches the Store from turn 1.

### Versus W/L `NEW`
Finished versus matches bump `versus_wins` or `versus_losses` on each player's `user_profiles`. Ties don't move the record.

### Room archiving `NEW`
`last_active_at` timestamp on every room. Rooms ≥3 days idle auto-archive on lobby mount (lazy — no cron). Waiting rooms that expire before a partner joined trigger a one-time "room expired" toast. Versus + group rooms archive immediately on finish since they have no return-to-play surface. Archived rooms live in the `View all → 📦 Archived` modal section with an **Unarchive** button that restores them.

### Treasures & Gifts
Classic perfect rounds drop tier-themed furniture into inventory. Friend gifts transfer an item from sender's inventory to recipient's, dropping a celebration treasure in their personal room.

### Social Layer
- **Friend codes** — 6-char handle per user, e.g. `A7997S`.
- **Friend requests** — add by code, accept/decline inbox.
- **Visit room** — read-only render of a friend's personal room (theme, avatar, placed furniture).
- **Inventory gifting** — pick a furniture item from your inventory; it moves to theirs + thank-you speech bubble.
- **Messages inbox** `RENAMED from Gifts` — popover listing unseen friend gifts with 💬 icon.
- **Friends modal** `NEW` — 👥 Friends chip in the lobby top strip opens the full FriendsPanel in a modal (the old always-visible bottom-of-lobby panel was removed).

### Couple profile page `NEW`
Route: `/profile/[coupleId]`. `coupleId` = canonical `friendships.pair_key`. Gates on the friendship being accepted. Shows:
- Both avatars side by side, heart tier, versus W/L.
- Preview of the couple's decorated room (furniture overlaid).
- **Challenge Us** button — mints a fresh versus room + challenge token, pops native share sheet (clipboard fallback).

---

## 4. Content Library

| Type | Count | Notes |
|---|---|---|
| Classic questions | 900+ | 10 topics: food, travel, movies, lifestyle, romance, wouldyou, scenarios, dreams, adult18, friendship |
| **Group questions** `NEW` | 30 | Dedicated "who in this group would..." pool in `src/lib/groupQuestions.ts` |
| Personal challenges | ~70 | Free-text prompts targeted at one player (classic only) |
| Drawing challenges | ~30 | Rendered on HTML canvas (classic only) |
| Furniture catalog | 50+ | Giftable friend→friend |
| Fashion combos | ~200 | Hair × shirt × pants × hat matrix |
| Thank-you messages | 10 | Random pop on friend avatar after a gift |
| Spectator reactions | 4 | ❤️ 😂 😱 🔥, broadcast over realtime |

---

## 5. Architecture

### Stack
- **Frontend** — Next.js 16 App Router, React 19, TypeScript strict, Tailwind v4, Press Start 2P pixel font.
- **Backend** — Supabase: Postgres + Auth (email/pw + Google OAuth) + Realtime (`postgres_changes` for state, `broadcast` for reactions).
- **Audio** — Web Audio API synthesized SFX (no asset files).
- **Hosting** — Netlify (`soulbond.netlify.app`).

### File layout
- `src/app/`
  - `layout.tsx` — root + global "Made with love by Jack Hoang ♥" footer pinned on every route.
  - `page.tsx` — renders `<Game />`.
  - `profile/[coupleId]/page.tsx` `NEW` — public couple profile route.
- `src/components/`
  - `Game.tsx` — orchestrator, state machine, classic gameplay (~3200 LOC).
  - `VersusGame.tsx` `NEW` — full 4-player versus flow + spectator routing.
  - `GroupGame.tsx` `NEW` — 3–8 player group flow with per-phase timers.
  - `SpectatorView.tsx` `NEW` — read-only spectator UI.
  - `ReactionBar.tsx` `NEW` — broadcast reactions.
  - `LobbyScreen.tsx` — signed-in lobby with the segmented mode card + contextual sub-panel.
  - `OnboardingScreen.tsx` `EXPANDED` — 6-step first-sign-in walkthrough.
  - `PixelRoom.tsx`, `Store.tsx`, `FriendsPanel.tsx`, `GiftsInbox.tsx`, `VisitRoomModal.tsx`.
- `src/lib/` — questions, group questions, challenges, sfx, i18n, supabase client.
- `supabase/migrations/` — 33 SQL migrations (latest: `20260417020000_drop_profile_public.sql`).

### State machine (`Game.status`)
`onboarding → home → lobby → creating | joining → customizing (waiting card for classic) → selecting_topics → playing ⇄ revealing → finished`. Plus: `pick_player` (ambiguous rejoin) and `countdown` (versus synchronized countdown). When `room.mode === "versus" | "group"`, Game.tsx hands off rendering to VersusGame / GroupGame — classic render paths are untouched.

### Data model (additions since last summary)
| Table / column | Purpose |
|---|---|
| `game_rooms.mode` | `'couple' \| 'friends' \| 'versus' \| 'group'` |
| `game_rooms.player3_*`, `player4_*` | 4-player slots (id, name, avatar, ready) |
| `game_rooms.challenge_token` | Shareable 10-char versus/group invite handle |
| `game_rooms.versus_score` | `{ coupleA, coupleB }` per-round cumulative |
| `game_rooms.versus_rounds` | Jsonb log: `[{ questionIndex, winner, matchesA, matchesB }]` |
| `game_rooms.group_players` | Jsonb roster of solo players |
| `game_rooms.group_round_state` | Jsonb: answers / votes / scores / slotOrder per question |
| `game_rooms.round_phase` | `'answering' \| 'voting' \| 'reveal'` |
| `game_rooms.round_started_at` | Deadline anchor for sync + timeouts |
| `game_rooms.pending_swap` | `{ from, to, by }` mutual-confirm slot swap |
| `game_rooms.last_active_at`, `archived` | Archive state (3-day lazy sweep) |
| `user_profiles.versus_wins`, `versus_losses` | Cumulative versus record |
| `spectators` table | `room_id`, `user_id`, `joined_at` — capped at 10 per room |

---

## 6. Key UX Flows

### First-sign-in onboarding `EXPANDED`
6-step walkthrough (up from 4): welcome → name → gender → hair → **shirt** → **pants** → done. Live `<SpriteAvatar>` preview above each step so the outfit assembles as you pick. Starter fashion pool only (shirts 0–2, pants 0–1) — the copy at each step reads "More styles unlock in the 🏪 Store". **Skip button removed** — new users see the full flow end-to-end; Back appears from step 2 onward.

`finishSetup` writes to **both** `user_profiles` and the user's personal `game_rooms` row, so the Store and the in-game avatar both reflect the picks immediately.

### Lobby (signed-in) `REVAMPED`
- **Top strip** — "Hi, name" + **👥 Friends** chip (opens FriendsPanel in a modal) + how to play + log out.
- **Left column** — YOUR ROOM card: theme, avatar, pet, **placed furniture** overlaid (matches the Store's My Room tab). Stretches to fill the column height; PixelRoom scales to full width.
- **Right column**
  - **YOUR ROOMS** panel — 2 most recent active rooms (sorted by `last_active_at`), each a card with pink accent + status badge (waiting / in progress / finished) + "▶ resume" + delete. "expires soon" pill for rooms 2–3 days idle. Pulsing dot on the most-recent active room. **View all →** modal paginates 10/page with a collapsible 📦 Archived section (Unarchive button per row).
  - **Create/Join card** — three segmented mode cards (Classic / Vs Mode / Friend Group), hint line, **contextual sub-panel**:
    - Classic → "YOUR RELATIONSHIP" (Couple / Friends with active-state elevation)
    - Vs Mode → "MATCH TYPE" (3 horizontal tiles)
    - Friend Group → "GROUP SIZE" stepper (3–8, default 3) + avatar dots
  - Dynamic CREATE button (`CREATE ROOM` / `CREATE CHALLENGE` / `CREATE GROUP ROOM`), then an inline JOIN ROOM below.

### Classic customize card `SIMPLIFIED`
Previously a 280-line tabbed body/hair/shirt/pants/hat/pet/theme picker with a ready button. Now a compact waiting card:
- Shows the share code + dots animation while partner 2 joins.
- "✨ Fashion & theme live in the 🏪 Store — tap the top-left icon anytime."
- Both players are pre-marked ready on create/join, so the moment partner 2 arrives the room auto-advances to topic select.
- Legacy rooms (created before this change) are rescued by a host-only effect that auto-flips both ready flags when both names are present.

### Versus customize + play
- 2×2 slot grid. Each slot shows the player's saved avatar (loaded from `user_profiles`), couple label, ready status.
- Tap an empty slot → instant move. Tap another occupied slot → request swap; target sees accept/decline banner.
- Big tap-to-copy **ROOM CODE** + full **challenge link** share row.
- Once all 4 ready → 3-2-1 countdown (any client can drive the `status=playing` transition once it hits 0).
- Play: `⏱ Ns` live timer on the question card (pulses coral under 5s). `2× POINTS` badge on double-points rounds. Reveal: side-by-side answers, round-winner banner, confetti on decided rounds.
- Match-life sfx (`match()` / `miss()` based on your couple's outcome), fanfare on podium.

### Group lobby + play
- 4×2 roster grid with avatars and swap-to-reorder.
- Per-phase timer chip (30s answer / 20s vote), coral pulse under 5s.
- Voting is a ranked list of anonymized answers; vote by picking who you think wrote each.
- Reveal attributes all answers + shows cumulative scores + consensus/popular-pick highlight.

### Challenge link (`?challenge=<token>`)
Routes automatically:
- Versus room with an open couple-B slot → auto-claim slot 3 or 4.
- Versus room with both slots filled → register as spectator (cap 10; signed-in only).
- Group room with room → append to roster (cap 8).

### Realtime sync
Each multiplayer room subscribes to a Supabase channel. Versus/group use `postgres_changes` for state + `answers` rows; reactions use `broadcast` (ephemeral). Merge is partial — incoming payloads patch the local state object. Idempotent transitions (`.eq("status", ...)`) prevent races when multiple clients try to advance at once.

### Friend visit + gift + invite
Unchanged from the previous summary — visit modal, inventory gifting, 🎮 invite-to-game, thank-you bubble, friend_gifts inbox (now labeled "Messages" in UI).

### No-repeat questions
At game start, union of both players' `user_profiles.played_question_ids` feeds into `getRandomQuestions()`. Post-game, newly played IDs merge back. Same logic powers Rematch. Group mode uses its own `groupQuestions` pool with independent exclusion.

---

## 7. Internationalization
Hand-rolled dict (en + vi) in `src/lib/i18n.ts`. Every UI string keyed, including the new mode labels + contextual sub-panel headers. Questions remain English. Locale in localStorage; `useLocale()` hook re-renders via listener pattern.

---

## 8. Design Language
- 4px solid `#4a3548` pixel borders + 4px drop shadows (`.pixel-border`, `.pixel-btn`).
- Palette: pink / pink-dark / cream / lavender / coral / yellow — CSS variables.
- SVG sprites, `image-rendering: pixelated`, `shapeRendering="crispEdges"`.
- Selected-state UI: 2px outer ring (`shadow-[0_0_0_2px_var(--pink-dark)]`) + `scale-[1.02]` on mode cards, match-type tiles, and relationship sub-toggle for clear affordance.
- Mobile-first; desktop 2-col grid with the YOUR ROOM card stretching to match the right column's height.

---

## 9. What Makes It Different

- **Three distinct gameplay shapes** — A/B couple quiz, head-to-head couple-vs-couple with strategic 2× rounds, and a party-game "who would..." voting loop. One game, three nights out.
- **Persistence as reward** — room, pet, stars, outfits, friendships, gifts, versus W/L all survive across games.
- **One source of truth for customization** — `user_profiles` is authoritative; Store / onboarding / in-game flows all sync to it via bidirectional mirrors.
- **Zero-friction guests** — no account required to play; signup is a finish-screen nudge.
- **Three answer modalities in classic** — A/B, free-text personal, drawing challenges.
- **Spectator layer** — versus matches aren't siloed to 4 people; friends can watch and react live.
- **Room archiving without deletion** — 3-day idle flips a flag, not a row; full unarchive restore.

---

## 10. Recent Flow Improvements

1. `NEW` **Vs Mode** — full 4-player couple-vs-couple flow with synchronized countdown, 2× points rounds, round-by-round podium ribbon, rematch, W/L tracking, history logging.
2. `NEW` **Friend Group mode** — 3–8 solo players, voting-based "who would..." scoring, per-phase timers, consensus highlights, play-again.
3. `NEW` **Spectator mode** — up to 10 viewers per versus room, ephemeral broadcast reactions.
4. `NEW` **Room archiving** — 3-day inactivity sweep with expires-soon pill, "room expired" toast, View all → Archived modal, unarchive flow.
5. `NEW` **Couple profile page** — `/profile/[coupleId]` with avatars, room preview, Challenge Us button.
6. `REVAMPED` **Lobby create flow** — segmented Classic / Vs Mode / Friend Group cards, contextual sub-panel, dynamic CREATE button label, inline Join below.
7. `REVAMPED` **YOUR ROOMS** — 2 most recent by `last_active_at`, status badges, pulsing active dot, paginated view-all modal.
8. `REVAMPED` **Friends access** — 👥 chip in the top strip opens FriendsPanel in a modal; removed the always-on bottom-of-lobby row.
9. `NEW` **Slot picker + swap** — versus players can freely move to empty slots; occupied-slot clicks open a mutual-confirm swap.
10. `NEW` **Lobby room preview** — scales to column width, overlays placed furniture so it matches the Store's My Room tab.
11. `NEW` **Store themes tab** — preview now renders placed furniture too.
12. `NEW` **Click-away to deselect furniture** — action toolbar closes on outside-click.
13. `RENAMED` **Messages** (was "Gifts") — friends panel pill relabeled with 💬 icon.
14. `SIMPLIFIED` **Classic in-game customize retired** `NEW` — tabbed body/hair/shirt/pants/hat/pet/theme picker removed; fashion + theme live exclusively in the Store. Replaced by a compact waiting card during room join. Both players auto-marked ready so the room auto-advances the moment partner joins.
15. `EXPANDED` **Onboarding to 6 steps** `NEW` — added shirt + pants pickers; removed Skip button; live avatar preview assembles as the user walks through.
16. `NEW` **Unified customization sync** — three mirror effects keep `user_profiles` ↔ personal room ↔ active classic room consistent. Stars spent in-game now persist; Store picks propagate back to the lobby avatar; onboarding writes to both tables so the Store opens with the user's actual look.
17. `NEW` **Versus double-points rounds** — rounds 3 + 6 score 2× points; `2× POINTS` pulse badge in the header during those rounds.
18. `NEW` **Versus podium round ribbon** — 8-cell recap grid tinted by round winner with `2` badges on double-points cells.
19. `NEW` **Versus + group SFX** — `match()` / `miss()` / `tierUp()` wired into reveals + podiums.
20. `NEW` **Versus + group game_history parity** — finished matches log with couple-vs-couple labels or "X + N friends" so past rooms surface them alongside classic.
21. `NEW` **Group per-phase timer + consensus banner** — 30s answer / 20s vote with auto-advance on timeout. "🎯 Unanimous — everyone picked Alice!" when answers converge.
22. `NEW` **Versus live answer timer** — `⏱ Ns` chip on the question card, pulses coral under 5s, plus the auto-submit countdown now shows live seconds instead of a hardcoded `30s`.

---

## 11. Roadmap Hooks

### High impact
- **Versus team identity** — team name per couple + color accent carrying through the match UI.
- **Share-result card** — PNG export at the versus podium to drive growth.
- **Disconnect/AFK handling** — kick flow + auto-submit fallback so one dropped player can't brick a match.

### Medium impact
- Versus ready-up timeout (60s after slot 4 fills).
- Group MVP / "Most guessable" / "Hardest read" secondary awards.
- Classic finished screen cross-promotes new modes.
- Live Matches list in the lobby for spectator discovery.

### Nice to have
- Versus drawing-challenge 2× 2 gallery fork.
- Group typing indicator ("Jack is typing…").
- Mobile haptics.
- Keyboard navigation pass on segmented UI.
- Refresh `infoOnly` onboarding slides to mention versus / group / spectators.

### Still deferred
- Tournament bracket (originally spec'd, dropped until user base warrants it).
- Full chat on visit.
- Additional languages.

---

*Soulbond — Made with love by Jack Hoang · soulbond.netlify.app*
