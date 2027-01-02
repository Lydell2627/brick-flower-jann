/*
 * The music: a small music box over warm strings, written as it goes along so that it never
 * quite repeats. Every few bars it makes up a short tune and then plays with that, which is
 * what makes it music rather than notes. It is in C, like every chime in the game, so the
 * two always agree.
 */

/** Where the garden is in the story, or `table` while something is being built or solved. */
export type Scene = 'grey' | 'golden' | 'dusk' | 'night' | 'dawn' | 'table'

interface Style {
  /** Seconds to a bar. */
  bar: number
  /** Notes of each chord, in half steps from middle C. The first is the bass. */
  chords: readonly (readonly number[])[]
  /** How often the music box plays, from 0 to 1. */
  busy: number
  /** Half steps the music box is moved by: whole octaves, to stay in tune. */
  lift: number
  /** How much there is of a harp running up through each chord, and of a flute that answers. */
  harp: number
  flute: number
}

const [C, D, E, F, G, A, B] = [0, 2, 4, 5, 7, 9, 11]
const STYLES: Record<Scene, Style> = {
  // Bare and slow: the garden has forgotten most of the tune.
  grey: { bar: 6.4, busy: 0.24, lift: 0, harp: 0, flute: 0, chords: [[A - 24, E, G, C + 12], [F - 24, C, E, A], [C - 12, E, G, D + 12], [E - 24, B - 12, D, G]] },
  // All of it back, in sunlight.
  golden: { bar: 4.8, busy: 0.62, lift: 0, harp: 0.7, flute: 0.8, chords: [[C - 12, E, G, D + 12], [A - 24, E, G, C + 12], [F - 24, C, E, A], [G - 24, D, G, C + 12]] },
  dusk: { bar: 5.6, busy: 0.46, lift: -12, harp: 0.3, flute: 0.5, chords: [[F - 24, C, E, A], [E - 24, B - 12, D, G], [D - 12, C, F, A], [C - 12, E, G, B]] },
  // Wide apart and very quiet, with room for the crickets.
  night: { bar: 7, busy: 0.34, lift: 0, harp: 0.16, flute: 0.35, chords: [[A - 24, C, E, B], [F - 24, C, G, A], [C - 24, G - 12, E, B], [G - 24, D, A, B]] },
  // Each chord a little brighter than the one before it.
  dawn: { bar: 5.2, busy: 0.52, lift: 0, harp: 0.9, flute: 1, chords: [[F - 24, C, E, A], [G - 24, D, G, B], [A - 24, C, E, G], [C - 12, E, G, D + 12]] },
  // Thin enough to think over.
  table: { bar: 5.6, busy: 0.3, lift: 0, harp: 0, flute: 0, chords: [[C - 12, E, G, D + 12], [F - 24, C, E, A], [A - 24, E, G, C + 12], [F - 24, C, G, A]] },
}

export const barLength = (scene: Scene) => STYLES[scene].bar

/** What the music box may play: C, D, E, G, A and round again. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19]
const STEPS = 8
/** The music box rests for the last few bars of every round, so it stays welcome. */
const ROUND = 20
const REST = 6
/** Bars that are made out of one idea. */
const PHRASE = 4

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

/** A held note on warm strings: two a hair apart, which is what makes them sound like many. */
function strings(context: BaseAudioContext, out: AudioNode, at: number, tone: number, volume: number, bar: number) {
  for (const apart of [-0.055, 0.055]) {
    const bow = context.createOscillator()
    bow.type = 'sawtooth'
    bow.frequency.value = pitch(tone + apart)
    const soft = context.createBiquadFilter()
    soft.type = 'lowpass'
    soft.frequency.setValueAtTime(380, at)
    soft.frequency.linearRampToValueAtTime(900, at + bar * 0.5)
    soft.frequency.linearRampToValueAtTime(420, at + bar * 1.2)
    const shape = context.createGain()
    shape.gain.setValueAtTime(0, at)
    shape.gain.linearRampToValueAtTime(volume, at + bar * 0.36)
    shape.gain.setTargetAtTime(0, at + bar * 0.8, bar * 0.16)
    bow.connect(soft).connect(shape).connect(out)
    bow.start(at)
    bow.stop(at + bar * 1.6)
  }
}

/** A breathy flute, far away, with a slow waver that only comes in once the note is settled. */
function flute(context: BaseAudioContext, out: AudioNode, at: number, tone: number, volume: number, length: number) {
  const breath = context.createOscillator()
  breath.type = 'triangle'
  breath.frequency.value = pitch(tone)
  const waver = context.createOscillator()
  waver.frequency.value = 4.6
  const depth = context.createGain()
  depth.gain.setValueAtTime(0, at)
  depth.gain.linearRampToValueAtTime(pitch(tone) * 0.0065, at + length * 0.7)
  waver.connect(depth).connect(breath.frequency)
  const shape = context.createGain()
  shape.gain.setValueAtTime(0, at)
  shape.gain.linearRampToValueAtTime(volume, at + 0.14)
  shape.gain.setTargetAtTime(0, at + length * 0.75, length * 0.16)
  breath.connect(shape).connect(out)
  for (const one of [breath, waver]) {
    one.start(at)
    one.stop(at + length * 1.9)
  }
}

/** Where the tune has got to. */
export interface Tune {
  bar: number
  /** The last note played, as a place in `SCALE`. */
  place: number
  /** The idea being played with: for each step of two bars, a place in `SCALE`, or nothing. */
  idea?: readonly (number | null)[]
}

/** Makes up two bars worth remembering. */
function think(tune: Tune, busy: number, random: () => number): (number | null)[] {
  return Array.from({ length: STEPS * 2 }, (_, step) => {
    const inBar = step % STEPS
    // Leans on the first and the middle of the bar, and leaves the last beat empty.
    const weight = inBar === 0 ? 1.7 : inBar === 4 ? 1.35 : inBar === STEPS - 1 ? 0.15 : inBar % 2 ? 0.7 : 1
    if (random() > busy * weight) return null
    // Mostly to a neighbour, sometimes a leap, and always back towards the middle.
    const drift = tune.place > 6 ? -1 : tune.place < 2 ? 1 : random() < 0.5 ? -1 : 1
    tune.place = Math.min(SCALE.length - 1, Math.max(0, tune.place + drift * (random() < 0.22 ? 2 : 1)))
    return tune.place
  })
}

/** Plays one bar at `at`, and moves the tune on. */
export function playBar(context: BaseAudioContext, out: AudioNode, scene: Scene, tune: Tune, at: number, random = Math.random) {
  const { bar, chords, busy, lift, harp, flute: answers } = STYLES[scene]
  const [bass, ...chord] = chords[tune.bar % chords.length]!
  const beat = bar / STEPS

  // The chord breathes in under the bar, and overlaps the next.
  note(context, out, at, bass!, 0.1, bar * 0.22, bar * 1.25)
  chord.forEach((tone, i) => strings(context, out, at + i * 0.07, tone, 0.0105, bar))

  // A harp, one note after another up through the chord, a little different every time.
  if (harp > 0) {
    const run = [bass! + 12, ...chord, chord[0]! + 12, chord[1]! + 12]
    run.forEach((tone, i) => {
      if (random() < 0.24 || random() > 0.4 + harp) return
      const when = at + i * beat * 0.5 + random() * 0.02
      note(context, out, when, tone, 0.02 * harp * (1 - i * 0.06), 0.008, 1.9, 'triangle')
    })
  }

  const inRound = tune.bar % ROUND
  const resting = inRound >= ROUND - REST
  const inPhrase = tune.bar % PHRASE
  if (inPhrase === 0 || !tune.idea) tune.idea = think(tune, busy, random)
  const near = (tone: number) => {
    const homes = chord.flatMap((one) => [one - 12, one, one + 12]).filter((one) => SCALE.includes(((one % 12) + 12) % 12))
    return homes.reduce((best, one) => (Math.abs(one - tone) < Math.abs(best - tone) ? one : best), homes[0] ?? tone)
  }
  if (!resting) {
    const from = (inPhrase % 2) * STEPS
    tune.idea.slice(from, from + STEPS).forEach((place, step) => {
      // The second time round a few notes are left out, and the last bar comes to rest early.
      if (place === null || (inPhrase === 2 && random() < 0.2) || (inPhrase === 3 && step > 4)) return
      const when = at + step * beat + random() * 0.025
      const plain = SCALE[place]!
      const tone = (step === 0 ? near(plain) : plain) + 12 + lift
      const loud = (step === 0 ? 0.072 : 0.052) + random() * 0.022
      note(context, out, when, tone, loud, 0.006, 2.8)
      // The bright edge of a tine being plucked, and the metal it is made of.
      note(context, out, when, tone + 12, loud * 0.3, 0.004, 1.3)
      note(context, out, when, tone + 27.86, loud * 0.13, 0.002, 0.4)
    })
  } else if (answers > 0 && inRound < ROUND - 1) {
    // While the music box rests, something further off remembers how it went.
    const from = (inPhrase % 2) * STEPS
    let free = 0
    tune.idea.slice(from, from + STEPS).forEach((place, step) => {
      if (place === null || step < free || random() > 0.75) return
      const long = 2 + Math.floor(random() * 2)
      free = step + long
      flute(context, out, at + step * beat, (step === 0 ? near(SCALE[place]!) : SCALE[place]!) + 12, 0.026 * answers, beat * long)
    })
  }
  tune.bar++
}
