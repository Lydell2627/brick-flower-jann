# Brick flower

A browser-based 3D brick-building game with a story. A garden has forgotten everything but grass and stones. The player chooses a small animal and builds it from bricks, and it guides them through a journal of puzzles and damaged building pages to bring it all back. Written for one clever player: warm, funny and properly hard.

## Status

- [x] Phase 1: scene, lighting, orbit camera, all part types.
- [x] Phase 2: the complete flower rendered from data. Look approved.
- [x] Phase 3: tray, building book, ghosts, dragging, snapping, undo and saving. Approved.
- [x] Phase 4: white look, levels, sounds, animations, bloom ending, saving a picture. Built; waiting for the owner's feedback. Not yet tried on a real phone.
- [x] More flowers, from the owner's photo of a flower stall: moth orchid, pink daisy, red rose, cherry blossom, tulip trio. Nine levels now.
- [x] Bags: each flower comes in numbered paper bags that are torn open and tipped into a pile to search through.
- [x] The owner's two instruction booklets used in earnest: a palette taken from real brick colours, a book drawn like theirs, and six of their flowers as our own designs (poppy, lavender, snapdragon, aster, daisies, a vase bouquet). Fifteen levels now.
- [x] The garden: every finished flower goes there by itself and hundreds of wild flowers open round it.
- [x] The story, "The Garden That Forgot": eight chapters, seven puzzles, 22 builds. Nothing is there until it is earned. Built and played through by script; waiting for feedback, above all on difficulty and on speed on a real phone.
- [x] Made for one person (owner's request: cuter, and saved): an envelope as the front door, hearts for marks, a rounder Pip who can be petted, a hidden note for each chapter.
- [x] One garden for two (owner's request, replacing Google sign-in, which he asked to scrap): no accounts, a private link, everything saved on the server, both building in the same garden at the same time.
- [x] A guide to choose (owner's request): six animals, one name. The guide stands for the owner, so the player picks whichever one reminds them of him. Butterflies and pandas had to be among them.

- [x] Four rosebuds and a heart (owner's third booklet), just before the bouquet. Sizes, trackpad, keys and home screen gone through for a Mac and an iPhone, which is what the player has. Never yet run in a real Safari: there is only Chromium here.

- [x] A designer's and a developer's pass (owner's request: fix, keep it clean, soft music): one warm palette, fewer text sizes, one menu instead of five buttons, a journal that opens where you are, music, an offer of help when stuck, a garden that rests while it is covered.

- [x] Playing without a connection (owner's request): the game keeps a copy of itself on the device, and progress goes to the cloud when there is one again.
- [x] Levels from the old oak on put right (owner's request, after trying it on an iPhone): a fresh table per level, blocks that never pass through each other, and building made a little easier.
- [x] Progress that didn't show up for the other one (owner's question): look-ahead links now say what they are, and what was built there can be brought over; whoever is chapters behind can be taken to where the other is; the journal shows what either has done; the game says when nothing is getting through.
- [x] More chapters, and better to look at and listen to (owner's request): the pond, the stars and the butterflies, between the lanterns and the letter; deeper plastic, blocks that react, a night and a dawn, and a tune for every build. Waiting for feedback, above all on speed on a real iPhone.

**Stop after each phase, say what to test, and wait for a go-ahead.** Run `npm run build` (which type checks) and `npm test` before calling a phase done. Update this list when a phase lands.

## Commands

- `npm run dev`: dev server at localhost:3000. Open the "Network" address it prints to test on a phone on the same Wi-Fi.
- `npm run typecheck`, `npm test`, `npm run build`, `npm start` (serves the build).

## Spec

**Stack:** Next.js (App Router, Turbopack), React, TypeScript, Three.js via React Three Fiber, drei, zustand. The only backend is two route handlers for the shared garden. Check version compatibility before installing anything.

**Gameplay**
- Story (owner's request): nothing is prebuilt. The garden starts as grey grass and stones, and each solved puzzle or finished build brings one thing back: path, sun and colour, trees, oak and birds, hive and bees, lanterns and dusk, pond, stars, a cloud of butterflies, rose arch. The day goes round with it: each chapter has an `hour`, from grey to golden, dusk, night and dawn, and gold again at the end.
- The guide is chosen from six (panda, butterfly, red panda, bunny, kitten, bee), is built first, and is warm, funny and never condescending. It goes by `personal.guide` whichever animal it is; Pip is only the fallback. The real name is the owner's nickname: it lives in `STORY_GUIDE` and never in this public repository. The absent gardener speaks only through handwritten notes, and turns out at the very end to have been the guide. Facts in either voice must be true; the player will check.
- Flowers and puzzles are mixed (owner's request): after the first chapter, each one opens with a flower, has its puzzle in the middle and ends with a build. A new scene in front of something older players may have built is an `opener`, so nobody is sent back for it.
- Keep the puzzles hard, and the building a little kinder (owner's request). Puzzles must have exactly one answer (tests prove it) and never be solved by guessing. Hints are always there but cost hearts. The twelve jars are the exception on tries (owner's request): weigh and answer as often as you like for nothing, with a free `clue` on the page. An answer still only counts once the scales have ruled out every other jar.
- Building is not shown: a block clicks on to any stud that fits, right or wrong. A wrong one jumps off again, the guide says something, and it counts as a slip. Only the guide's own build shows glowing places, except after two wrong places running: then the right ones light up for nothing (`HELP_AFTER`). Nothing wrong is ever offered within a fingertip of something right (`KIND`).
- Blocks never pass through each other (owner's request): not in the pile, in the hand, on the way in, nor in a wrong place. See `space.ts` and `pushApart` in `pile.ts`.
- Pages of the journal hide things: `clear`, `faded` (no numbers or outlines), `mirrored` (a mirror can be held up for a while, for nothing), `glimpse` (ink that vanishes), `photograph` (a photograph after every step instead of a drawing, any order within a bag). How many of each block is always shown. See `src/story/types.ts`.
- Hearts: three per puzzle or build, fewer for slips and hints.
- It should feel made for the two people in it: warm pinks, handwriting, their own names wherever the guide would naturally use them, small surprises, and seeing each other at work. Cute is in the words, the colours and the guide, never in making it easier.
- Guided build in order: base, stem, leaves, petals, flower centre.
- It should feel like building a real set (owner's request, replacing the first tray design): separate blocks, dragged on one at a time, following a book.
- Finding the blocks is part of the fun (owner's request, after two real instruction booklets). A flower comes in numbered bags, one per chunk of the build. Later bags stay sealed. Tearing one open tips its blocks into a jumbled pile, side by side, some on their side or upside down.
- On `clear` pages every kind of block has a number. In the pile the number is hidden until the block is picked up, so blocks are found by shape and colour. Blocks can be pushed aside, and the pile shaken.
- Tapping a block in the book makes one hop in the pile, or says which bag it is in. Blocks used in the current step are ticked off.
- The book has a list of every bag's blocks, then one page per step. It looks like a real printed booklet (owner's request): pages in a dusty rose grey that suits the rest, a white-framed parts box, a big white step number, inked drawings with a blue line round the new blocks, and a slider along the bottom to leaf through.
- Dragging is the main way to build, on phones too. Tapping a block and then its spot also works. A finger taps once to see a block held over a place and again to click it on; a mouse sees it on hover. R or the turn button turns long blocks.
- Within a step, blocks can go on in any order that has something to hold on to. The piece snaps with a small bounce, a ring of light, a few hearts and a click, and plays the next note of that build's own tune (`src/audio/tune.ts`). The whole tune plays when it is finished.
- Undo, progress bar, auto-save to localStorage. Everything used less often (straighten the view, take it apart, music, sounds) is in `Menu.tsx`. Keep the header to three buttons.
- Text sizes in `globals.css`: 11, 13, 14, 17, 19, 22, 25, 28, 34, then display sizes. Use one of these.
- When someone seems stuck (`useStuck`: a while without progress, or three slips in a row) the guide's face wiggles. It offers; it never interrupts, and the hint still costs the same.
- On completion: petals bloom open, confetti, slow auto-rotate and "save picture". Then the flower lifts off for the garden by itself.
- The garden (owner's request): a very natural, slightly old-fashioned meadow in low sun, with sun rays, mist, dew, butterflies, birdsong and drifting petals. A new flower floats down in a beam of light, the grass ripples outward, and hundreds of real-looking flowers of its kind open in a wave. Tapping a flower walks up to it. The garden is home: the game starts there and always comes back.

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

**UI:** white background (owner's request), clean, minimal. The blocks bring the colour. The player uses an iPhone and a Mac, both with Safari. Check every screen at 393x659 (an iPhone with Safari's bars showing) and 1440x789 (a MacBook), with a trackpad in mind. Target 60fps on a mid-range phone.

## Code map

- `src/ui/Front.tsx`: the envelope, where people say who they are. Nothing of the game loads until the garden is in place. `src/save/garden.ts`: the shared garden and how copies are merged; the heart of it, with no knowledge of the game. `src/save/device.ts`: this device's copy. `src/state/sync.ts`: trades copies with the server every few seconds and shows what the other person did. `src/state/together.ts`: who is here and who made what. `src/app/api`: `garden` (the trade), `health`. `src/server`: `keeper.ts` looks after the garden, `quick.ts` is Vercel's Runtime Cache, `saves.ts` the lasting Blob file, `settings.ts` the environment variables.
- `src/story`: `chapters.ts` (the whole script, in order), `personal.ts` (name, secret message, letter and notes, with `{name}` gaps filled by `fill`), `rules.ts` (what each kind of page hides), `pipSays.ts`, `puzzles/*.ts` (pure rules and solvers: path, shadows, orchard, jars, lanterns, pond, stars, weave, letter), `story.test.ts`. `src/ui/Story.tsx` plays scenes; `src/ui/puzzles` has one board per puzzle; `src/ui/Journal.tsx` is the contents page.
- `src/app`: Next.js shell (layout, page, global CSS). `src/Game.tsx` is the game's root and loads in the browser only.
- `src/parts`: `sweep.ts` (profile swept round an outline: bricks, rounds, rods, domes), `blade.ts` (petals and leaves), `geometry.ts` (each part), `catalog.ts` (part registry with studs and footprints, plus the shared geometry cache).
- `src/materials`: named palette, and one shared material per colour.
- `src/models`: `flowers/*.ts` and `things/*.ts` (both auto-registered), `placing.ts` (every place a block could click on, right or wrong), `types.ts`, `layout.ts` (ring, pinwheel, quad and trough placement), `joints.ts` (what grips what), `space.ts` (the room blocks take up, and how far off one can start and still come straight in), `pile.ts` (how a bag's blocks land), `bloom.ts` (petal movement at the end), `partsList.ts` (block numbers), `progress.ts` (current step, open spots, restoring a save), `*.test.ts` (physical checks, and that a build never gets stuck).
- `src/scene`: canvas, lighting, camera rig, framing, built pieces, `HeldBlock.tsx` (block in hand and ghosts), `aim.ts` (which spot a screen point hits), `photos.ts` (pictures for the tray, book and levels), `picture.ts` (saving a picture), `Confetti.tsx`.
- `src/garden`: the garden, a second canvas loaded on first visit. `land.ts` (shape of the ground, path, beds, places for built things, trees, sun direction), `air.ts` (one lighting, wind and haze model shared by every natural surface), `growth.ts` and `Memory.tsx` (which parts have come back, and how far), `mood.ts` (grey, golden, dusk), `nature.ts` (sky, hills, grass, trees, stones, climber), `water.ts` (pond, lily pads, rushes, and the bear in the sky), `effects.ts` (rays, mist, sparkles, birds, bees, lanterns, fireflies), `wild.ts` (wild flowers), `brickFlower.ts` (builds as single meshes, with dew), `Pip.tsx` (the guide, whichever it is), `butterflies.ts`, `Planting.tsx` (arrivals), `Viewpoint.tsx` (camera), `Garden.tsx`.
- `src/audio`: `sounds.ts` (every sound, made from oscillators and noise), `tune.ts` (every build's tune, worked out from its name), `ambience.ts` (breeze, birds, crickets, frogs, an owl), `score.ts` (what the music plays, for each hour and the table), `music.ts` (when). Music and chimes are both in C, so they always agree: keep it that way.
- `src/state`: zustand stores: `storyStore` (what is done, petals, half-solved puzzles), `buildStore` (builds and slips), both saved to localStorage, `bookStore`, `viewStore`, `soundStore`, `gardenStore`. `src/ui`: DOM controls: `Tray.tsx` switches between `SealedBag`, `Pile` and `Finish`.

## Things to know

- Started on Vite, moved to Next.js at the owner's request. Next.js docs matching the installed version are in `node_modules/next/dist/docs`; check them rather than relying on memory.
- Flowers register through `import.meta.glob`, which needs Turbopack (the default). It does not work with `--webpack`. Vitest supports it too.
- The whole game is client-only (`ssr: false`), so WebGL, `window` and `localStorage` are safe to use inside it, but not in `src/app`.
- Pieces are in build order. The tests require each one to attach to the table or to an earlier piece, and allow no visible overlap. Keep them passing when changing any shape or layout.
- A petal's origin is its ball joint, half sunk in the hub wall. Tilting it about its local Z is the bloom hinge. `FOLD` in `bloom.ts` limits how far petals close, and a test checks they stay clear of the hub.
- Rotations are XYZ Euler: `[0, turn, tilt]` tilts the part, then turns it about the centre line.
- Each level gets a `Stage` of its own, taken down on the way out. One kept between levels could be left showing a picture of the last build, and cost a phone a second set of graphics. Its `key` must differ from the key of the panel next to it in `Game.tsx`: with two alike, React loses track and old tables pile up in the page.
- `Safari.tsx` checks every second or so that the table is really being drawn, and takes over if the drawing loop has died. In there `advance()` must run every frame: `invalidate()` from a `useFrame` only asks for another one inside the library's own loop.
- A block in the hand is drawn last, with the depth cleared, so it is always in front of the build and never half inside it.
- The camera and the pictures in the book show the whole build while it is no taller than wide, and otherwise a close-up of what is new (`stepBounds`).
- `plastic` is a clear coat over a soft body. The shade where parts meet is painted into the shapes (`shaded` in `catalog.ts`) as vertex colours, and costs nothing to draw. Keep the studio dark and its panels small: a pale room makes the plastic look milky.
- Sounds can be rendered and measured without ears: run the code against an `OfflineAudioContext`. An exponential ramp to zero throws, so a volume must never be zero.
- The garden changes first and the talking waits for it (`useReturning` in `Story.tsx`).
- New chapters go before the last one, and nobody may be past the place where they go in. New builds must be named in `ELSEWHERE` in `LetterBoard.tsx`.
- Things on or over the pond say so with `on` in `SPOTS`; `footOf` knows how high that is. `?chapter=8&look=pond`, or any build or sight, stands in front of it straight away.
- The canvas uses `frameloop="demand"`. Anything animated outside React state must call `invalidate()` every frame it needs.
- This Three.js version removed `PCFSoftShadowMap`, so shadows are set to `"percentage"`. The `THREE.Clock` console warning comes from React Three Fiber and is harmless.
- React Three Fiber's peer range caps React below 19.4. Versions are pinned exactly.
- drei's `Html` dropped its first label here. Prefer plain DOM positioned from `useFrame`.
- The canvas is transparent over the page, so `picture.ts` paints the white backdrop itself.
- For checking, add to the address: `?chapter=5` jumps there with everything before it done. It keeps a save of its own that is never shared, so it says so on the way in and in the header: somebody once may have played there for real without knowing. `src/state/ahead.ts` offers to bring such work into the real garden. `?story=all` finishes it, `ghosts=on` shows where every block goes, `step=0.5` lets slow test browsers keep up with the animation.
- To add something to build: a file in `flowers/` (with the next `bed`) or `things/` (with a place in `SPOTS`), and a `build(...)` line in `chapters.ts`. Forgotten ones turn up in an extra last chapter.
- To bring something back with the story: add it to `FEATURES` in `growth.ts`, give its material a `uRise` from `growth`, and list it in `Scenery.tsx`.
- Private words and addresses go in environment variables, never in this public repository, and never in a `NEXT_PUBLIC_` one: those end up in the browser's code. The story reads `personal` only after `personalise`, so nothing may import the story before the gate has opened.
- The game keeps saving to localStorage as before; `src/save` reads and writes those keys directly. A change to what the stores save needs a matching change in `garden.ts`, or it is dropped on the way.
- Every device and the server hold a whole copy of the garden. Merging must give the same result in any order, any number of times (tests throw random play at it). So nothing is ever just overwritten: pieces are tallies (odd is on), puzzle pages are split into squares that each count their own changes, `life` goes up when the story is started again and the highest wins outright. Merging a whole puzzle page as one thing lost people's marks; don't go back to it.
- Puzzle work must make sense whatever mix of two people's squares it ends up with. That is why the lanterns remember touches, not lights. A list that only makes sense whole belongs in `isWhole`.
- What the guide says is a `Line` (`src/story/line.ts`): one text, or one for each animal that would say it differently, with `{guide}`, `{a kind}`, `{kind}` and `{Kinds}` filled in by `say`. Never write an animal into a line meant for all of them, and give a new animal its own true facts in `pipSays.ts`.
- The story calls the guide `pip` (`GUIDE`) in task ids, whichever model it is; `partInStory` turns a model into that name and `modelInStory` goes the other way. Models in `src/models/guides` share `body.ts`; parts whose name starts with `wing` are the ones that move. The choice is kept with the puzzles' work under `guide`, so it is shared and forgotten with them.
- Somebody three or more scenes behind what is already done (`untold`) is asked whether to skip to where the other one is. Play-throughs for testing must run with sharing on, and compare the device with the server.
- Every call to the server has a time limit, and one left hanging when a phone goes to sleep is given up on waking. Without that, one lost answer stops the sharing until the page is opened again.
- Scenes, chapter titles and hidden notes are each person's own; `nextTask` takes both kinds from one `done`. Anything new has to work for someone whose partner is chapters ahead.
- Vercel's free plan allows about 2,000 Blob writes a month and shuts the store for 30 days beyond that. `keeper.ts` writes at most about once a minute, and less as the month's count grows. Never write to Blob per move, and never let a public address cause a write.
- The Runtime Cache may forget anything at any moment. That has to stay harmless.
- Offline: `public/sw.js` keeps the page and its parts, `src/state/offline.ts` tells it which. It takes the newest page whenever there is a connection, and only ever keeps a page together with parts of the same version. It runs in production builds only. A new part that is loaded later on must be imported in `keepForOffline` too, or it will be missing offline. Progress has nothing to do with it: that is localStorage and `sync.ts`, and goes out only while the page is open.
- To try sharing locally, start with `GARDEN_KEY` set and open `/#the-key` in two browsers. Away from Vercel, the garden goes to `.garden-saves`; stop the old server as well as deleting that, since it keeps the garden in mind.
- Two software-rendered browsers on this machine are slow. Wait for what should appear, not for a fixed time.
- Never name two files alike but for capitals (`Weather.tsx`, `weather.ts`): on Mac and Windows disks the wrong one gets loaded.
- A new flower needs nothing extra for the garden: its bed comes from `beds()`, and `wildFor()` grows it a wild cousin in its own petal colours. Add an entry to `WILD` for a truer likeness.
- Garden budget: about 0.85 million triangles and 90 draws a frame on a phone with everything planted. Wild flowers are shared out between the beds (`MEADOW`), so more kinds never means more work. Everything that repeats is instanced and moved in shaders. `Pace` lowers sharpness, then grass and wild flowers, if frames come slowly. It has never been timed on a real phone.
- Everything in the garden is seeded, so it grows the same way every visit.
- With reduced motion, CSS animations never run: an element that an animation should hide must be hidden to begin with.
- A round 4x4 part cannot sit straight on a square plate: its wall hits the corner studs. Put a jumper plate under it.
- Saves are kept by model id, and every piece by its step and place in it, so changing a model's steps can cut an unfinished build short.
- Anything `jointed` (petals, bells, florets) plugs its ball into the side of any round part and moves in the bloom. New shapes are one entry in `catalog.ts`: `BladeShape` in `blade.ts` lists what can vary (`midPitch` for cupped or curled petals, `lobes` for a notched tip).
- For several flowers in one model, build each head with `ring()` and shift it with `moved()`, on a stud of the soil. A leaf directly under a hub hits it: leave a rod between.
- The tray's background is 99% opaque on purpose. Behind a solid one, headless Chromium left out a strip of canvas at the top of the screen.
- Audio must start from a user gesture on phones. Safari also has a state called `interrupted`, after a call or a locked screen.
- Safari on a Mac reports a trackpad pinch as `gesturechange`, not as a wheel; `Safari.tsx` turns that into zooming, and `noPageZoom.ts` stops the page from zooming instead. Keys held with Cmd belong to the browser, except Cmd and Z.
- An iPhone may throw a page's graphics away while another app is open. three.js restores its own things, but anything drawn once (reflections, `Environment frames={1}`) must be drawn again: key it with `useRestored`.
- An icon on the home screen keeps its own storage and may not know the garden's key, so the closed gate takes a pasted link.
- A new flower that looks like another must be left out of `SIGNS` in `LetterBoard.tsx`, or the last cipher becomes unfair. Adding to `SIGNS` also reshuffles a page already begun.
- A step in a flower file starts a new bag with `bag: 'Name'`; steps without one share the bag before. Tests want at least 2 bags, of 5 to 20 blocks each.
- The pile is DOM, not 3D, so its drags never reach the orbit controls. The mat handles every pointer itself and finds the block by the shape in its picture (`loosePhoto().covers`), because the pictures' corners overlap. Inside the mat a block slides and pushes the others aside; past the top edge it becomes the 3D block in hand.
- Which bag is open is not saved: a bag with any block used counts as open.
- Pictures for a pile are taken while its bag is still sealed, one at a time (`inTurn.ts`).
- Snapping is measured on screen, not in space, so small and far-side spots stay easy to hit.
- Controls report how much screen they cover through `useInset`, and the camera centres the build in the rest with `setViewOffset`. The 900px breakpoint is in both `globals.css` and `useInset.ts`.
- Curves are cut through `steps()` in `parts/detail.ts`; `simplePartGeometry` uses it to build coarser parts.
- `photos.ts` has its own WebGL renderer, given back a few seconds after the last picture. Pictures are taken on demand and cached. Two looks: glossy plastic for real blocks (pile, bags, level cards) and `printed` plus ink lines for the book. Ink is a swollen back-side shell plus `EdgesGeometry`; parts made of tiny balls set `fine` so their facets are not drawn. The blue line comes from a mask of the new blocks, spread in 2D.
- "Start over" asks nothing, because undo brings the build back.
