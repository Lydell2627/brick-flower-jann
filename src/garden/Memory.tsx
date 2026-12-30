import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { reducedMotion } from '../motion'
import { useGardenStore } from '../state/gardenStore'
import { useStoryStore } from '../state/storyStore'
import { comesWith, growth, isPuzzled, PATH_PLOT, remembered, uGone, type Feature } from './growth'
import { lean, moodFor } from './mood'
import { tick } from './tick'

/** Seconds each part of the garden takes to come back. */
const TAKES: Record<Feature, number> = { path: 5.5, sun: 3, orchard: 6, oak: 4.5, hive: 2, lamps: 5.5, arch: 4 }
/** A moment to look before it starts. */
const PAUSE = 1.1

/** Brings back what has been earned, and turns the light to suit the story. */
export function Memory() {
  const waited = useRef<Partial<Record<Feature, number>>>({})

  useLayoutEffect(() => {
    const { done, seen } = useStoryStore.getState()
    const back = remembered(done)
    for (const feature of Object.keys(growth) as Feature[]) {
      growth[feature].value = back.includes(feature) && seen.includes(feature) ? 1 : 0
    }
    uGone.value.fill(0)
    lean(moodFor(done, growth.sun.value > 0), 1)
  }, [])

  useFrame((_, delta) => {
    const { done, open, see } = useStoryStore.getState()
    const garden = useGardenStore.getState()
    const passed = tick(delta)
    for (const feature of remembered(done)) {
      const grown = growth[feature]
      if (grown.value >= 1 || open) continue
      if (comesWith(feature, garden.arriving) && !garden.landed) continue
      const wait = (waited.current[feature] = (waited.current[feature] ?? 0) + passed)
      if (isPuzzled(feature)) {
        if (garden.sight !== feature) garden.reveal(feature)
        if (wait < PAUSE) continue
      }
      grown.value = reducedMotion.matches ? 1 : Math.min(1, grown.value + passed / TAKES[feature])
      if (grown.value < 1) continue
      see([feature])
      if (isPuzzled(feature)) garden.settle()
    }
    uGone.value[PATH_PLOT] = growth.path.value
    lean(moodFor(done, growth.sun.value > 0), 1 - Math.exp(-passed * 0.75))
  })
  return null
}
