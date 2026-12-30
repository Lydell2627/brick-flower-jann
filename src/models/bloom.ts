import { partDefinition } from '../parts/catalog'
import type { PieceData, Vec3 } from './types'

/** How far petals fold up before they open, in radians. Any further and they cut into the hub. */
export const FOLD = 0.3

const FOLD_TIME = 0.55
const OPEN_TIME = 1.3
/** Petals follow one another round the flower over this long. */
const SPREAD = 0.45
export const BLOOM_TIME = FOLD_TIME + OPEN_TIME + SPREAD

export const isPetal = ({ partType }: PieceData) => {
  const { footprint, still } = partDefinition(partType)
  return footprint === null && !still
}

/** A petal's rotation `seconds` into the bloom: it folds up, then swings open just past its rest. */
export function bloomRotation({ rotation: [x, turn, tilt] }: PieceData, seconds: number): Vec3 {
  const t = seconds - (turn / (Math.PI * 2)) * SPREAD
  return [x, turn, tilt + FOLD * fold(t)]
}

function fold(t: number): number {
  if (t <= 0) return 0
  if (t < FOLD_TIME) return (1 - Math.cos((t / FOLD_TIME) * Math.PI)) / 2
  const u = Math.min((t - FOLD_TIME) / OPEN_TIME, 1)
  return Math.cos(u * Math.PI * 1.5) * (1 - u) ** 1.5
}
