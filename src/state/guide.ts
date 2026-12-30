import { FIRST_GUIDE, GUIDE, GUIDES, isGuide, modelOf } from '../models'
import type { FlowerModel } from '../models/types'
import { isNamesake, told, type Kind, type Line } from '../story/line'
import { personal } from '../story/personal'
import { useStoryStore } from './storyStore'

/*
 * Who the guide is. It is chosen once, for everybody, and kept with the puzzles so that it
 * is shared and forgotten along with them.
 */

const KEPT = 'guide'

interface Choice {
  /** Id of one of `GUIDES`. */
  as: string
  /** Name of whoever chose. */
  by: string
}

function choiceIn(work: Readonly<Record<string, unknown>>): Choice | null {
  const kept = work[KEPT] as Partial<Choice> | undefined
  return kept && isGuide(String(kept.as)) ? { as: String(kept.as), by: String(kept.by ?? '') } : null
}

const guideIn = (work: Readonly<Record<string, unknown>>): FlowerModel => modelOf(choiceIn(work)?.as) ?? FIRST_GUIDE

export const useGuide = () => useStoryStore((state) => guideIn(state.work))
export const guideNow = () => guideIn(useStoryStore.getState().work)
export const kindOf = (guide: FlowerModel) => guide.id as Kind

/** Says a line in the voice of whoever the guide is. */
export const say = (line: Line) => told(line, kindOf(guideNow()))

/** What a build in the story really is: the guide can be any of several. */
export const modelInStory = (part: string, guide: FlowerModel): FlowerModel => (part === GUIDE ? guide : modelOf(part)!)

export const choose = (as: FlowerModel) => useStoryStore.getState().keep(KEPT, { as: as.id, by: personal.name })

/** Who has chosen for now, but shouldn't have the last word: the guide's own namesake. */
export const useStandIn = () => useStoryStore((state) => (isNamesake(choiceIn(state.work)?.by ?? '') ? guideIn(state.work) : null))

/** Whether the person playing still has to say who the guide is. */
export const useMustChoose = () =>
  useStoryStore((state) => {
    const choice = choiceIn(state.work)
    return !choice || (isNamesake(choice.by) && !isNamesake(personal.name))
  })

export { GUIDES }
