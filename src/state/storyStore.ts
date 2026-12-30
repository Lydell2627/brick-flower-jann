import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { remembered } from '../garden/growth'
import { CHAPTERS, TASKS } from '../story/chapters'
import type { PuzzleName, Task } from '../story/types'

/** Marks out of three, for how cleanly something was done. */
export type Petals = 1 | 2 | 3

interface StoryState {
  /** Petals won for each finished task, by its id. */
  done: Readonly<Record<string, Petals>>
  /** Chapter titles already read, and parts of the garden already seen coming back. */
  seen: readonly string[]
  /** Half-finished puzzles, so nothing is lost by closing the page. */
  work: Readonly<Record<string, unknown>>
  /** The puzzle on screen. */
  open: PuzzleName | null
  finish: (id: string, petals?: Petals) => void
  see: (features: readonly string[]) => void
  keep: (puzzle: string, work: unknown) => void
  openPuzzle: (puzzle: PuzzleName | null) => void
  startAgain: () => void
}

/** `?story=all` or `?chapter=3` in the address jumps ahead, for checking. Nothing is saved. */
const search = new URLSearchParams(window.location.search)
const upTo = search.get('story') === 'all' ? CHAPTERS.length : Number(search.get('chapter') ?? 0)
const JUMP = upTo > 0
const skipped = Object.fromEntries(
  CHAPTERS.slice(0, upTo).flatMap(({ tasks }) => tasks.map(({ id }) => [id, 3 as const])),
)

const NEW = { done: {}, seen: [], work: {}, open: null }

export const useStoryStore = create<StoryState>()(
  persist(
    (set) => ({
      ...NEW,
      finish: (id, petals = 3) =>
        set(({ done }) => ({ done: { ...done, [id]: Math.max(done[id] ?? 1, petals) as Petals } })),
      see: (features) => set(({ seen }) => ({ seen: [...new Set([...seen, ...features])] })),
      keep: (puzzle, work) => set((state) => ({ work: { ...state.work, [puzzle]: work } })),
      openPuzzle: (open) => set({ open }),
      startAgain: () => set(NEW),
    }),
    {
      name: JUMP ? 'brick-flower:checking' : 'brick-flower:story',
      partialize: ({ done, seen, work }) => (JUMP ? {} : { done, seen, work }),
      merge: (saved, state) => ({ ...state, ...(JUMP
          ? { done: skipped, seen: [...remembered(skipped), ...CHAPTERS.slice(0, upTo).map((_, i) => `chapter:${i}`)] }
          : (saved as object)) }),
    },
  ),
)

/** What comes next, or null once the whole story is told. */
export const nextTask = (done: Readonly<Record<string, Petals>>): Task | null => TASKS.find(({ id }) => !done[id]) ?? null

export const useNextTask = () => useStoryStore((state) => nextTask(state.done))
export const useIsDone = (id: string) => useStoryStore((state) => !!state.done[id])

/** Petals so far, and how many there are to win. Scenes don't count. */
export function petalCount(done: Readonly<Record<string, Petals>>) {
  const counted = TASKS.filter(({ kind }) => kind !== 'scene')
  return { won: counted.reduce((sum, { id }) => sum + (done[id] ?? 0), 0), all: counted.length * 3 }
}
