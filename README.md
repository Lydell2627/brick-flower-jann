# Brick flower

A browser-based 3D game about building a brick flower, piece by piece.

```sh
npm install
npm run dev        # local server, also reachable from a phone on the same Wi-Fi
npm run typecheck
npm test           # checks every flower is connected and nothing overlaps
npm run build
```

- `src/parts`: part geometry, all generated in code. 1 unit = 1 stud.
- `src/models`: flowers as pure data. Add a file to `src/models/flowers` to add a flower.
- `src/materials`: palette and shared plastic materials.
- `src/scene`: canvas, lighting, camera and pieces.
- `src/state`: zustand stores.
- `src/ui`: on-screen controls.
