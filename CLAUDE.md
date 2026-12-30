# Brick flower

A browser-based 3D brick-building game. The player assembles brick flowers piece by piece, one per level.

## Status

- [x] Phase 1: scene, lighting, orbit camera, all part types.
- [x] Phase 2: the complete flower rendered from data. Look approved.
- [x] Phase 3: tray, building book, ghosts, dragging, snapping, undo and saving. Approved.
- [x] Phase 4: white look, levels, sounds, animations, bloom ending, saving a picture. Built; waiting for the owner's feedback. Not yet tried on a real phone.
- [x] More flowers, from the owner's photo of a flower stall: moth orchid, pink daisy, red rose, cherry blossom, tulip trio. Nine levels now.
- [x] Bags: each flower comes in numbered paper bags that are torn open and tipped into a pile to search through.
- [x] The owner's two instruction booklets used in earnest: a palette taken from real brick colours, a book drawn like theirs, and six of their flowers as our own designs (poppy, lavender, snapdragon, aster, daisies, a vase bouquet). Fifteen levels now.
- [x] The garden: every finished flower goes there by itself and hundreds of wild flowers open round it. Built; waiting for feedback, above all on speed on a real phone.

**Stop after each phase, say what to test, and wait for a go-ahead.** Run `npm run build` (which type checks) and `npm test` before calling a phase done. Update this list when a phase lands.

## Commands

- `npm run dev`: dev server at localhost:3000. Open the "Network" address it prints to test on a phone on the same Wi-Fi.
- `npm run typecheck`, `npm test`, `npm run build`, `npm start` (serves the build).

## Spec

**Stack:** Next.js (App Router, Turbopack), React, TypeScript, Three.js via React Three Fiber, drei, zustand. No backend. Check version compatibility before installing anything.

**Gameplay**
- Levels (owner's request): one flower each, from 18 pieces up to 122. Finishing a level opens the next. Every level up to the furthest one started stays open, so new levels never lock anyone out.
- Guided build in order: base, stem, leaves, petals, flower centre.
- It should feel like building a real set (owner's request, replacing the first tray design): separate blocks, dragged on one at a time, following a book.
- Finding the blocks is part of the fun (owner's request, after two real instruction booklets). A flower comes in numbered bags, one per chunk of the build. Later bags stay sealed. Tearing one open tips its blocks into a jumbled, overlapping pile, some on their side or upside down.
- Every kind of block has a number in the book. In the pile the number is hidden until the block is picked up, so blocks are found by shape and colour. Blocks can be pushed aside, and the pile shaken.
- Tapping a block in the book makes one hop in the pile, or says which bag it is in. Blocks used in the current step are ticked off.
- The book has a list of every bag's blocks, then one page per step. It looks like a real printed booklet (owner's request): grey pages, a white-framed parts box, a big white step number, inked drawings with a blue line round the new blocks, and a slider along the bottom to leaf through.
- Dragging is the main way to build, on phones too. Tapping a block and then its spot also works. Open spots show as translucent, pulsing ghosts while a block is in hand.
- Within a step, blocks can go on in any order that has something to hold on to. The piece snaps with a small bounce and a click sound.
- A wrong piece shakes and goes back to where it lay in the pile.
- Undo, restart, mute, progress bar, auto-save to localStorage.
- On completion: petals bloom open, confetti, slow auto-rotate and "save picture". Then the flower lifts off for the garden by itself.
- The garden (owner's request): a very natural, slightly old-fashioned meadow in low sun, with sun rays, mist, dew, butterflies, birdsong and drifting petals. A new flower floats down in a beam of light, the grass ripples outward, and hundreds of real-looking flowers of its kind open in a wave. Tapping a flower walks up to it. The level menu shows the garden as it was last left.

**Camera**
- Full 360-degree orbit with damping, scroll/pinch zoom with limits, reset view button.
- Disable orbit while dragging a piece, so the two never conflict.

**3D models**
- All geometry is generated in code. No external model files.
- 1 unit = 1 stud. Brick height 1.2, plate height 0.4, stud radius 0.3, stud height 0.2.
- Slightly bevelled edges, glossy plastic, soft shadows, environment lighting.
- Original design. No LEGO name or logo anywhere in the product. The owner's booklets are a reference for techniques, flowers, colours and page style. Never put their pages, pictures or files in this public repository.
- Colours are deep and natural, after real bricks: dark, bright and sand greens, wine, warm oranges, lavender. White is off-white, or it vanishes on the page.

**Architecture**
- A flower is pure data: an array of `{ id, partType, color, position, rotation, step }`. Adding a flower should only need a new data file.
- Petal positions come from radial maths, not typed coordinates.
- Pieces must look physically connected: no floating parts or obvious clipping.
- Keep game state, part geometry and UI separate. Reuse geometries and materials.

**UI:** white background (owner's request), clean, minimal. The blocks bring the colour. Mobile-first, usable at 380px wide. Target 60fps on a mid-range phone.

## Code map

- `src/app`: Next.js shell (layout, page, global CSS). `src/Game.tsx` is the game's root and loads in the browser only.
- `src/parts`: `sweep.ts` (profile swept round an outline: bricks, rounds, rods, domes), `blade.ts` (petals and leaves), `geometry.ts` (each part), `catalog.ts` (part registry with studs and footprints, plus the shared geometry cache).
- `src/materials`: named palette, and one shared material per colour.
- `src/models`: `types.ts`, `layout.ts` (ring, pinwheel, quad and trough placement), `flowers/*.ts` (auto-registered), `joints.ts` (what grips what), `pile.ts` (how a bag's blocks land), `bloom.ts` (petal movement at the end), `partsList.ts` (block numbers), `progress.ts` (current step, open spots, restoring a save), `*.test.ts` (physical checks, and that a build never gets stuck).
- `src/scene`: canvas, lighting, camera rig, framing, built pieces, `HeldBlock.tsx` (block in hand and ghosts), `aim.ts` (which spot a screen point hits), `photos.ts` (pictures for the tray, book and levels), `picture.ts` (saving a picture), `Confetti.tsx`.
- `src/garden`: the garden, a second canvas loaded on first visit. `land.ts` (shape of the ground, path, beds, trees, sun direction), `air.ts` (one lighting, wind and haze model shared by every natural surface), `scenery.ts` (sky, hills, grass, trees, stones, arch), `wild.ts` (wild flowers and how they grow), `brickFlower.ts` (builds as single meshes, with dew), `weather.ts` (rays, mist, sparkles, pollen, petals), `butterflies.ts`, `Planting.tsx` (the arrival), `Viewpoint.tsx` (camera), `Garden.tsx`.
- `src/audio`: `sounds.ts` (every sound, made from oscillators and noise), `ambience.ts` (breeze and birds).
- `src/state`: zustand stores: `buildStore` (levels and builds, saved to localStorage), `bookStore`, `viewStore`, `soundStore`, `gardenStore`. `src/ui`: DOM controls: `Tray.tsx` switches between `SealedBag`, `Pile` and `Finish`.

## Things to know

- Started on Vite, moved to Next.js at the owner's request. Next.js docs matching the installed version are in `node_modules/next/dist/docs`; check them rather than relying on memory.
- Flowers register through `import.meta.glob`, which needs Turbopack (the default). It does not work with `--webpack`. Vitest supports it too.
- The whole game is client-only (`ssr: false`), so WebGL, `window` and `localStorage` are safe to use inside it, but not in `src/app`.
- Pieces are in build order. The tests require each one to attach to the table or to an earlier piece, and allow no visible overlap. Keep them passing when changing any shape or layout.
- A petal's origin is its ball joint, half sunk in the hub wall. Tilting it about its local Z is the bloom hinge. `FOLD` in `bloom.ts` limits how far petals close, and a test checks they stay clear of the hub.
- Rotations are XYZ Euler: `[0, turn, tilt]` tilts the part, then turns it about the centre line.
- The canvas uses `frameloop="demand"`. Anything animated outside React state must call `invalidate()` every frame it needs.
- This Three.js version removed `PCFSoftShadowMap`, so shadows are set to `"percentage"`. The `THREE.Clock` console warning comes from React Three Fiber and is harmless.
- React Three Fiber's peer range caps React below 19.4. Versions are pinned exactly.
- drei's `Html` dropped its first label here. Prefer plain DOM positioned from `useFrame`.
- The canvas is transparent over the page, so `picture.ts` paints the white backdrop itself.
- Add `?levels=all` to the address to open every level for checking. For the garden: `?screen=garden` starts there, `garden=all` plants everything, and `step=0.5` lets slow test browsers keep up with the animation.
- A new flower needs nothing extra for the garden: its bed comes from `beds()`, and `wildFor()` grows it a wild cousin in its own petal colours. Add an entry to `WILD` for a truer likeness.
- Garden budget: about 0.7 million triangles and 50 draws a frame on a phone with everything planted. Everything that repeats is instanced and moved in shaders. `Pace` lowers sharpness, then grass and wild flowers, if frames come slowly. It has never been timed on a real phone.
- Everything in the garden is seeded, so it grows the same way every visit.
- The menu's garden picture must be taken before leaving (`keepPicture`), while the scene still exists.
- With reduced motion, CSS animations never run: an element that an animation should hide must be hidden to begin with.
- A round 4x4 part cannot sit straight on a square plate: its wall hits the corner studs. Put a jumper plate under it.
- Levels must have strictly more pieces than the one before. To slot a flower in, renumber `level` in the later files; saves are kept by flower id, so nobody loses a build.
- Anything `jointed` (petals, bells, florets) plugs its ball into the side of any round part and moves in the bloom. New shapes are one entry in `catalog.ts`: `BladeShape` in `blade.ts` lists what can vary (`midPitch` for cupped or curled petals, `lobes` for a notched tip).
- For several flowers in one model, build each head with `ring()` and shift it with `moved()`, on a stud of the soil. A leaf directly under a hub hits it: leave a rod between.
- The tray's background is 99% opaque on purpose. Behind a solid one, headless Chromium left out a strip of canvas at the top of the screen.
- Audio must start from a user gesture on phones.
- A step in a flower file starts a new bag with `bag: 'Name'`; steps without one share the bag before. Tests want at least 2 bags, of 5 to 20 blocks each.
- The pile is DOM, not 3D, so its drags never reach the orbit controls. The mat handles every pointer itself and finds the block by the shape in its picture (`loosePhoto().covers`), because the pictures overlap. Inside the mat a block slides; past the top edge it becomes the 3D block in hand.
- Which bag is open is not saved: a bag with any block used counts as open.
- Pictures for a pile are taken while its bag is still sealed, one at a time (`inTurn.ts`).
- Snapping is measured on screen, not in space, so small and far-side spots stay easy to hit.
- Controls report how much screen they cover through `useInset`, and the camera centres the build in the rest with `setViewOffset`. The 900px breakpoint is in both `globals.css` and `useInset.ts`.
- Curves are cut through `steps()` in `parts/detail.ts`; `simplePartGeometry` uses it to build coarser parts.
- `photos.ts` has its own WebGL renderer. Pictures are taken on demand and cached. Two looks: glossy plastic for real blocks (pile, bags, level cards) and `printed` plus ink lines for the book. Ink is a swollen back-side shell plus `EdgesGeometry`; parts made of tiny balls set `fine` so their facets are not drawn. The blue line comes from a mask of the new blocks, spread in 2D.
- "Start over" asks nothing, because undo brings the build back.
