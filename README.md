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

Set any of these where the site is built (in Vercel: Settings, Environment Variables, then redeploy):

- `NEXT_PUBLIC_STORY_NAME`: what the bee calls the player.
- `NEXT_PUBLIC_STORY_SECRET`: the sentence hidden in the last puzzle. 25 to 60 letters works best.
- `NEXT_PUBLIC_STORY_LETTER`: the note at the very end.
- `NEXT_PUBLIC_STORY_FROM`: who signs it.

They end up in the finished site's code, so anyone determined could find them there.

## Checking it

Add `?chapter=5` to the address to jump ahead, `?story=all` for the finished garden, or `?ghosts=on` to see where every block goes. Jumping ahead never touches a real save.
