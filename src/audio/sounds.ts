import { useSoundStore } from '../state/soundStore'

/*
 * Every sound is made here from oscillators and noise, so there are no files to load.
 */

let context: AudioContext | undefined
let output: AudioNode
let noise: AudioBuffer

function start() {
  if (!context) {
    context = new AudioContext()
    const limiter = context.createDynamicsCompressor()
    limiter.connect(context.destination)
    output = limiter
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

function fade(at: number, volume: number, length: number): GainNode {
  const gain = context!.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.003)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  gain.connect(output)
  return gain
}

function tone(at: number, pitch: number, volume: number, length: number, type: OscillatorType = 'sine', endPitch = pitch) {
  const oscillator = context!.createOscillator()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(pitch, at)
  oscillator.frequency.exponentialRampToValueAtTime(endPitch, at + length)
  oscillator.connect(fade(at, volume, length))
  oscillator.start(at)
  oscillator.stop(at + length)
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
  click: (at: number) => {
    const vary = 0.94 + Math.random() * 0.12
    tap(at, 3000 * vary, 0.8, 0.03)
    tone(at, 420 * vary, 0.3, 0.07, 'triangle', 190)
    tap(at + 0.022, 1700 * vary, 0.4, 0.05)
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
      tone(at + i * 0.1, NOTES[note]! / 2, 0.13, 0.7)
      tone(at + i * 0.1, NOTES[note]!, 0.09, i === 5 ? 1.6 : 0.5)
    }),
  refuse: (at: number) => {
    tone(at, 190, 0.2, 0.1, 'triangle', 150)
    tone(at + 0.11, 160, 0.2, 0.14, 'triangle', 120)
  },
  step: (at: number) => [2, 4].forEach((note, i) => tone(at + i * 0.09, NOTES[note]!, 0.14, 0.4)),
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
      tone(when, note, 0.045 + Math.random() * 0.03, 1.1 + Math.random() * 0.6)
      tone(when, note * 2.01, 0.014, 0.6)
    }
    ;[0, 2, 4].forEach((note) => tone(at + 0.1, NOTES[note]! / 2, 0.05, 4.2))
  },
  /** Light falling through the trees as a flower comes down. */
  descend: (at: number) => {
    for (let i = 0; i < 9; i++) tone(at + i * 0.24, NOTES[5 - (i % 6)]! * (i < 6 ? 2 : 1), 0.03, 1.3)
  },
  finish: (at: number) =>
    [0, 2, 3, 5, 3, 5].forEach((note, i) => {
      tone(at + i * 0.12, NOTES[note]!, 0.16, i === 5 ? 1.4 : 0.5)
      tone(at + i * 0.12, NOTES[note]! / 2, 0.08, 0.6, 'triangle')
    }),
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

export function play(name: keyof typeof SOUNDS, delay = 0) {
  const buzz = BUZZ[name]
  if (buzz !== undefined && navigator.userActivation?.hasBeenActive !== false) {
    setTimeout(() => navigator.vibrate?.(buzz), delay * 1000)
  }
  if (context && !useSoundStore.getState().muted) SOUNDS[name](context.currentTime + delay)
}
