import type { IUniform } from 'three'
import { FLOWERS } from '../models'

/*
 * What the garden remembers. It begins as grey grass and stones, and gets each of these
 * back when something in the story is solved or built.
 */

/** Each feature, and the task that brings it back. */
const FEATURES = {
  path: 'puzzle:path',
  sun: 'build:sundial',
  orchard: 'puzzle:orchard',
  oak: 'build:old-oak',
  hive: 'build:hive',
  lamps: 'puzzle:lanterns',
  arch: 'build:rose-arch',
  pond: 'puzzle:pond',
  stars: 'puzzle:stars',
  flutter: 'puzzle:butterflies',
} as const

export type Feature = keyof typeof FEATURES
type Done = Readonly<Record<string, number>>

/** Everything the garden has got back so far. */
export const remembered = (done: Done) =>
  (Object.keys(FEATURES) as Feature[]).filter((feature) => done[FEATURES[feature]])

/** Whether a feature comes with something she built, and so waits for it to land. */
export const comesWith = (feature: Feature, model: string | null) => FEATURES[feature] === `build:${model}`
export const taskFor = (feature: Feature): string => FEATURES[feature]
export const isPuzzled = (feature: Feature) => FEATURES[feature].startsWith('puzzle:')

/** How far each feature has come back, 0 to 1. Shaders read these directly. */
export const growth: Record<Feature, IUniform<number>> = {
  path: { value: 0 },
  sun: { value: 0 },
  orchard: { value: 0 },
  oak: { value: 0 },
  hive: { value: 0 },
  lamps: { value: 0 },
  arch: { value: 0 },
  pond: { value: 0 },
  stars: { value: 0 },
  flutter: { value: 0 },
}

/**
 * Where grass has made way: the path first, then one place for each bed, then each thing.
 * Every blade knows which of these it stands on.
 */
export const PLOTS = 40
export const uGone = { value: new Float32Array(PLOTS) }
export const PATH_PLOT = 0
/** The very last one is the bed of the pond. */
export const POND_PLOT = PLOTS - 1
export const bedPlot = (bed: number) => 1 + bed
export const spotPlot = (spot: number) => 1 + FLOWERS.length + spot
