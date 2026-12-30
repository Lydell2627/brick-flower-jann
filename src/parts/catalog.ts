import type { BufferGeometry } from 'three'
import { atDetail } from './detail'
import {
  bellGeometry,
  brickGeometry,
  budGeometry,
  crownGeometry,
  domeGeometry,
  floretGeometry,
  leafGeometry,
  petalGeometry,
  roundGeometry,
  stamenGeometry,
  stemRodGeometry,
  studGrid,
  whorlGeometry,
  type PetalShape,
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
  /** Made of tiny round shapes, which the book draws without lines inside them. */
  fine?: boolean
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

/** Anything on a ball joint, which plugs into the side of a round part. */
function jointed(label: string, build: () => BufferGeometry): PartDefinition {
  return { label, height: 1, studs: [], footprint: null, fine: true, build }
}

const petal = (label: string, shape: PetalShape): PartDefinition => ({
  ...jointed(label, () => petalGeometry(shape)),
  fine: false,
})

/** Something with a 1x1 round foot, and a stud on top unless it ends a stack. */
function small(label: string, height: number, build: () => BufferGeometry, ends = false): PartDefinition {
  return {
    label,
    fine: true,
    height,
    studs: ends ? [] : [[0, height, 0]],
    footprint: { shape: 'disc', diameter: 1 },
    build,
  }
}

function leaf(label: string, shape?: Parameters<typeof leafGeometry>[0]): PartDefinition {
  return {
    label,
    height: PLATE_HEIGHT,
    studs: [[0, PLATE_HEIGHT, 0]],
    footprint: { shape: 'disc', diameter: 1 },
    build: () => leafGeometry(shape),
  }
}

const ROD_HEIGHT = BRICK_HEIGHT * 2
const DOME_HEIGHT = 0.95
const BUD_HEIGHT = 1.5
const WHORL_HEIGHT = 0.56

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
  round6x6: round('Round brick', 6, BRICK_HEIGHT),
  roundPlate6x6: round('Round plate', 6, PLATE_HEIGHT),
  /** Smooth but for the four studs that hold a vase up. */
  vaseFoot: round('Vase foot', 6, PLATE_HEIGHT, studGrid(2, 2, PLATE_HEIGHT)),
  roundPlate8x8: round('Round plate', 8, PLATE_HEIGHT),
  /** Smooth on top: a finishing touch. */
  tile2x2: round('Round tile', 2, PLATE_HEIGHT, []),
  /** One central stud, to stand a stem in the middle of an even-sized base. */
  jumper2x2: round('Jumper plate', 2, PLATE_HEIGHT, [[0, PLATE_HEIGHT, 0]]),
  stemRod: {
    label: 'Stem rod',
    height: ROD_HEIGHT,
    studs: [[0, ROD_HEIGHT, 0]],
    footprint: { shape: 'disc', diameter: 1 },
    build: () => stemRodGeometry(ROD_HEIGHT),
  },
  leaf: leaf('Leaf'),
  /** Stands nearly upright, like a tulip's. */
  leafSword: leaf('Sword leaf', {
    length: 5.2,
    halfWidth: 0.6,
    widestAt: 0.4,
    rootPitch: 0.75,
    midPitch: 1.25,
    tipPitch: 0.7,
    cup: 0.2,
  }),
  petalLarge: petal('Large petal', { length: 4.2, halfWidth: 1.42 }),
  petalSmall: petal('Small petal', { length: 3.2, halfWidth: 1.16 }),
  petalSlim: petal('Slim petal', { length: 4, halfWidth: 0.68, widestAt: 0.7, cup: 0.14, rootPitch: 0.35 }),
  petalPointed: petal('Pointed petal', {
    length: 3.7,
    halfWidth: 0.85,
    widestAt: 0.5,
    tip: 0.85,
    rootPitch: 0.35,
    tipPitch: -0.25,
    cup: 0.16,
  }),
  petalWing: petal('Wing petal', {
    length: 3.7,
    halfWidth: 1.75,
    widestAt: 0.6,
    rootPitch: 0.45,
    tipPitch: -0.4,
    cup: 0.2,
  }),
  petalNotched: petal('Notched petal', {
    length: 2.35,
    halfWidth: 1.32,
    rootHalfWidth: 0.24,
    widestAt: 0.6,
    rootPitch: 0.45,
    tipPitch: -0.1,
    cup: 0.2,
    lobes: 0.3,
  }),
  petalCup: petal('Cupped petal', {
    length: 4.1,
    halfWidth: 1.02,
    widestAt: 0.5,
    tip: 0.62,
    rootPitch: 0.1,
    midPitch: 1.5,
    tipPitch: 1.75,
    cup: 0.32,
  }),
  petalRose: petal('Rose petal', {
    length: 3.8,
    halfWidth: 1.54,
    rootHalfWidth: 0.2,
    widestAt: 0.7,
    rootPitch: 0.15,
    midPitch: 1.2,
    tipPitch: 0.35,
    cup: 0.55,
  }),
  petalRoseSmall: petal('Small rose petal', {
    length: 3,
    halfWidth: 0.95,
    rootHalfWidth: 0.2,
    widestAt: 0.7,
    rootPitch: 0.1,
    midPitch: 1.5,
    tipPitch: 1.2,
    cup: 0.4,
  }),
  petalPoppy: petal('Poppy petal', {
    length: 3.4,
    halfWidth: 1.72,
    rootHalfWidth: 0.24,
    widestAt: 0.7,
    tip: 0.42,
    rootPitch: 0.25,
    midPitch: 0.85,
    tipPitch: 0.15,
    cup: 0.5,
  }),
  petalShort: petal('Short petal', {
    length: 2.15,
    halfWidth: 0.6,
    rootHalfWidth: 0.24,
    widestAt: 0.7,
    tip: 0.38,
    rootPitch: 0.12,
    tipPitch: 0,
    cup: 0.05,
    coarse: true,
  }),
  petalDart: petal('Pointed short petal', {
    length: 2.7,
    halfWidth: 0.7,
    widestAt: 0.5,
    tip: 0.72,
    rootPitch: 0.35,
    tipPitch: -0.2,
    cup: 0.2,
    coarse: true,
  }),
  floret: jointed('Floret', floretGeometry),
  bell: jointed('Bell blossom', () => bellGeometry(0.84, 1.12)),
  bellSmall: jointed('Small bell', () => bellGeometry(0.46, 0.8)),
  whorl: small('Ring of buds', WHORL_HEIGHT, () => whorlGeometry(WHORL_HEIGHT)),
  crown: small('Crown of leaves', PLATE_HEIGHT, crownGeometry),
  stamens: small('Stamens', PLATE_HEIGHT * 0.75, stamenGeometry, true),
  dome1x1: small('Small dome', 0.6, () => domeGeometry(1, 0.6), true),
  bud2x2: {
    label: 'Rosebud',
    height: BUD_HEIGHT,
    studs: [],
    footprint: { shape: 'disc', diameter: 2 },
    build: () => budGeometry(2, BUD_HEIGHT),
  },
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

/** The same part cut more coarsely, for flowers standing in the garden. Not kept. */
export const simplePartGeometry = (type: PartType, detail: number): BufferGeometry => atDetail(detail, PARTS[type].build)
