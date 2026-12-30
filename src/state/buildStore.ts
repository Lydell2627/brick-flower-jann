import { useMemo } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { play } from '../audio/sounds'
import { FLOWERS } from '../models'
import { blocksLeft, currentBag, currentStep, isNeeded, openSpots, piecesLeft, restore } from '../models/progress'
import type { Bag, FlowerModel } from '../models/types'

export interface Point {
  x: number
  y: number
}

/** One level's build, as saved. */
interface Build {
  /** Ids in the order they went on, so undo can take them off again. */
  placed: readonly string[]
  /** What "start over" took apart, so undo can bring it back. */
  cleared: readonly string[] | null
}

interface Notice {
  /** Changes every time, so the same message can show twice running. */
  key: number
  text: string
  /** Number of the block to shake in the tray, if one was refused. */
  refused: number | null
}

interface BuildState extends Build {
  /** The level being built. */
  flower: FlowerModel
  /** Builds of the other levels, by flower id. */
  shelf: Readonly<Record<string, Build>>
  /** Ids of every level completed at least once, even if since taken apart. */
  finished: readonly string[]
  /** Number of the last bag opened by hand. A bag with blocks already used counts as open too. */
  openedBag: number
  /** Counts completions in this visit; the ending plays while it is above zero. */
  celebration: number
  /** Number of the block in hand. */
  held: number | null
  /** Where on screen the held block follows; null when it was tapped rather than dragged. */
  pointer: Point | null
  /** The newest piece, and how far out it starts its move into place. */
  arrival: { id: string; from: number } | null
  notice: Notice | null
  openLevel: (flower: FlowerModel) => void
  openBag: (number: number) => void
  pickUp: (number: number, pointer?: Point) => void
  movePointer: (pointer: Point) => void
  putDown: () => void
  place: (id: string, from: number, keepHolding?: boolean) => void
  refuse: (number: number) => void
  /** Shows a short message. */
  tell: (text: string) => void
  undo: () => void
  startOver: () => void
}

let noticeKey = 0
const notice = (text: string, refused: number | null = null): Notice => ({ key: ++noticeKey, text, refused })

/** Seconds a piece takes to slide home from `distance` out. It touches down at `LANDING` of that. */
export const travelTime = (distance: number) => 0.24 + distance * 0.07
export const LANDING = 0.7

const EMPTY: Build = { placed: [], cleared: null }
const AT_REST = { held: null, pointer: null, arrival: null, notice: null, celebration: 0 }

export const useBuildStore = create<BuildState>()(
  persist(
    (set, get) => ({
      ...EMPTY,
      ...AT_REST,
      flower: FLOWERS[0]!,
      shelf: {},
      finished: [],
      openedBag: 0,

      openLevel: (next) => {
        const { flower, placed, cleared, shelf } = get()
        if (next === flower) return
        const saved = { ...shelf, [flower.id]: { placed, cleared } }
        set({ ...AT_REST, ...(saved[next.id] ?? EMPTY), shelf: saved, flower: next, openedBag: 0 })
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
        set({ held: number, pointer: pointer ?? null, notice: null })
      },
      movePointer: (pointer) => {
        if (get().held !== null) set({ pointer })
      },
      putDown: () => set({ held: null, pointer: null }),

      place: (id, from, keepHolding = false) => {
        const { flower, placed, held, finished, celebration } = get()
        if (held === null || !openSpots(flower, placed, held).some((spot) => spot.id === id)) return
        const next = [...placed, id]
        const step = currentStep(flower, next)
        const again = keepHolding && openSpots(flower, next, held).length > 0

        const landing = travelTime(from) * LANDING
        play('click', landing)
        const complete = step === flower.steps.length
        if (complete) play('finish', landing + 0.35)
        else if (step > currentStep(flower, placed)) play('step', landing + 0.12)

        set({
          placed: next,
          cleared: null,
          arrival: { id, from },
          notice: null,
          ...(again ? {} : { held: null, pointer: null }),
          ...(complete && {
            celebration: celebration + 1,
            finished: [...new Set([...finished, flower.id])],
          }),
        })
      },

      refuse: (number) => {
        const { flower, placed } = get()
        play('refuse')
        const text = isNeeded(flower, placed, number)
          ? 'That one goes on later in this step'
          : 'Not that one yet. Look at the step again'
        set({ held: null, pointer: null, notice: notice(text, number) })
      },
      tell: (text) => set({ notice: notice(text) }),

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
        set({ ...AT_REST, openedBag: 0, placed: [], cleared: placed, notice: notice('Taken apart. Undo puts it back') })
      },
    }),
    {
      name: 'brick-flower',
      partialize: ({ flower, placed, cleared, shelf, finished }) => ({
        current: flower.id,
        builds: { ...shelf, [flower.id]: { placed, cleared } },
        finished,
      }),
      merge: (saved, state) => ({ ...state, ...load(saved) }),
    },
  ),
)

/** Reads a save, trusting none of it: levels may have changed since it was written. */
function load(saved: unknown): Pick<BuildState, 'flower' | 'shelf' | 'finished' | 'placed' | 'cleared'> {
  const { current, builds, finished } = (saved ?? {}) as {
    current?: string
    builds?: Record<string, Partial<Build> | undefined>
    finished?: unknown
  }
  const shelf: Record<string, Build> = {}
  const done: string[] = []
  for (const flower of FLOWERS) {
    const build = builds?.[flower.id] ?? loadFirstVersion(flower)
    const placed = restore(flower, build?.placed)
    const cleared = restore(flower, build?.cleared)
    shelf[flower.id] = { placed, cleared: cleared.length > 0 ? cleared : null }
    const known = Array.isArray(finished) && finished.includes(flower.id)
    if (known || placed.length === flower.pieces.length) done.push(flower.id)
  }
  const flower = FLOWERS.find(({ id }) => id === current) ?? FLOWERS[0]!
  return { flower, shelf, finished: done, ...shelf[flower.id]! }
}

/** Before there were levels, each flower was saved under its own key. */
function loadFirstVersion(flower: FlowerModel): Partial<Build> | undefined {
  try {
    return JSON.parse(localStorage.getItem(`brick-flower:${flower.id}`) ?? 'null')?.state
  } catch {
    return undefined
  }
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

/** Where the block in hand can go right now. */
export function useOpenSpots() {
  const flower = useFlower()
  const placed = useBuildStore((state) => state.placed)
  const held = useBuildStore((state) => state.held)
  return useMemo(() => (held === null ? [] : openSpots(flower, placed, held)), [flower, placed, held])
}

/** Opens every level, for checking them: add `?levels=all` to the address. */
const ALL_OPEN = new URLSearchParams(window.location.search).get('levels') === 'all'

export interface LevelStatus {
  flower: FlowerModel
  placed: number
  finished: boolean
  /** Open once the level before it is finished, or if this one or a later one was already started. */
  open: boolean
}

export function useLevels(): LevelStatus[] {
  const { flower: current, placed, shelf, finished } = useBuildStore()
  const countOf = (flower: FlowerModel) =>
    flower === current ? placed.length : (shelf[flower.id]?.placed.length ?? 0)
  // New levels slot in between old ones, and must not shut out someone already past them.
  const furthest = FLOWERS.findLastIndex((flower) => finished.includes(flower.id) || countOf(flower) > 0)
  return FLOWERS.map((flower, i) => ({
    flower,
    placed: countOf(flower),
    finished: finished.includes(flower.id),
    open: ALL_OPEN || i <= Math.max(furthest, 0) || finished.includes(FLOWERS[i - 1]!.id),
  }))
}
