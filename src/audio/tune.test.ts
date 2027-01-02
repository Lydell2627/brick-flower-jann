import { expect, it } from 'vitest'
import { EVERYTHING } from '../models'
import { BEATS, tuneOf } from './tune'

it('gives every build a tune of its own, in tune with everything else', () => {
  const heard = EVERYTHING.map(({ id }) => tuneOf(id).notes.join())
  expect(new Set(heard).size).toBe(EVERYTHING.length)
  for (const { id } of EVERYTHING) {
    const { notes, chords } = tuneOf(id)
    expect(notes.length).toBe(chords.length * BEATS)
    for (const note of notes) expect([0, 2, 4, 7, 9]).toContain(note % 12)
    // It goes somewhere, and comes home.
    expect(new Set(notes).size).toBeGreaterThan(3)
    expect(notes.at(-1)).toBe(12)
  }
})
