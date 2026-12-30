import { useSoundStore } from '../state/soundStore'
import { audio } from './sounds'

/*
 * The sound of the garden: a breeze that comes and goes, and birds that answer each other.
 */

const BREEZE = 0.05

/** Starts the garden sounds. `hasBirds` says whether there is anywhere for them to sit yet. */
export function startAmbience(hasBirds: () => boolean): () => void {
  const sound = audio()
  if (!sound) return () => {}
  const { context, output, noise } = sound

  const all = context.createGain()
  all.gain.value = 0
  all.connect(output)
  const hush = () => all.gain.setTargetAtTime(useSoundStore.getState().muted ? 0 : 1, context.currentTime, 0.6)
  hush()
  const unsubscribe = useSoundStore.subscribe(hush)

  // Breeze: soft noise through a filter that slowly opens and closes.
  const wind = context.createBufferSource()
  wind.buffer = noise
  wind.loop = true
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 420
  const level = context.createGain()
  level.gain.value = BREEZE
  const swells = (
    [
      [filter.frequency, 190, 0.07],
      [level.gain, BREEZE * 0.6, 0.11],
    ] as const
  ).map(([target, depth, speed]) => {
    const swell = context.createOscillator()
    swell.frequency.value = speed
    const amount = context.createGain()
    amount.gain.value = depth
    swell.connect(amount).connect(target)
    swell.start()
    return swell
  })
  wind.connect(filter).connect(level).connect(all)
  wind.start()

  /** A short phrase of quick, sliding whistles. */
  const sing = () => {
    timer = setTimeout(sing, 900 + Math.random() * 4200)
    if (!hasBirds()) return
    const pan = context.createStereoPanner()
    pan.pan.value = Math.random() * 1.6 - 0.8
    pan.connect(all)
    const base = 2300 + Math.random() * 1900
    const notes = 2 + Math.floor(Math.random() * 5)
    const far = 0.008 + Math.random() * 0.02
    let at = context.currentTime + 0.05
    for (let i = 0; i < notes; i++) {
      const length = 0.05 + Math.random() * 0.11
      const whistle = context.createOscillator()
      whistle.frequency.setValueAtTime(base * (0.9 + Math.random() * 0.3), at)
      whistle.frequency.exponentialRampToValueAtTime(base * (0.75 + Math.random() * 0.65), at + length)
      const shape = context.createGain()
      shape.gain.setValueAtTime(0.0001, at)
      shape.gain.exponentialRampToValueAtTime(far, at + length * 0.3)
      shape.gain.exponentialRampToValueAtTime(0.0001, at + length)
      whistle.connect(shape).connect(pan)
      whistle.start(at)
      whistle.stop(at + length)
      at += length + 0.02 + Math.random() * 0.09
    }
  }
  let timer = setTimeout(sing, 1200)

  return () => {
    clearTimeout(timer)
    unsubscribe()
    all.gain.setTargetAtTime(0, context.currentTime, 0.25)
    setTimeout(() => {
      wind.stop()
      swells.forEach((swell) => swell.stop())
      all.disconnect()
    }, 1500)
  }
}
