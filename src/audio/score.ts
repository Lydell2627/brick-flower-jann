/*
 * The music: a small music box over soft, slow chords, written as it goes along so that it
 * never quite repeats. It is in C, like every chime in the game, so the two always agree.
 */

/** Where the garden is in the story, or `table` while something is being built or solved. */
export type Scene = 'grey' | 'golden' | 'dusk' | 'table'

interface Style {
  /** Seconds to a bar. */
  bar: number
  /** Notes of each chord, in half steps from middle C. The first is the bass. */
  chords: readonly (readonly number[])[]
  /** How often the music box plays, from 0 to 1. */
  busy: number
  /** Half steps the music box is moved by: whole octaves, to stay in tune. */
  lift: number
}

const [C, D, E, F, G, A, B] = [0, 2, 4, 5, 7, 9, 11]
const STYLES: Record<Scene, Style> = {
  // Bare and slow: the garden has forgotten most of the tune.
  grey: { bar: 6.4, busy: 0.2, lift: 0, chords: [[A - 24, E, G, C + 12], [F - 24, C, E, A], [C - 12, E, G, D + 12], [E - 24, B - 12, D, G]] },
  // All of it back, in sunlight.
  golden: { bar: 4.8, busy: 0.46, lift: 0, chords: [[C - 12, E, G, D + 12], [A - 24, E, G, C + 12], [F - 24, C, E, A], [G - 24, D, G, C + 12]] },
  dusk: { bar: 5.6, busy: 0.32, lift: -12, chords: [[F - 24, C, E, A], [E - 24, B - 12, D, G], [D - 12, C, F, A], [C - 12, E, G, B]] },
  // Thin enough to think over.
  table: { bar: 5.6, busy: 0.24, lift: 0, chords: [[C - 12, E, G, D + 12], [F - 24, C, E, A], [A - 24, E, G, C + 12], [F - 24, C, G, A]] },
}

export const barLength = (scene: Scene) => STYLES[scene].bar

/** What the music box may play: C, D, E, G, A and round again. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19]
const STEPS = 8
/** The music box rests for the last few bars of every round, so it stays welcome. */
const ROUND = 20
const REST = 6

const pitch = (halfSteps: number) => 261.63 * 2 ** (halfSteps / 12)

/** A soft room for the notes to ring in. */
export function room(context: BaseAudioContext): ConvolverNode {
  const seconds = 3.2
  const space = context.createConvolver()
  const echo = context.createBuffer(2, context.sampleRate * seconds, context.sampleRate)
  for (let side = 0; side < 2; side++) {
    const samples = echo.getChannelData(side)
    let smooth = 0
    for (let i = 0; i < samples.length; i++) {
      // Rounded off, as curtains would.
      smooth += (Math.random() * 2 - 1 - smooth) * 0.28
      samples[i] = smooth * (1 - i / samples.length) ** 3.2
    }
  }
  space.buffer = echo
  return space
}

/** One note that swells or strikes, rings, and is gone. */
function note(context: BaseAudioContext, out: AudioNode, at: number, tone: number, volume: number, attack: number, length: number, type: OscillatorType = 'sine') {
  const string = context.createOscillator()
  string.type = type
  string.frequency.value = pitch(tone)
  const shape = context.createGain()
  shape.gain.setValueAtTime(0, at)
  shape.gain.linearRampToValueAtTime(volume, at + attack)
  shape.gain.setTargetAtTime(0, at + attack, (length - attack) / 4)
  string.connect(shape).connect(out)
  string.start(at)
  string.stop(at + length * 1.4)
}

/** Where the tune has got to. */
export interface Tune {
  bar: number
  /** The last note played, as a place in `SCALE`. */
  place: number
}

/** Plays one bar at `at`, and moves the tune on. */
export function playBar(context: BaseAudioContext, out: AudioNode, scene: Scene, tune: Tune, at: number, random = Math.random) {
  const { bar, chords, busy, lift } = STYLES[scene]
  const [bass, ...chord] = chords[tune.bar % chords.length]!

  // The chord breathes in under the bar, and overlaps the next.
  note(context, out, at, bass!, 0.1, bar * 0.22, bar * 1.25)
  chord.forEach((tone, i) => {
    note(context, out, at + i * 0.07, tone, 0.034, bar * 0.34, bar * 1.2, 'triangle')
    note(context, out, at + i * 0.07, tone + 0.06, 0.02, bar * 0.4, bar * 1.2)
  })

  const resting = tune.bar % ROUND >= ROUND - REST
  if (!resting) {
    for (let step = 0; step < STEPS; step++) {
      // Leans on the first and the middle of the bar, and leaves the last beat empty.
      const weight = step === 0 ? 1.5 : step === 4 ? 1.25 : step === STEPS - 1 ? 0.2 : 1
      if (random() > busy * weight) continue
      // Mostly to a neighbour, sometimes a leap, and always back towards the middle.
      const drift = tune.place > 6 ? -1 : tune.place < 2 ? 1 : random() < 0.5 ? -1 : 1
      tune.place = Math.min(SCALE.length - 1, Math.max(0, tune.place + drift * (random() < 0.22 ? 2 : 1)))
      const when = at + (step / STEPS) * bar + random() * 0.03
      const tone = SCALE[tune.place]! + 12 + lift
      const loud = 0.055 + random() * 0.03
      note(context, out, when, tone, loud, 0.006, 2.6)
      // The bright edge of a tine being plucked.
      note(context, out, when, tone + 19, loud * 0.16, 0.003, 0.7)
    }
  }
  tune.bar++
}
