# Brick flower

A browser-based 3D game about building brick flowers, piece by piece.

```sh
npm install
npm run dev        # localhost:3000, or the printed Network address from a phone on the same Wi-Fi
npm run typecheck
npm test           # checks every flower is connected and nothing overlaps
npm run build
```

- `src/app`: Next.js shell. `src/Game.tsx` is the game itself.
- `src/parts`: part geometry, all generated in code. 1 unit = 1 stud.
- `src/models`: flowers as pure data. Add a file to `src/models/flowers` to add a level.
- `src/garden`: the garden where finished flowers live.
- `src/materials`: palette and shared plastic materials.
- `src/scene`: canvas, lighting, camera and pieces.
- `src/audio`: sounds, all generated in code.
- `src/state`: zustand stores.
- `src/ui`: on-screen controls.

Add `?levels=all` to the address to open every level.
