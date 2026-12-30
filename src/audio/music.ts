import { hourOf } from '../state/hour'
import { useSoundStore } from '../state/soundStore'
import { useStoryStore } from '../state/storyStore'
import { useViewStore } from '../state/viewStore'
import { barLength, playBar, room, type Scene, type Tune } from './score'
import { audio } from './sounds'

/** Quiet enough to talk over. */
const VOLUME = 0.62
/** Bars are written down this long before they are heard, in seconds. */
const AHEAD = 1.2

function sceneNow(): Scene {
  const { done, open } = useStoryStore.getState()
  return open || useViewStore.getState().screen === 'build' ? 'table' : hourOf(done)
}

/** Plays for as long as the game is open. Returns a way to stop. */
export function startMusic(): () => void {
  let master: GainNode | undefined
  let voices: GainNode
  let next = 0
  const tune: Tune = { bar: 0, place: 4 }

  const setVolume = () => {
    const sound = audio()
    if (sound && master) master.gain.setTargetAtTime(useSoundStore.getState().music ? VOLUME : 0, sound.context.currentTime, 0.5)
  }
  const write = () => {
    // Nothing may sound before the first touch.
    const sound = audio()
    if (!sound || sound.context.state !== 'running' || !useSoundStore.getState().music) return
    const { context, output } = sound
    if (!master) {
      master = context.createGain()
      master.gain.value = 0
      const soft = context.createBiquadFilter()
      soft.type = 'lowpass'
      soft.frequency.value = 3400
      const echo = context.createGain()
      echo.gain.value = 0.5
      voices = context.createGain()
      voices.connect(soft)
      soft.connect(master)
      soft.connect(room(context)).connect(echo).connect(master)
      master.connect(output)
      setVolume()
    }
    // Coming back after a pause starts afresh instead of catching up.
    if (next < context.currentTime) next = context.currentTime + 0.4
    while (next < context.currentTime + AHEAD) {
      const scene = sceneNow()
      playBar(context, voices, scene, tune, next)
      next += barLength(scene)
    }
  }
  const timer = setInterval(write, 400)
  const unsubscribe = useSoundStore.subscribe(setVolume)
  return () => {
    clearInterval(timer)
    unsubscribe()
    master?.disconnect()
  }
}
