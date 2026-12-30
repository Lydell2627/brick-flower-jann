import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { remembered } from '../garden/growth'
import { CHAPTERS, isPast, TASKS } from '../story/chapters'
import { JUMP, keyFor } from '../story/jump'
import type { PuzzleName, Task } from '../story/types'

/** Marks out of three, for how cleanly something was done. */
export type Hearts = 1 | 2 | 3

interface StoryState {
  /** Goes up each time the story is started again, so that everybody follows. */
  life: number
  /** Hearts won for each finished task, by its id. */
  done: Readonly<Record<string, Hearts>>
  /** Chapter titles already read, and parts of the garden already seen coming back. */
  seen: readonly string[]
  /** Half-finished puzzles, so nothing is lost by closing the page. */
  work: Readonly<Record<string, unknown>>
  /** The puzzle on screen. */
  open: PuzzleName | null
  finish: (id: string, hearts?: Hearts) => void
  see: (features: readonly string[]) => void
  keep: (puzzle: string, work: unknown) => void
  openPuzzle: (puzzle: PuzzleName | null) => void
  startAgain: () => void
}

const skipped = Object.fromEntries(
  CHAPTERS.slice(0, JUMP).flatMap(({ tasks }) => tasks.map(({ id }) => [id, 3 as const])),
)

const NEW = { life: 0, done: {}, seen: [], work: {}, open: null }

export const useStoryStore = create<StoryState>()(
  persist(
    (set) => ({
      ...NEW,
      finish: (id, hearts = 3) =>
        set(({ done }) => ({ done: { ...done, [id]: Math.max(done[id] ?? 1, hearts) as Hearts } })),
      see: (features) => set(({ seen }) => ({ seen: [...new Set([...seen, ...features])] })),
      keep: (puzzle, work) => set((state) => ({ work: { ...state.work, [puzzle]: work } })),
      openPuzzle: (open) => set({ open }),
      startAgain: () => set(({ life }) => ({ ...NEW, life: life + 1 })),
    }),
    {
      name: keyFor('brick-flower:story'),
      partialize: ({ life, done, seen, work }) => ({ life, done, seen, work }),
      merge: (saved, state) => ({ ...state, ...(JUMP
          ? { done: skipped, seen: [...remembered(skipped), ...CHAPTERS.slice(0, JUMP).map((_, i) => `chapter:${i}`)] }
          : (saved as object)) }),
    },
  ),
)

/** What comes next, or null once the whole story is told. */
export const nextTask = (done: Readonly<Record<string, Hearts>>): Task | null => TASKS.find((task) => !isPast(task, done)) ?? null

export const useNextTask = () => useStoryStore((state) => nextTask(state.done))
export const useIsDone = (id: string) => useStoryStore((state) => !!state.done[id])

/** Hearts so far, and how many there are to win. Scenes don't count. */
export function heartCount(done: Readonly<Record<string, Hearts>>) {
  const counted = TASKS.filter(({ kind }) => kind !== 'scene')
  return { won: counted.reduce((sum, { id }) => sum + (done[id] ?? 0), 0), all: counted.length * 3 }
}
