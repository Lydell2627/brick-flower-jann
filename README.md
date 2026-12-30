# Brick flower

A garden has forgotten everything but grass and stones. Choose a small guide, build it from bricks, solve the old gardener's journal, and bring it back piece by piece. A 3D brick-building game that runs in the browser.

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

## One garden for two

Everyone who opens the garden's own link shares one garden. Puzzles and builds are done once, for everybody, and can be done together at the same time; each person reads the story for themselves. There are no accounts: the link is the key, so only send it to someone who should have it.

Everything private lives in environment variables on the server (in Vercel: Settings, Environment Variables, then redeploy). None of it is in this repository.

- `GARDEN_KEY`: the end of the link, after the `#`: `https://your-site/#the-key`. 16 characters or more, and hard to guess. Changing it shuts out every old link. Without it nothing is shared, and each device keeps a garden of its own.
- `STORY_GUIDE`: what the guide is called, whichever animal is chosen. Someone who signs in with that same name is told the choice isn't really theirs, and the other person gets the last word. Left out, the guide is Pip.
- `STORY_SECRET`: the sentence hidden in the last puzzle. 25 to 60 letters works best. Changing it later undoes a half-solved last page.
- `STORY_LETTER` and `STORY_FROM`: the note at the very end, and who signs it. Left out, a guide with a name of its own signs it.
- `STORY_NOTES`: little notes hidden in the garden, one to a line, up to seven.

The garden is kept in a private Vercel Blob store, connected to the project. `/api/health` says whether all of this is set up.

## Checking it

Add `?chapter=5` to the address to jump ahead, `?story=all` for the finished garden, or `?ghosts=on` to see where every block goes. Jumping ahead never touches a real save.
