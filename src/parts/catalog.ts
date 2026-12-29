import type { BufferGeometry } from 'three'
import {
  brickGeometry,
  domeGeometry,
  leafGeometry,
  petalGeometry,
  roundGeometry,
  stemRodGeometry,
} from './geometry'
import { BRICK_HEIGHT, PLATE_HEIGHT } from './units'

interface PartDefinition {
  label: string
  build: () => BufferGeometry
}

/** Every part a model may use. Flower data refers to these by key. */
const PARTS = {
  brick2x2: { label: 'Brick 2×2', build: () => brickGeometry(2, 2, BRICK_HEIGHT) },
  brick2x4: { label: 'Brick 2×4', build: () => brickGeometry(4, 2, BRICK_HEIGHT) },
  plate2x4: { label: 'Plate 2×4', build: () => brickGeometry(4, 2, PLATE_HEIGHT) },
  plate4x4: { label: 'Plate 4×4', build: () => brickGeometry(4, 4, PLATE_HEIGHT) },
  round2x2: { label: 'Round brick 2×2', build: () => roundGeometry(2, BRICK_HEIGHT) },
  round4x4: { label: 'Round brick 4×4', build: () => roundGeometry(4, BRICK_HEIGHT) },
  stemRod: { label: 'Stem rod', build: () => stemRodGeometry(BRICK_HEIGHT * 2) },
  leaf: { label: 'Leaf', build: leafGeometry },
  petal: { label: 'Curved petal', build: () => petalGeometry(4, 1.05) },
  dome2x2: { label: 'Dome', build: () => domeGeometry(2, 0.95) },
} satisfies Record<string, PartDefinition>

export type PartType = keyof typeof PARTS

export const partLabel = (type: PartType): string => PARTS[type].label

const geometries = new Map<PartType, BufferGeometry>()

/** Built on first use, then shared by every piece of that type. */
export function partGeometry(type: PartType): BufferGeometry {
  let geometry = geometries.get(type)
  if (!geometry) {
    geometry = PARTS[type].build()
    geometries.set(type, geometry)
  }
  return geometry
}
