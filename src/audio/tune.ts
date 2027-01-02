import { seeded } from '../models/pile'

/*
 * Every build has a tune of its own. Each block that clicks on plays the next note of it, and
 * when the last one is on, the whole thing plays from the top. It is worked out from the
 * build's name, so it is the same for both of them and on every device.
 */

/** What a tune may use, in half steps from middle C: no two of these ever clash. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
/** Notes to a bar, and bars to a tune. */
export const BEATS = 4
const BARS = 8

/** The chord under each bar: its bass, and the notes of the scale that sit well on it. */
const CHORDS = [
  { bass: -12, rest: [4, 7], home: [0, 4, 7, 12, 16, 19, 24] },
  { bass: -15, rest: [0, 4], home: [0, 4, 9, 12, 16, 21, 24] },
  { bass: -19, rest: [0, 9], home: [0, 9, 12, 21, 24] },
  { bass: -17, rest: [2, 7], home: [2, 7, 14, 19] },
] as const
const PLAN = [0, 1, 2, 3, 0, 1, 3, 0] as const

export interface Tune {
  /** In half steps from middle C. */
  notes: readonly number[]
  chords: readonly { bass: number; rest: readonly number[] }[]
}

const tunes = new Map<string, Tune>()

export function tuneOf(id: string): Tune {
  let tune = tunes.get(id)
  if (!tune) {
    const random = seeded(`tune of ${id}`)
    // Two bars that people will remember, which most of the rest comes back to.
    const steps = Array.from({ length: BEATS * 2 }, () => (random() < 0.5 ? -1 : 1) * (random() < 0.25 ? 2 : random() < 0.14 ? 0 : 1))
    const start = 3 + Math.floor(random() * 3)
    const notes: number[] = []
    for (let bar = 0; bar < BARS; bar++) {
      const chord = CHORDS[PLAN[bar]!]!
      // The third pair of bars wanders off higher, so that coming home is a pleasure.
      const lift = bar === 4 || bar === 5 ? 2 : 0
      let place = start + lift
      for (let beat = 0; beat < BEATS; beat++) {
        const at = (bar % 2) * BEATS + beat
        if (bar % 2 === 1 && beat === 0) for (const step of steps.slice(0, BEATS)) place += step
        else if (beat > 0) place += steps[at]! * (lift ? -1 : 1)
        place = Math.max(0, Math.min(SCALE.length - 1, place))
        let tone = SCALE[place]!
        if (beat === 0) tone = nearest(chord.home, tone)
        notes.push(tone)
      }
    }
    // And it ends where every tune wants to.
    notes[notes.length - 2] = 7
    notes[notes.length - 1] = 12
    tune = { notes, chords: PLAN.map((chord) => CHORDS[chord]!) }
    tunes.set(id, tune)
  }
  return tune
}

const nearest = (notes: readonly number[], to: number) => notes.reduce((best, one) => (Math.abs(one - to) < Math.abs(best - to) ? one : best))
