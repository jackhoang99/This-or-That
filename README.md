# Soulbond

A pixel-art game for two that asks one thing: how well do you know each other?

Two players join the same room from their own screens, dress up their characters, pick topics and play 15 rounds in real time. Matching answers fill a shared heart bar and earn stars to spend on furniture and outfits.

![Soulbond home screen](docs/screenshots/home.jpg)

## How a game works

One player creates a room and shares its five-character code. Both choose a look, a room colour and a pet, then mark themselves ready.

![Two players customising their characters side by side](docs/screenshots/dress-up.jpg)

### Couple or Friends

The mode decides which topics appear. Couple includes Romance and 18+ Spicy. Friends leaves those out and adds Friendship.

| Couple | Friends |
|---|---|
| ![Topic picker in Couple mode](docs/screenshots/topics-couple.jpg) | ![Topic picker in Friends mode](docs/screenshots/topics-friends.jpg) |

## The three kinds of round

Each game mixes 10 questions with 5 surprise challenges: 3 personal and 2 drawing.

### Questions

Both players secretly pick A or B. The options appear in a different order on each screen, so calling out a letter won't help.

| Pick an answer | See if you matched |
|---|---|
| ![A question with two options](docs/screenshots/question.jpg) | ![Both players picked the same answer](docs/screenshots/match.jpg) |

### Drawing challenges

One player gets a secret prompt and sketches it. The other sees only the drawing and has to guess.

![Drawing a picnic with ants](docs/screenshots/drawing.jpg)

| The partner guesses | The artist judges |
|---|---|
| ![Guessing what the drawing shows](docs/screenshots/guessing.jpg) | ![The artist decides whether the guess is close enough](docs/screenshots/judging.jpg) |

### Personal challenges

A question about one of the players. They type the honest answer, their partner guesses, and they decide whether it counts.

![Judging a partner's guess](docs/screenshots/personal.jpg)

## After the game

Hearts carry over between games, and filling the bar moves the room up a tier and unlocks a gift. The recap keeps every answer, drawings included.

| Finish screen | Recap |
|---|---|
| ![Finish screen with the heart score and a gift](docs/screenshots/finish.jpg) | ![Recap of every answer and drawing](docs/screenshots/recap.jpg) |

Stars buy furniture, outfits and themes in the store. Gifts and purchases can be arranged in your own room.

![Decorating a room from the store](docs/screenshots/my-room.jpg)

## Built with

- Next.js 16, React 19 and TypeScript
- Tailwind CSS 4
- Supabase for Postgres, accounts and live sync between players
- HTML canvas for drawing, and the Web Audio API for sound effects

Most of the game lives in `src/components/Game.tsx`. Questions and challenges are in `src/lib`.

## Run it locally

You need Node.js, Docker and the [Supabase CLI](https://supabase.com/docs/guides/local-development).

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Create a local Supabase config:

   ```bash
   supabase init
   ```

3. On a new database, `20260413010000_furniture_rotation.sql` runs before the migration that creates its table. Rename the store migration in your copy so it runs first:

   ```bash
   mv supabase/migrations/20260413050000_store.sql supabase/migrations/20260413005000_store.sql
   ```

4. Start the database. This prints the API URL and a publishable key:

   ```bash
   supabase start
   ```

5. Add both to `.env.local`:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

6. Start the game:

   ```bash
   npm run dev
   ```

To play both sides on one computer, open a second browser or a private window.

> The included database policies let anyone with the publishable key read and change room data, answers and drawings. That is fine for local play. Tighten them before hosting the game for other people.

## Credits

Made by Jack Hoang. The character, hair, clothing and hat sprites come from Stardew Dressup and are based on artwork from Stardew Valley, which belongs to ConcernedApe. This is an unofficial fan project and is not affiliated with ConcernedApe.
