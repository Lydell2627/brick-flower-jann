import type { Hour } from '../state/hour'
import { useSoundStore } from '../state/soundStore'
import { room } from './score'
import { audio } from './sounds'

/*
 * The sound of the garden: a breeze that comes and goes, and whoever is awake in it. Birds by
 * day, crickets in the evening, and by night an owl, and frogs if there is water for them.
 */

const BREEZE = 0.05

export interface Surroundings {
  hour: Hour
  /** Whether there is anywhere for birds to sit yet. */
  trees: boolean
  pond: boolean
}

/** Starts the garden sounds, which change along with their surroundings. */
export function startAmbience(now: () => Surroundings): () => void {
  const sound = audio()
  if (!sound) return () => {}
  const { context, output, noise } = sound

  const all = context.createGain()
  all.gain.value = 0
  all.connect(output)
  const hush = () => all.gain.setTargetAtTime(useSoundStore.getState().muted ? 0 : 1, context.currentTime, 0.6)
  hush()
  const unsubscribe = useSoundStore.subscribe(hush)
  /** What is far off is mostly heard by its echo. */
  const far = room(context)
  far.connect(all)

  /** Soft noise through a filter that slowly opens and closes. */
  const hiss = (type: BiquadFilterType, pitch: number, loud: number, drift: number, speeds: readonly [number, number]) => {
    const source = context.createBufferSource()
    source.buffer = noise
    source.loop = true
    const filter = context.createBiquadFilter()
    filter.type = type
    filter.frequency.value = pitch
    const level = context.createGain()
    level.gain.value = loud
    const swells = ([[filter.frequency, drift, speeds[0]], [level.gain, loud * 0.6, speeds[1]]] as const).map(([target, depth, speed]) => {
      const swell = context.createOscillator()
      swell.frequency.value = speed
      const amount = context.createGain()
      amount.gain.value = depth
      swell.connect(amount).connect(target)
      swell.start()
      return swell
    })
    const fader = context.createGain()
    source.connect(filter).connect(level).connect(fader).connect(all)
    source.start(0, Math.random())
    return { fader, stop: () => [source, ...swells].forEach((one) => one.stop()) }
  }
  const wind = hiss('lowpass', 420, BREEZE, 190, [0.07, 0.11])
  // Leaves answering the wind, and water turning over at the edge of the pond.
  const leaves = hiss('bandpass', 3600, 0.011, 900, [0.09, 0.13])
  const water = hiss('bandpass', 760, 0.02, 330, [0.31, 0.47])
  leaves.fader.gain.value = water.fader.gain.value = 0

  const to = (echoing: boolean) => {
    const pan = context.createStereoPanner()
    pan.pan.value = Math.random() * 1.6 - 0.8
    pan.connect(all)
    if (echoing) pan.connect(far)
    return pan
  }
  /** One sound with a shape: a whistle, a chirp, a hoot. */
  const call = (out: AudioNode, at: number, from: number, until: number, length: number, loud: number, type: OscillatorType = 'sine') => {
    const voice = context.createOscillator()
    voice.type = type
    voice.frequency.setValueAtTime(from, at)
    voice.frequency.exponentialRampToValueAtTime(until, at + length)
    const shape = context.createGain()
    shape.gain.setValueAtTime(0.0001, at)
    shape.gain.exponentialRampToValueAtTime(loud, at + length * 0.3)
    shape.gain.exponentialRampToValueAtTime(0.0001, at + length)
    voice.connect(shape).connect(out)
    voice.start(at)
    voice.stop(at + length)
  }

  /** A short phrase of quick, sliding whistles. */
  const bird = () => {
    const out = to(Math.random() < 0.5)
    const base = 2300 + Math.random() * 1900
    const loud = 0.008 + Math.random() * 0.02
    let at = context.currentTime + 0.05
    // Some of them say one thing over and over; others never say the same thing twice.
    const sayings = Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => [0.9 + Math.random() * 0.3, 0.75 + Math.random() * 0.65] as const)
    const notes = 2 + Math.floor(Math.random() * 6)
    for (let i = 0; i < notes; i++) {
      const length = 0.05 + Math.random() * 0.11
      const [from, until] = sayings[i % sayings.length]!
      call(out, at, base * from, base * until, length, loud)
      at += length + 0.02 + Math.random() * 0.09
    }
  }
  const cricket = () => {
    const out = to(false)
    const base = 4100 + Math.random() * 700
    const loud = 0.0022 + Math.random() * 0.0045
    let at = context.currentTime + 0.05
    for (let chirp = 0; chirp < 2 + Math.random() * 4; chirp++) {
      for (let i = 0; i < 4; i++) call(out, at + i * 0.031, base, base * 1.01, 0.024, loud)
      at += 0.42 + Math.random() * 0.06
    }
  }
  const frog = () => {
    const out = to(true)
    const base = 105 + Math.random() * 60
    const loud = 0.012 + Math.random() * 0.02
    const throat = context.createBiquadFilter()
    throat.type = 'bandpass'
    throat.frequency.value = 620 + Math.random() * 320
    throat.Q.value = 3
    throat.connect(out)
    let at = context.currentTime + 0.05
    for (let croak = 0; croak < 1 + Math.random() * 3; croak++) {
      for (let i = 0; i < 9; i++) call(throat, at + i * 0.019, base * 1.1, base * (1 + i * 0.05), 0.022, loud * (0.6 + i * 0.1), 'sawtooth')
      at += 0.34 + Math.random() * 0.2
    }
  }
  const owl = () => {
    const out = to(true)
    const base = 330 + Math.random() * 50
    const at = context.currentTime + 0.05
    for (const [when, length] of [[0, 0.3], [0.62, 0.16], [0.86, 0.5]] as const) call(out, at + when, base, base * 0.93, length, 0.014)
  }

  const live = () => {
    const { hour, trees, pond } = now()
    const t = context.currentTime
    leaves.fader.gain.setTargetAtTime(trees ? 1 : 0, t, 2)
    water.fader.gain.setTargetAtTime(pond ? 1 : 0, t, 2)
    const dark = hour === 'night' || hour === 'dusk'
    if (trees && (!dark || (hour === 'dusk' && Math.random() < 0.3))) bird()
    if (dark) cricket()
    if (pond && dark && Math.random() < 0.4) frog()
    if (trees && hour === 'night' && Math.random() < 0.07) owl()
    // At dawn they all talk at once.
    const wait = hour === 'dawn' ? 350 : dark ? 800 : 900
    timer = setTimeout(live, wait + Math.random() * (hour === 'dawn' ? 1500 : dark ? 1700 : 4200))
  }
  let timer = setTimeout(live, 1200)

  return () => {
    clearTimeout(timer)
    unsubscribe()
    all.gain.setTargetAtTime(0, context.currentTime, 0.25)
    setTimeout(() => {
      for (const one of [wind, leaves, water]) one.stop()
      all.disconnect()
      far.disconnect()
    }, 1500)
  }
}
