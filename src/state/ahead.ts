import { create } from 'zustand'
import { EVERYTHING, isGuide } from '../models'
import type { FlowerModel } from '../models/types'
import { restore } from '../models/progress'
import { buildTask, TASKS } from '../story/chapters'
import { aheadKey, JUMP } from '../story/jump'
import { heartsFor } from '../story/rules'
import { allBuilds, takeInBuild } from './buildStore'
import { useGardenStore } from './gardenStore'
import { useStoryStore } from './storyStore'

/*
 * Links that look ahead (`?chapter=3`) keep a save of their own that nobody else ever sees.
 * Somebody who played there without knowing can bring what they made into the real garden.
 */

interface Ahead {
  /** Everything begun there, finished or not. */
  builds: readonly { model: FlowerModel; placed: readonly string[]; slips: number }[]
  /** Puzzles solved there, with the work that proves it. */
  puzzles: Readonly<Record<string, unknown>>
}

const BUILDS = aheadKey('brick-flower')
const STORY = aheadKey('brick-flower:story')
/** Where it goes once it has been dealt with. Nothing anybody made is ever thrown away. */
const DEALT_WITH = ':dealt-with'

const stateOf = (key: string): Record<string, any> => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')?.state ?? {}
  } catch {
    return {}
  }
}

function read(): Ahead {
  const { builds } = stateOf(BUILDS)
  const { done, work } = stateOf(STORY)
  return {
    builds: EVERYTHING.filter(({ id }) => !isGuide(id)).flatMap((model) => {
      const placed = restore(model, builds?.[model.id]?.placed)
      return placed.length > 0 ? [{ model, placed, slips: Number(builds[model.id].slips) || 0 }] : []
    }),
    // Chapters that a link skips count as done, but nobody has worked on those.
    puzzles: Object.fromEntries(
      TASKS.flatMap((task) => (task.kind === 'puzzle' && done?.[task.id] && work?.[task.puzzle] ? [[task.puzzle, work[task.puzzle]]] : [])),
    ),
  }
}

const useAhead = create<Ahead>()(() => (JUMP > 0 ? { builds: [], puzzles: {} } : read()))

/** What was finished there and is still missing here. */
export function useLeftBehind(): readonly FlowerModel[] {
  const { builds } = useAhead()
  const done = useStoryStore((state) => state.done)
  return builds.filter(({ model, placed }) => placed.length === model.pieces.length && !done[buildTask(model.id).id]).map(({ model }) => model)
}

/** Puts all of it into the real garden, on top of whatever is there already. */
export function bringAlong() {
  const { builds, puzzles } = useAhead.getState()
  const { finish, keep, done } = useStoryStore.getState()
  for (const { model, placed, slips } of builds) {
    const here = allBuilds()[model.id] ?? { placed: [], slips: 0 }
    const both = [...new Set([...here.placed, ...placed])]
    const all = Math.max(slips, here.slips)
    takeInBuild(model, { placed: both, slips: all })
    if (both.length === model.pieces.length) finish(buildTask(model.id).id, heartsFor(all, both.length))
  }
  for (const [puzzle, work] of Object.entries(puzzles)) {
    if (done[`puzzle:${puzzle}`]) continue
    keep(puzzle, work)
    finish(`puzzle:${puzzle}`, 1)
  }
  settle()
  // All of it is simply there, rather than coming down one thing at a time.
  useGardenStore.getState().visit()
}

export const leaveBehind = () => settle()

function settle() {
  for (const key of [BUILDS, STORY]) {
    const kept = localStorage.getItem(key)
    if (kept) localStorage.setItem(key + DEALT_WITH, kept)
    localStorage.removeItem(key)
  }
  useAhead.setState({ builds: [], puzzles: {} })
}
