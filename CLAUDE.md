# Brick flower

A browser-based 3D brick-building game. The player assembles a brick flower piece by piece.

## Status

- [x] Phase 1: scene, lighting, orbit camera, all part types.
- [x] Phase 2: the complete flower rendered from data. Built; waiting for the owner's feedback on the look.
- [ ] Phase 3: tray, ghost, placement, snapping, undo and saving.
- [ ] Phase 4: sounds, animations, bloom ending and mobile polish.

**Stop after each phase, say what to test, and wait for a go-ahead.** Run `npm run build` (which type checks) and `npm test` before calling a phase done. Update this list when a phase lands.

## Commands

- `npm run dev`: dev server at localhost:3000. Open the "Network" address it prints to test on a phone on the same Wi-Fi.
- `npm run typecheck`, `npm test`, `npm run build`, `npm start` (serves the build).

## Spec

**Stack:** Next.js (App Router, Turbopack), React, TypeScript, Three.js via React Three Fiber, drei, zustand. No backend. Check version compatibility before installing anything.

**Gameplay**
- Guided build of 40-60 pieces in order: base, stem, leaves, petals, flower centre.
- A tray shows the current step's pieces. The next target appears as a translucent, pulsing ghost.
- Tap a piece, then tap its ghost to place it. On desktop, also allow dragging. The piece flies in and snaps with a small bounce and a click sound.
- A wrong piece shakes and returns to the tray.
- Undo, restart, mute, progress bar, auto-save to localStorage.
- On completion: petals bloom open, confetti, slow auto-rotate, and a "save image" button.

**Camera**
- Full 360-degree orbit with damping, scroll/pinch zoom with limits, reset view button.
- Disable orbit while dragging a piece, so the two never conflict.

**3D models**
- All geometry is generated in code. No external model files.
- 1 unit = 1 stud. Brick height 1.2, plate height 0.4, stud radius 0.3, stud height 0.2.
- Slightly bevelled edges, glossy plastic, soft shadows, environment lighting.
- Original design. No LEGO name or logo anywhere in the product.

**Architecture**
- A flower is pure data: an array of `{ id, partType, color, position, rotation, step }`. Adding a flower should only need a new data file.
- Petal positions come from radial maths, not typed coordinates.
- Pieces must look physically connected: no floating parts or obvious clipping.
- Keep game state, part geometry and UI separate. Reuse geometries and materials.

**UI:** clean, warm, minimal. Mobile-first, usable at 380px wide. Target 60fps on a mid-range phone.

## Code map

- `src/app`: Next.js shell (layout, page, global CSS). `src/Game.tsx` is the game's root and loads in the browser only.
- `src/parts`: `sweep.ts` (profile swept round an outline: bricks, rounds, rods, domes), `blade.ts` (petals and leaves), `geometry.ts` (each part), `catalog.ts` (part registry with studs and footprints, plus the shared geometry cache).
- `src/materials`: named palette, and one shared material per colour.
- `src/models`: `types.ts`, `layout.ts` (ring, pinwheel and quad placement), `flowers/*.ts` (auto-registered), `flowers.test.ts` (physical checks).
- `src/scene`: canvas, lighting, camera rig, framing, pieces.
- `src/state`: zustand stores. `src/ui`: DOM controls.

## Things to know

- Started on Vite, moved to Next.js at the owner's request. Next.js docs matching the installed version are in `node_modules/next/dist/docs`; check them rather than relying on memory.
- Flowers register through `import.meta.glob`, which needs Turbopack (the default). It does not work with `--webpack`. Vitest supports it too.
- The whole game is client-only (`ssr: false`), so WebGL, `window` and `localStorage` are safe to use inside it, but not in `src/app`.
- Pieces are in build order. The tests require each one to attach to the table or to an earlier piece, and allow no visible overlap. Keep them passing when changing any shape or layout.
- A petal's origin is its ball joint, half sunk in the hub wall. Tilting it about its local Z is the bloom hinge. Limit how far petals close, or they will cut into the hub.
- Rotations are XYZ Euler: `[0, turn, tilt]` tilts the part, then turns it about the centre line.
- The canvas uses `frameloop="demand"`. Anything animated outside React state must call `invalidate()` every frame it needs.
- This Three.js version removed `PCFSoftShadowMap`, so shadows are set to `"percentage"`. The `THREE.Clock` console warning comes from React Three Fiber and is harmless.
- React Three Fiber's peer range caps React below 19.4. Versions are pinned exactly.
- drei's `Html` dropped its first label here. Prefer plain DOM positioned from `useFrame`.
- The canvas is transparent over a CSS gradient, so "save image" must draw the backdrop itself.
- Audio must start from a user gesture on phones.
