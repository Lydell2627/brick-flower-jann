import { useMemo } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { hushTune, play, playNote, playTune } from '../audio/sounds'
import { EVERYTHING, FIRST_GUIDE, partInStory } from '../models'
import { blockOf } from '../models/partsList'
import { placesFor, whyNot, type Place } from '../models/placing'
import { blocksLeft, currentBag, currentStep, openSpots, piecesLeft, placedPieces, restore } from '../models/progress'
import { clearance } from '../models/space'
import type { Bag, FlowerModel, PieceData } from '../models/types'
import { partGeometry, type PartType } from '../parts/catalog'
import { keyFor } from '../story/jump'
import { SHOWN, slipSaid } from '../story/pipSays'
import { heartsFor, rulesFor } from '../story/rules'
import { useStoryStore } from './storyStore'
import { useViewStore } from './viewStore'

export interface Point {
  x: number
  y: number
}

/** One build, as saved. */
interface Build {
  /** Ids in the order they went on, so undo can take them off again. */
  placed: readonly string[]
  /** What "start over" took apart, so undo can bring it back. */
  cleared: readonly string[] | null
  /** Blocks clicked on in the wrong place, and hints asked for. Undo does not forget them. */
  slips: number
}

interface Notice {
  /** Changes every time, so the same message can show twice running. */
  key: number
  text: string
  /** Number of the block to shake in the pile, if one was refused. */
  refused: number | null
}

interface BuildState extends Build {
  /** What is on the table. */
  flower: FlowerModel
  /** Every other build, by id. */
  shelf: Readonly<Record<string, Build>>
  /** Number of the last bag opened by hand. A bag with blocks already used counts as open too. */
  openedBag: number
  /** Counts completions in this visit; the ending plays while it is above zero. */
  celebration: number
  /** Number of the block in hand. */
  held: number | null
  /** Where on screen the held block follows; null when it was tapped rather than dragged. */
  pointer: Point | null
  /** Whether long blocks are held a quarter turned. */
  turned: boolean
  /** A place picked with a tap, waiting for a second one to click the block on. */
  trying: Place | null
  /** A right place Pip has pointed out. */
  hint: PieceData | null
  /** The newest piece, and how far out it starts its move into place. */
  arrival: { id: string; from: number } | null
  /** A block that has just been clicked on in the wrong place, and is about to jump off. */
  bounced: { piece: PieceData; key: number } | null
  notice: Notice | null
  /** Wrong places in a row. After two, the right ones light up for nothing. */
  misses: number
  openLevel: (flower: FlowerModel) => void
  openBag: (number: number) => void
  pickUp: (number: number, pointer?: Point) => void
  movePointer: (pointer: Point) => void
  putDown: () => void
  turn: () => void
  tryAt: (place: Place | null) => void
  place: (place: Place, from: number, keepHolding?: boolean) => void
  refuse: (number: number) => void
  /** Has Pip point out one right place. Costs as much as a slip. */
  askPip: () => PieceData | null
  /** Shows a short message. */
  tell: (text: string) => void
  undo: () => void
  startOver: () => void
  /** Takes every build apart, for starting the story again. */
  forget: () => void
}

let noticeKey = 0
const notice = (text: string, refused: number | null = null): Notice => ({ key: ++noticeKey, text, refused })

/** Seconds a piece takes to slide home from `distance` out. It touches down at `LANDING` of that. */
export const travelTime = (distance: number) => 0.24 + distance * 0.07
export const LANDING = 0.7

/** How big a block is, from 0 for a dome to 1 for the largest plates. */
function bigness(partType: PartType): number {
  const geometry = partGeometry(partType)
  if (!geometry.boundingSphere) geometry.computeBoundingSphere()
  return Math.min(1, Math.max(0, (geometry.boundingSphere!.radius - 0.55) / 3.2))
}

/** A block clicks on, and plays the next note of the tune. */
function sound({ id }: FlowerModel, { partType }: PieceData, count: number, delay: number) {
  play('click', delay, bigness(partType))
  playNote(id, count - 1, delay + 0.035)
}

/** The last one is on: all of the tune, from the top. */
function ending({ id }: FlowerModel, landing: number) {
  play('finish', landing + 0.3)
  playTune(id, landing + 1)
}

const EMPTY: Build = { placed: [], cleared: null, slips: 0 }
const AT_REST = {
  held: null,
  pointer: null,
  trying: null,
  hint: null,
  arrival: null,
  bounced: null,
  notice: null,
  celebration: 0,
  misses: 0,
}
const HANDS_FREE = { held: null, pointer: null, trying: null }

export const useBuildStore = create<BuildState>()(
  persist(
    (set, get) => ({
      ...EMPTY,
      ...AT_REST,
      flower: FIRST_GUIDE,
      shelf: {},
      openedBag: 0,
      turned: false,

      openLevel: (next) => {
        hushTune()
        const { flower, placed, cleared, slips, shelf } = get()
        const all = { ...shelf, [flower.id]: { placed, cleared, slips } }
        let build = all[next.id] ?? EMPTY
        // Finished before the story asked for it: build it again, properly.
        const told = useStoryStore.getState().done[`build:${partInStory(next.id)}`]
        if (!told && build.placed.length === next.pieces.length) build = EMPTY
        set({ ...AT_REST, ...build, turned: false, shelf: all, flower: next, openedBag: 0 })
      },

      openBag: (number) => {
        play('tear')
        play('pour', 0.62)
        set({ openedBag: number, notice: null })
      },

      pickUp: (number, pointer) => {
        const { flower, placed } = get()
        if (blocksLeft(flower, placed, number) === 0) return
        play('lift')
        set({ held: number, pointer: pointer ?? null, trying: null, notice: null })
      },
      movePointer: (pointer) => {
        if (get().held !== null) set({ pointer, trying: null })
      },
      putDown: () => set(HANDS_FREE),
      turn: () => {
        play('tick')
        set(({ turned }) => ({ turned: !turned, trying: null }))
      },
      tryAt: (trying) => {
        if (trying) play('tick')
        set({ trying })
      },

      place: (place, from, keepHolding = false) => {
        const { flower, placed, held, celebration, slips, misses } = get()
        if (held === null) return
        const { loose } = rulesFor(flower)
        const { id } = place.piece
        const right = openSpots(flower, placed, held, loose).some((spot) => spot.id === id)
        const room = clearance(place.piece, placedPieces(flower, placed), from)
        const landing = travelTime(room) * LANDING

        if (!right) {
          play('click', 0, bigness(place.piece.partType))
          play('pop', 0.42)
          set({
            ...HANDS_FREE,
            slips: slips + 1,
            misses: misses + 1,
            bounced: { piece: place.piece, key: ++noticeKey },
            notice: notice(misses + 1 === HELP_AFTER ? SHOWN : slipSaid(whyNot(flower, placed, place), slips), held),
          })
          return
        }

        const next = [...placed, id]
        const step = currentStep(flower, next)
        const again = keepHolding && openSpots(flower, next, held, loose).length > 0
        sound(flower, place.piece, next.length, landing)
        const complete = step === flower.steps.length
        if (complete) ending(flower, landing)
        else if (step > currentStep(flower, placed)) play('step', landing + 0.12)

        set({
          placed: next,
          cleared: null,
          arrival: { id, from: room },
          misses: 0,
          bounced: null,
          hint: null,
          trying: null,
          notice: null,
          ...(again ? {} : HANDS_FREE),
          ...(complete && { celebration: celebration + 1 }),
        })
        if (complete) useStoryStore.getState().finish(`build:${partInStory(flower.id)}`, heartsFor(slips, flower.pieces.length))
      },

      refuse: (number) => {
        play('refuse')
        set({ ...HANDS_FREE, notice: notice('Nothing for that one to hold on to yet', number) })
      },

      askPip: () => {
        const { flower, placed, held, slips, hint } = get()
        const bag = currentBag(flower, placed)
        if (!bag || hint) return hint
        const { loose } = rulesFor(flower)
        const inHand = held === null ? [] : openSpots(flower, placed, held, loose)
        // Whatever is in hand if it has a place; otherwise the next thing that does.
        const spot =
          inHand[0] ??
          piecesLeft(flower, placed, bag).find((piece) =>
            openSpots(flower, placed, blockOf(flower, piece).number, loose).some(({ id }) => id === piece.id),
          )
        if (!spot) return null
        const turned = Math.abs(Math.sin(spot.rotation[1])) > 0.7
        set({ hint: spot, slips: slips + 1, turned, ...(inHand[0] ? {} : HANDS_FREE), trying: null })
        return spot
      },

      tell: (text) => set({ notice: notice(text) }),

      forget: () => set({ ...AT_REST, ...EMPTY, shelf: {}, flower: FIRST_GUIDE, openedBag: 0, turned: false }),

      undo: () => {
        const { placed, cleared } = get()
        if (placed.length > 0) set({ ...AT_REST, cleared: null, placed: placed.slice(0, -1) })
        else if (cleared) set({ ...AT_REST, cleared: null, placed: cleared })
        else return
        play('lift')
      },

      startOver: () => {
        const { placed } = get()
        if (placed.length === 0) return
        play('lift')
        set({ ...AT_REST, openedBag: 0, placed: [], cleared: placed, slips: 0, notice: notice('Taken apart. Undo puts it back') })
      },
    }),
    {
      name: keyFor('brick-flower'),
      partialize: ({ flower, placed, cleared, slips, shelf }) => ({
        current: flower.id,
        builds: { ...shelf, [flower.id]: { placed, cleared, slips } },
      }),
      merge: (saved, state) => ({ ...state, ...load(saved) }),
    },
  ),
)

/** Every build as it stands, by id. */
export function allBuilds(): Record<string, Build> {
  const { flower, shelf, placed, cleared, slips } = useBuildStore.getState()
  return { ...shelf, [flower.id]: { placed, cleared, slips } }
}

/** After this many wrong places in a row, the right ones light up. */
export const HELP_AFTER = 2

/** How far out a block put on by somebody else starts its move into place. */
const THEIRS_FROM = 4

/**
 * Takes in a build somebody else has been working on too. On the table their blocks click
 * into place by themselves; whatever is in hand stays there if it is still needed.
 */
export function takeInBuild(model: FlowerModel, { placed: theirs, slips }: { placed: readonly string[]; slips: number }) {
  const { flower, shelf, held, trying, hint, celebration } = useBuildStore.getState()
  const { placed: before, cleared } = allBuilds()[model.id] ?? EMPTY
  // Known blocks first, in their own order, so that undo still takes off the newest.
  const placed = restore(model, [...before.filter((id) => theirs.includes(id)), ...theirs])
  const added = placed.filter((id) => !before.includes(id))
  const build: Build = {
    placed,
    slips,
    // Whoever takes it apart, either of them can bring it back.
    cleared: placed.length === 0 && before.length > 0 ? before : added.length > 0 ? null : cleared,
  }
  if (flower.id !== model.id) return useBuildStore.setState({ shelf: { ...shelf, [model.id]: build } })

  const watching = useViewStore.getState().screen === 'build'
  const complete = placed.length === model.pieces.length && before.length < placed.length
  const newest = added.at(-1)
  const piece = model.pieces.find(({ id }) => id === newest)
  const from = piece ? clearance(piece, placedPieces(model, placed), THEIRS_FROM) : 0
  if (watching && piece) sound(model, piece, placed.length, travelTime(from) * LANDING)
  if (watching && complete) ending(model, travelTime(from) * LANDING)
  useBuildStore.setState({
    ...build,
    ...(watching && newest && { arrival: { id: newest, from }, misses: 0 }),
    ...(watching && complete && { celebration: celebration + 1 }),
    ...(held !== null && blocksLeft(model, placed, held) === 0 && { ...HANDS_FREE, notice: complete ? null : notice('Somebody quicker just used that one', null) }),
    ...(trying && added.includes(trying.piece.id) && { trying: null }),
    ...(hint && added.includes(hint.id) && { hint: null }),
  })
}

// A tune belongs to the table it was built on.
useViewStore.subscribe((now, old) => {
  if (old.screen === 'build' && now.screen !== 'build') hushTune()
})

/** Reads a save, trusting none of it: builds may have changed since it was written. */
function load(saved: unknown): Pick<BuildState, 'flower' | 'shelf' | keyof Build> {
  const { current, builds } = (saved ?? {}) as { current?: string; builds?: Record<string, Partial<Build> | undefined> }
  const shelf: Record<string, Build> = {}
  for (const model of EVERYTHING) {
    const build = builds?.[model.id]
    const cleared = restore(model, build?.cleared)
    shelf[model.id] = {
      placed: restore(model, build?.placed),
      cleared: cleared.length > 0 ? cleared : null,
      slips: Number(build?.slips) || 0,
    }
  }
  const flower = EVERYTHING.find(({ id }) => id === current) ?? FIRST_GUIDE
  return { flower, shelf, ...shelf[flower.id]! }
}

export const useFlower = () => useBuildStore((state) => state.flower)

/** The bag being built from, or null at the end; and whether it has been opened. */
export function useBag(): { bag: Bag | null; open: boolean } {
  const flower = useFlower()
  const placed = useBuildStore((state) => state.placed)
  const openedBag = useBuildStore((state) => state.openedBag)
  return useMemo(() => {
    const bag = currentBag(flower, placed)
    if (!bag) return { bag, open: false }
    const started = piecesLeft(flower, placed, bag).length < piecesLeft(flower, [], bag).length
    return { bag, open: started || openedBag >= bag.number }
  }, [flower, placed, openedBag])
}

export const useStep = () => useBuildStore((state) => currentStep(state.flower, state.placed))

/** In studs. A fingertip on a phone covers about this much, so nobody can be asked for better. */
const KIND = 2.1

/** Everywhere the block in hand could click on, right or wrong. */
export function usePlaces(): readonly Place[] {
  const flower = useFlower()
  const placed = useBuildStore((state) => state.placed)
  const held = useBuildStore((state) => state.held)
  const turned = useBuildStore((state) => state.turned)
  return useMemo(() => {
    if (held === null) return []
    const { guided, loose } = rulesFor(flower)
    if (guided) return openSpots(flower, placed, held, loose).map((piece) => ({ piece, right: true }))
    return placesFor(flower, placed, held, { turned, loose, kind: KIND })
  }, [flower, placed, held, turned])
}
