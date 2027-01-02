import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { reducedMotion } from '../motion'
import { useGardenStore } from '../state/gardenStore'
import { useStoryStore } from '../state/storyStore'
import { useTogetherStore } from '../state/together'
import { comesWith, growth, isPuzzled, PATH_PLOT, POND_PLOT, remembered, taskFor, uGone, type Feature } from './growth'
import { lean, moodFor } from './mood'
import { tick } from './tick'

/** Seconds each part of the garden takes to come back. */
const TAKES: Record<Feature, number> = { path: 5.5, sun: 3, orchard: 6, oak: 4.5, hive: 2, lamps: 5.5, arch: 4, pond: 6, stars: 7, flutter: 5 }
/** A moment to look before it starts. */
const PAUSE = 1.1

/** Brings back what has been earned, and turns the light to suit the story. */
export function Memory() {
  const waited = useRef<Partial<Record<Feature, number>>>({})

  useLayoutEffect(() => {
    const { done, see } = useStoryStore.getState()
    const { me, hands } = useTogetherStore.getState()
    const back = remembered(done)
    // What the other one brought back while this person was away is simply there.
    const theirs = (feature: Feature) => !!hands[taskFor(feature)]?.length && !hands[taskFor(feature)]!.includes(me)
    const arriving = useGardenStore.getState().arriving
    const missed = back.filter((feature) => theirs(feature) && !comesWith(feature, arriving))
    if (missed.length > 0) see(missed)
    const { seen } = useStoryStore.getState()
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
      // Somebody else may have earned this in the middle of a scene. The scene goes first.
      if (grown.value >= 1 || open || garden.scene) continue
      if (comesWith(feature, garden.arriving) && !garden.landed) continue
      const wait = (waited.current[feature] = (waited.current[feature] ?? 0) + passed)
      if (isPuzzled(feature)) {
        if (garden.sight !== feature) garden.reveal(feature)
        // One thing at a time, or nobody would know where to look.
        if (wait < PAUSE) break
      }
      grown.value = reducedMotion.matches ? 1 : Math.min(1, grown.value + passed / TAKES[feature])
      if (grown.value < 1) {
        if (isPuzzled(feature)) break
        continue
      }
      see([feature])
      if (isPuzzled(feature)) garden.settle()
    }
    uGone.value[PATH_PLOT] = growth.path.value
    uGone.value[POND_PLOT] = Math.min(1, growth.pond.value * 4)
    lean(moodFor(done, growth.sun.value > 0), 1 - Math.exp(-passed * 0.75))
  })
  return null
}
