import { createHash, timingSafeEqual } from 'node:crypto'
import type { Personal } from '../story/personal'

/*
 * Everything private about this garden lives in environment variables on the server:
 *
 * GARDEN_KEY    the end of the garden's own link, after the #. Whoever has it may come in.
 * STORY_GUIDE, STORY_FROM, STORY_SECRET, STORY_LETTER, STORY_NOTES (one note to a line)
 */

const read = (name: string) => process.env[name]?.trim() ?? ''

/** Short keys could be guessed. */
const SHORTEST = 16

/** Whether the garden is shared at all. Until it is, everything stays on each device. */
export function isShared(): boolean {
  const key = read('GARDEN_KEY')
  if (key && key.length < SHORTEST) throw new Error(`GARDEN_KEY needs ${SHORTEST} characters or more`)
  return key !== ''
}

const digest = (text: string) => createHash('sha256').update(text).digest()

export function mayEnter(key: string | null): boolean {
  return isShared() && timingSafeEqual(digest(key ?? ''), digest(read('GARDEN_KEY')))
}

/** What has been written for the story. Anything missing keeps the story's own words. */
export function personalWords(): Partial<Personal> {
  const words = {
    guide: read('STORY_GUIDE'),
    from: read('STORY_FROM'),
    secret: read('STORY_SECRET'),
    letter: read('STORY_LETTER').replaceAll('\\n', '\n'),
  }
  const notes = read('STORY_NOTES')
    .replaceAll('\\n', '\n')
    .split('\n')
    .map((note) => note.trim())
    .filter(Boolean)
  return {
    ...Object.fromEntries(Object.entries(words).filter(([, text]) => text)),
    ...(notes.length > 0 && { notes }),
  }
}
