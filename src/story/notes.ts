import { CHAPTERS, isPast } from './chapters'
import { personal } from './personal'

/** What `seen` holds once a hidden note has been found. */
export const noteKey = (note: number) => `note:${note}`

/** The first note she hasn't found among the chapters she has finished, or null. */
export function nextNote(done: Readonly<Record<string, number>>, seen: readonly string[]): number | null {
  for (let note = 0; note < personal.notes.length; note++) {
    const chapter = CHAPTERS[Math.min(note + 1, CHAPTERS.length - 1)]!
    if (!chapter.tasks.every((task) => isPast(task, done))) return null
    if (!seen.includes(noteKey(note))) return note
  }
  return null
}
