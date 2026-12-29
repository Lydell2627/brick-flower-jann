import type { BufferGeometry } from 'three'
import {
  brickGeometry,
  domeGeometry,
  leafGeometry,
  petalGeometry,
  roundGeometry,
  stemRodGeometry,
  studGrid,
  type Point,
} from './geometry'
import { BRICK_HEIGHT, PLATE_HEIGHT } from './units'

/** The hollow underside that grips studs. */
export type Footprint =
  | { shape: 'box'; width: number; depth: number }
  | { shape: 'disc'; diameter: number }

interface PartDefinition {
  label: string
  height: number
  build: () => BufferGeometry
  studs: readonly Point[]
  /** Null for a petal, which plugs its ball joint into the side of a round brick. */
  footprint: Footprint | null
}

function brick(name: string, width: number, depth: number, height: number): PartDefinition {
  const studs = studGrid(width, depth, height)
  return {
    label: `${name} ${depth}×${width}`,
    height,
    studs,
    footprint: { shape: 'box', width, depth },
    build: () => brickGeometry(width, depth, height, studs),
  }
}

function round(
  name: string,
  diameter: number,
  height: number,
  studs = studGrid(diameter, diameter, height, diameter / 2),
): PartDefinition {
  return {
    label: `${name} ${diameter}×${diameter}`,
    height,
    studs,
    footprint: { shape: 'disc', diameter },
    build: () => roundGeometry(diameter, height, studs),
  }
}

function petal(label: string, length: number, halfWidth: number): PartDefinition {
  return {
    label,
    height: 1,
    studs: [],
    footprint: null,
    build: () => petalGeometry(length, halfWidth),
  }
}

const ROD_HEIGHT = BRICK_HEIGHT * 2
const DOME_HEIGHT = 0.95

/** Every part a model may use. Flower data refers to these by key. */
const PARTS = {
  brick2x2: brick('Brick', 2, 2, BRICK_HEIGHT),
  brick2x4: brick('Brick', 4, 2, BRICK_HEIGHT),
  plate2x4: brick('Plate', 4, 2, PLATE_HEIGHT),
  plate4x4: brick('Plate', 4, 4, PLATE_HEIGHT),
  round2x2: round('Round brick', 2, BRICK_HEIGHT),
  round4x4: round('Round brick', 4, BRICK_HEIGHT),
  roundPlate1x1: round('Round plate', 1, PLATE_HEIGHT),
  roundPlate4x4: round('Round plate', 4, PLATE_HEIGHT),
  /** One central stud, to stand a stem in the middle of an even-sized base. */
  jumper2x2: round('Jumper plate', 2, PLATE_HEIGHT, [[0, PLATE_HEIGHT, 0]]),
  stemRod: {
    label: 'Stem rod',
    height: ROD_HEIGHT,
    studs: [[0, ROD_HEIGHT, 0]],
    footprint: { shape: 'disc', diameter: 1 },
    build: () => stemRodGeometry(ROD_HEIGHT),
  },
  leaf: {
    label: 'Leaf',
    height: PLATE_HEIGHT,
    studs: [[0, PLATE_HEIGHT, 0]],
    footprint: { shape: 'disc', diameter: 1 },
    build: leafGeometry,
  },
  petalLarge: petal('Large petal', 4.2, 1.42),
  petalSmall: petal('Small petal', 3.2, 1.16),
  dome2x2: {
    label: 'Dome',
    height: DOME_HEIGHT,
    studs: [],
    footprint: { shape: 'disc', diameter: 2 },
    build: () => domeGeometry(2, DOME_HEIGHT),
  },
} satisfies Record<string, PartDefinition>

export type PartType = keyof typeof PARTS

export const partDefinition = (type: PartType): PartDefinition => PARTS[type]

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
