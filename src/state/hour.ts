import { CHAPTERS } from '../story/chapters'
import { nextTask, type Hearts } from './storyStore'

/** What time it is in the garden: grey until the sundial, then a day, an evening, a night and a last bright morning. */
export type Hour = 'grey' | 'golden' | 'dusk' | 'night' | 'dawn'

const EVENING = CHAPTERS.findIndex(({ title }) => title === 'The lanterns')

export function hourOf(done: Readonly<Record<string, Hearts>>, sunBack = !!done['build:sundial']): Hour {
  if (!sunBack) return 'grey'
  const next = nextTask(done)
  const chapter = next ? CHAPTERS.findIndex(({ tasks }) => tasks.includes(next)) : CHAPTERS.length
  return chapter >= EVENING && !done['build:grand-bouquet'] ? 'dusk' : 'golden'
}
