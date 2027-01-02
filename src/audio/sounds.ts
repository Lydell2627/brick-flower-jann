import { useSoundStore } from '../state/soundStore'
import { room } from './score'
import { BEATS, tuneOf } from './tune'

/*
 * Every sound is made here from oscillators and noise, so there are no files to load.
 */

let context: AudioContext | undefined
let output: AudioNode
/** A soft room that anything musical rings in. */
let hall: AudioNode
let noise: AudioBuffer

function start() {
  if (!context) {
    context = new AudioContext()
    const limiter = context.createDynamicsCompressor()
    limiter.connect(context.destination)
    output = limiter
    hall = context.createGain()
    hall.connect(room(context)).connect(limiter)
    noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  }
  // Safari also calls it "interrupted", after a phone call or a locked screen.
  if (context.state !== 'running') void context.resume().catch(() => {})
}

// Phones only allow sound that began with a completed touch, so get ready on any of these.
for (const gesture of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(gesture, start)

// Music from a page nobody is looking at is only a nuisance.
document.addEventListener('visibilitychange', () => {
  if (!context) return
  if (document.hidden) void context.suspend()
  else void context.resume().catch(() => {})
})

/** The running sound system, or null until the first touch has allowed it to start. */
export const audio = () => (context ? { context, output, noise } : null)

/** `echo` is how much of it is heard again from the walls. */
function fade(at: number, volume: number, length: number, echo = 0): GainNode {
  const gain = context!.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  // Such a ramp can't reach zero, and a sound with no volume must not be an error.
  gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), at + 0.003)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  gain.connect(output)
  if (echo > 0) {
    const send = context!.createGain()
    send.gain.value = echo
    gain.connect(send).connect(hall)
  }
  return gain
}

function tone(at: number, pitch: number, volume: number, length: number, type: OscillatorType = 'sine', endPitch = pitch, echo = 0) {
  const oscillator = context!.createOscillator()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(pitch, at)
  oscillator.frequency.exponentialRampToValueAtTime(endPitch, at + length)
  oscillator.connect(fade(at, volume, length, echo))
  oscillator.start(at)
  oscillator.stop(at + length)
}

/** Half steps from middle C, as a frequency. */
const hertz = (halfSteps: number) => 261.63 * 2 ** (halfSteps / 12)

/**
 * A struck metal tongue, as in a music box: a clear note, higher ones that die away sooner,
 * and the small knock of it being struck.
 */
function chime(at: number, pitch: number, volume: number, length: number, out: AudioNode = output, echo = 0.55) {
  for (const [times, loud, lasts] of [[1, 1, 1], [2.003, 0.28, 0.6], [3.98, 0.16, 0.32], [6.27, 0.07, 0.14]] as const) {
    const tongue = context!.createOscillator()
    tongue.frequency.value = pitch * times
    const shape = context!.createGain()
    shape.gain.setValueAtTime(0, at)
    shape.gain.linearRampToValueAtTime(volume * loud, at + 0.004)
    shape.gain.setTargetAtTime(0, at + 0.004, (length * lasts) / 4)
    tongue.connect(shape).connect(out)
    if (echo > 0) {
      const send = context!.createGain()
      send.gain.value = echo
      shape.connect(send).connect(hall)
    }
    tongue.start(at)
    tongue.stop(at + length * lasts * 1.5)
  }
}

function tap(at: number, pitch: number, volume: number, length: number) {
  const source = context!.createBufferSource()
  source.buffer = noise
  const filter = context!.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = pitch
  filter.Q.value = 1.4
  source.connect(filter).connect(fade(at, volume, length))
  source.start(at)
  source.stop(at + length)
}

/** A C major pentatonic run, the same family of notes for every success. */
const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]

/** Hollow plastic knocking together, thinning out towards the end. */
function rattle(at: number, knocks: number, length: number) {
  for (let i = 0; i < knocks; i++) {
    const when = at + length * (i / knocks) ** 1.25 + Math.random() * 0.03
    const loud = 0.1 + Math.random() * 0.24
    tap(when, 1300 + Math.random() * 2600, loud, 0.028 + Math.random() * 0.03)
    if (i % 3 === 0) tone(when, 260 + Math.random() * 240, loud * 0.3, 0.05, 'triangle', 170)
  }
}

const SOUNDS = {
  /** Taking hold of a block. */
  lift: (at: number) => tap(at, 1500, 0.12, 0.04),
  /** Lining up over a spot. */
  tick: (at: number) => tap(at, 3800, 0.1, 0.02),
  /** Studs gripping: a sharp snap, then the knock of hollow plastic. */
  click: (at: number, size: number) => {
    const vary = 0.95 + Math.random() * 0.1
    // Bigger blocks are hollower, so they knock lower and for longer.
    const deep = vary * (1.35 - size * 0.7)
    tap(at, 5600 * vary, 0.34, 0.012)
    tap(at, 2900 * deep, 0.72, 0.028)
    tone(at, 440 * deep, 0.3, 0.07 + size * 0.05, 'triangle', 200 * deep)
    tone(at, 1210 * deep, 0.07, 0.04, 'sine', 1100 * deep)
    tap(at + 0.021, 1650 * deep, 0.42, 0.045 + size * 0.03)
    tone(at + 0.021, 150 * deep, 0.2 * size, 0.1, 'sine', 90 * deep)
  },
  /** Tearing the top off a paper bag. */
  tear: (at: number) => {
    for (let i = 0; i < 16; i++) {
      tap(at + 0.14 + i * 0.017 + Math.random() * 0.008, 2400 + i * 190 + Math.random() * 700, 0.16 + Math.random() * 0.14, 0.03)
    }
  },
  /** A bagful of blocks landing on each other. */
  pour: (at: number) => rattle(at, 26, 0.75),
  /** The pile shaken up. */
  shake: (at: number) => rattle(at, 13, 0.34),
  /** One block pushed through the others. */
  nudge: (at: number) => rattle(at, 2, 0.05),
  /** A block jumping off again. */
  pop: (at: number) => {
    tone(at, 240, 0.3, 0.09, 'triangle', 620)
    tap(at, 1500, 0.4, 0.04)
  },
  /** Pip talking: a few small, round syllables. */
  pip: (at: number) => {
    const syllables = 3 + Math.floor(Math.random() * 3)
    for (let i = 0; i < syllables; i++) {
      const pitch = 520 + Math.random() * 340
      tone(at + i * 0.085, pitch, 0.07, 0.075, 'triangle', pitch * (0.82 + Math.random() * 0.5))
    }
  },
  /** Pip being petted. */
  giggle: (at: number) => {
    for (let i = 0; i < 5; i++) {
      const pitch = 760 + i * 70 + Math.random() * 60
      tone(at + i * 0.07, pitch, 0.075, 0.06, 'triangle', pitch * 1.28)
    }
  },
  /** A page turning. */
  page: (at: number) => {
    for (let i = 0; i < 7; i++) tap(at + i * 0.028, 900 + i * 420, 0.1 + i * 0.012, 0.05)
  },
  /** A question answered. */
  solved: (at: number) =>
    [0, 2, 4, 5, 4, 5].forEach((note, i) => {
      chime(at + i * 0.1, NOTES[note]!, 0.085, i === 5 ? 3.2 : 1.4)
      tone(at + i * 0.1, NOTES[note]! / 2, 0.07, 0.7, 'triangle')
    }),
  refuse: (at: number) => {
    tone(at, 190, 0.2, 0.1, 'triangle', 150)
    tone(at + 0.11, 160, 0.2, 0.14, 'triangle', 120)
  },
  step: (at: number) => [2, 4].forEach((note, i) => chime(at + i * 0.09, NOTES[note]! * 2, 0.05, 1.1)),
  /** A flower settling into the ground, and the turf giving under it. */
  plant: (at: number) => {
    tone(at, 150, 0.5, 0.28, 'sine', 62)
    tap(at, 520, 0.4, 0.16)
    tap(at + 0.03, 1900, 0.12, 0.3)
  },
  /** Hundreds of flowers opening: small bells, climbing and overlapping. */
  blossom: (at: number) => {
    const scale = [...NOTES, ...NOTES.map((note) => note * 2)]
    for (let i = 0; i < 26; i++) {
      const note = scale[Math.min(scale.length - 1, Math.floor((i / 26) * 8 + Math.random() * 4))]!
      const when = at + i * 0.13 + Math.random() * 0.07
      chime(when, note, 0.036 + Math.random() * 0.022, 1.8 + Math.random())
    }
    ;[0, 2, 4].forEach((note) => tone(at + 0.1, NOTES[note]! / 2, 0.05, 4.2))
  },
  /** Light falling through the trees as a flower comes down. */
  descend: (at: number) => {
    for (let i = 0; i < 9; i++) chime(at + i * 0.24, NOTES[5 - (i % 6)]! * (i < 6 ? 2 : 1), 0.026, 2.2)
  },
  /** The last block: a low, glad knock. The build's own tune comes after it. */
  finish: (at: number) => {
    tone(at, 130.8, 0.3, 0.5, 'sine', 128)
    ;[0, 2, 3, 5].forEach((note, i) => chime(at + i * 0.06, NOTES[note]!, 0.09, 1.6))
  },
  /** Two stars being joined. */
  star: (at: number) => {
    const note = NOTES[Math.floor(Math.random() * NOTES.length)]! * 2
    chime(at, note, 0.06, 1.6)
    chime(at + 0.07, note * 1.5, 0.035, 1.4)
  },
  /** A frog landing on a leaf, and the water under it. */
  plop: (at: number) => {
    tone(at, 320 + Math.random() * 60, 0.22, 0.1, 'sine', 760)
    tone(at + 0.05, 190, 0.12, 0.16, 'sine', 110)
    tap(at + 0.03, 900, 0.1, 0.14)
  },
  /** A brush on paper. */
  brush: (at: number) => {
    tap(at, 2500 + Math.random() * 900, 0.09, 0.07)
    tap(at + 0.03, 1700, 0.05, 0.08)
  },
}

/** Matching buzzes, for phones that can. */
const BUZZ: Partial<Record<keyof typeof SOUNDS, number | number[]>> = {
  tick: 4,
  click: 14,
  pop: [10, 40, 10],
  solved: [15, 60, 15, 60, 30],
  tear: [8, 30, 8, 30, 8],
  shake: [12, 40, 12],
  refuse: [20, 50, 20],
  plant: 35,
  finish: [20, 80, 20, 80, 40],
}

const ready = () => context !== undefined && !useSoundStore.getState().muted

/** `size` says how big the block is that makes the noise, from 0 to 1. */
export function play(name: keyof typeof SOUNDS, delay = 0, size = 0.4) {
  const buzz = BUZZ[name]
  if (buzz !== undefined && navigator.userActivation?.hasBeenActive !== false) {
    setTimeout(() => navigator.vibrate?.(buzz), delay * 1000)
  }
  if (ready()) SOUNDS[name](context!.currentTime + delay, size)
}

/** The next note of a build's own tune, for the block that just went on. */
export function playNote(build: string, block: number, delay = 0) {
  if (!ready()) return
  const { notes, chords } = tuneOf(build)
  const at = context!.currentTime + delay
  const place = block % notes.length
  chime(at, hertz(notes[place]! + 12), 0.1, 1.5)
  // A little of the chord underneath, at the start of every bar.
  if (place % BEATS === 0) for (const tone of chords[place / BEATS]!.rest) chime(at + 0.02, hertz(tone), 0.03, 1.8)
}

/** Seconds from one note to the next when the whole tune plays. */
const PACE = 0.215
let song: GainNode | null = null

/** Plays all of a build's tune, with its chords. */
export function playTune(build: string, delay = 0) {
  if (!ready()) return
  hushTune()
  const { notes, chords } = tuneOf(build)
  const start = context!.currentTime + delay
  song = context!.createGain()
  song.gain.value = 0.72
  const echo = context!.createGain()
  echo.gain.value = 0.5
  song.connect(output)
  song.connect(echo).connect(hall)
  const out = song
  notes.forEach((tone, i) => {
    const last = i === notes.length - 1
    // Breathes a little at the end of every second bar.
    const at = start + i * PACE + Math.floor(i / (BEATS * 2)) * 0.09 + (last ? 0.12 : 0)
    chime(at, hertz(tone + 12), last ? 0.13 : i % BEATS === 0 ? 0.115 : 0.085, last ? 3.6 : 1.7, out, 0)
    if (i % BEATS === 0) {
      const { bass, rest } = chords[i / BEATS]!
      chime(at, hertz(bass + 12), 0.07, 1.8, out, 0)
      rest.forEach((tone, n) => chime(at + PACE * (n + 1), hertz(tone), 0.04, 1.5, out, 0))
    }
  })
}

/** Lets a tune fade away, when whoever was listening has moved on. */
export function hushTune() {
  if (!song || !context) return
  song.gain.setTargetAtTime(0, context.currentTime, 0.25)
  const old = song
  song = null
  setTimeout(() => old.disconnect(), 2000)
}
