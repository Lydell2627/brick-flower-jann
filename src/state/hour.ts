import { CHAPTERS, chapterOf } from '../story/chapters'
import type { Hour } from '../story/types'
import { nextTask, type Hearts } from './storyStore'

/** What time it is in the garden: grey until the sundial, then a day, an evening, a night and a last bright morning. */
export type { Hour }

export function hourOf(done: Readonly<Record<string, Hearts>>, sunBack = !!done['build:sundial']): Hour {
  if (!sunBack) return 'grey'
  const next = nextTask(done)
  if (!next || done['build:grand-bouquet']) return 'golden'
  return CHAPTERS[chapterOf(next)]!.hour ?? 'golden'
}
