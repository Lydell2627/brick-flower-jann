# Brick flower

A garden has forgotten everything but grass and stones. Build a small brick bee, solve the old gardener's journal, and bring it back piece by piece. A 3D brick-building game that runs in the browser.

```sh
npm install
npm run dev        # localhost:3000, or the printed Network address from a phone on the same Wi-Fi
npm run typecheck
npm test           # checks every flower is connected and nothing overlaps
npm run build
```

- `src/app`: Next.js shell. `src/Game.tsx` is the game itself.
- `src/parts`: part geometry, all generated in code. 1 unit = 1 stud.
- `src/story`: the script, the puzzles and their solvers.
- `src/models`: everything that can be built, as pure data.
- `src/garden`: the garden and how it comes back.
- `src/materials`: palette and shared plastic materials.
- `src/scene`: canvas, lighting, camera and pieces.
- `src/audio`: sounds, all generated in code.
- `src/state`: zustand stores.
- `src/ui`: on-screen controls.

## Make it personal

Everything private lives in environment variables on the server (in Vercel: Settings, Environment Variables, then redeploy). None of it is in this repository or in the code the browser gets.

**Who may come in.** Without these the game is open to anyone and keeps progress on the device only.

- `GOOGLE_CLIENT_ID`: a Web application client from the Google Cloud console, with the site's address under Authorized JavaScript origins.
- `GARDEN_EMAILS`: the Google accounts that may sign in, separated by commas. Each gets a garden of its own.

**What it says.** Only sent to someone who has signed in.

- `STORY_NAME`: what the bee calls her.
- `STORY_SECRET`: the sentence hidden in the last puzzle. 25 to 60 letters works best. Changing it later undoes a half-solved last page.
- `STORY_LETTER` and `STORY_FROM`: the note at the very end, and who signs it.
- `STORY_NOTES`: little notes hidden in the garden, one to a line, up to seven.

Progress is kept in a private Vercel Blob store, connected to the project. `/api/health` says whether all of this is set up.

## Checking it

Add `?chapter=5` to the address to jump ahead, `?story=all` for the finished garden, or `?ghosts=on` to see where every block goes. Jumping ahead never touches a real save.
