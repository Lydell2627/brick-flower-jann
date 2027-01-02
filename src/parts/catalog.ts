import { BufferAttribute, SphereGeometry, type BufferGeometry } from 'three'
import { atDetail } from './detail'
import {
  antennaGeometry,
  bellGeometry,
  bowGeometry,
  boughGeometry,
  browGeometry,
  brickGeometry,
  budGeometry,
  buttonGeometry,
  canopyGeometry,
  coilGeometry,
  crownGeometry,
  domeGeometry,
  floretGeometry,
  flutterGeometry,
  gnomonGeometry,
  headGeometry,
  heartPickGeometry,
  heldHeartGeometry,
  jarGeometry,
  leafGeometry,
  lilyPadGeometry,
  longEarGeometry,
  petalGeometry,
  pointedEarGeometry,
  roofGeometry,
  rosetteGeometry,
  roundEarGeometry,
  roundGeometry,
  smileGeometry,
  stamenGeometry,
  stemRodGeometry,
  studGrid,
  tailGeometry,
  telescopeGeometry,
  whiskersGeometry,
  whorlGeometry,
  wireBeeGeometry,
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
  /** Radius of a round part's wall, where things plug in, if it bulges past its foot. */
  girth?: number
  /** A white dot of light on the front of an eye: where it is, and its radius. */
  glint?: { at: Point; radius: number }
  /** Jointed, but fixed once it is on: it does not open and close like a petal. */
  still?: boolean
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

/** Something jointed that stays put. */
const fixture = (label: string, build: () => BufferGeometry): PartDefinition => ({ ...jointed(label, build), still: true })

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
/** The lobe of a butterfly's wing, standing on edge. */
const FLUTTER = { widestAt: 0.66, tip: 0.42, rootHalfWidth: 0.16, rootPitch: 0.04, tipPitch: 0.12, cup: 0.02 }
const HEAD = { height: 2.8, girth: 1.88, studs: [[-0.5, 2.8, 0], [0.5, 2.8, 0]] as const }

/** A storey of the straw hive. `foot` and `top` are the diameters it grips and offers. */
function coil(foot: number, top: number, narrowTo: number): PartDefinition {
  const studs = studGrid(top, top, BRICK_HEIGHT, top / 2)
  return {
    label: `Straw ring ${foot}×${foot}`,
    height: BRICK_HEIGHT,
    studs,
    footprint: { shape: 'disc', diameter: foot },
    build: () => coilGeometry(foot / 2, narrowTo, BRICK_HEIGHT, studs),
  }
}

/** Every part a model may use. Flower data refers to these by key. */
const PARTS = {
  brick2x2: brick('Brick', 2, 2, BRICK_HEIGHT),
  brick2x4: brick('Brick', 4, 2, BRICK_HEIGHT),
  plate2x4: brick('Plate', 4, 2, PLATE_HEIGHT),
  plate4x4: brick('Plate', 4, 4, PLATE_HEIGHT),
  round2x2: round('Round brick', 2, BRICK_HEIGHT),
  round4x4: round('Round brick', 4, BRICK_HEIGHT),
  roundPlate1x1: round('Round plate', 1, PLATE_HEIGHT),
  roundPlate2x2: round('Round plate', 2, PLATE_HEIGHT),
  roundPlate4x4: round('Round plate', 4, PLATE_HEIGHT),
  round1x1: round('Round brick', 1, BRICK_HEIGHT),
  plate2x8: brick('Plate', 8, 2, PLATE_HEIGHT),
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
  // The guide
  beeHead: {
    label: 'Round head',
    height: HEAD.height,
    studs: HEAD.studs,
    footprint: { shape: 'disc', diameter: 2 },
    girth: HEAD.girth,
    build: () => headGeometry(HEAD.height, HEAD.girth, HEAD.studs),
  },
  eye: { ...fixture('Eye', () => buttonGeometry(0.27, 0.7, 0.55)), glint: { at: [0.35, 0.27, 0.17], radius: 0.18 } },
  smile: fixture('Smile', smileGeometry),
  bow: fixture('Bow tie', bowGeometry),
  cheek: fixture('Cheek', () => buttonGeometry(0.15, 0.28, 0.42)),
  wing: {
    ...petal('Wing', { length: 3, halfWidth: 0.98, widestAt: 0.62, tip: 0.46, rootPitch: 0.75, tipPitch: 0.5, cup: 0.1 }),
    still: true,
  },
  antenna: small('Antenna', PLATE_HEIGHT * 0.75, antennaGeometry, true),
  earRound: small('Round ear', PLATE_HEIGHT * 0.75, roundEarGeometry, true),
  earLong: small('Long ear', PLATE_HEIGHT * 0.75, longEarGeometry, true),
  earPointed: small('Pointed ear', PLATE_HEIGHT * 0.75, pointedEarGeometry, true),
  patch: { ...fixture('Eye patch', () => buttonGeometry(0.27, 0.86, 0.66).rotateX(0.42)), glint: { at: [0.36, 0.2, 0.06], radius: 0.24 } },
  patchLeft: { ...fixture('Eye patch', () => buttonGeometry(0.27, 0.86, 0.66).rotateX(-0.42)), glint: { at: [0.36, 0.2, 0.06], radius: 0.24 } },
  nose: fixture('Nose', () => buttonGeometry(0.17, 0.15, 0.21)),
  fluff: fixture('Fluffy cheek', () => buttonGeometry(0.26, 0.5, 0.56)),
  brow: fixture('Eyebrow', browGeometry),
  paw: fixture('Paw', () => buttonGeometry(0.5, 0.3, 0.32)),
  pompom: fixture('Pompom', () => buttonGeometry(0.46, 0.4, 0.4)),
  tail: fixture('Curly tail', () => tailGeometry(0.24, 0.32)),
  tailBushy: fixture('Bushy tail', () => tailGeometry(0.5, 0.42)),
  whiskers: fixture('Whiskers', whiskersGeometry),
  heart: fixture('Heart', heldHeartGeometry),
  wingUpper: fixture('Upper wing', () => flutterGeometry([{ shape: { ...FLUTTER, widestAt: 0.76, length: 4.4, halfWidth: 1.45 }, turn: 0.48 }])),
  wingLower: fixture('Lower wing', () => flutterGeometry([{ shape: { ...FLUTTER, widestAt: 0.76, length: 3, halfWidth: 1.05 }, turn: -0.42 }])),
  wingPair: fixture('Little wings', () =>
    flutterGeometry([
      { shape: { ...FLUTTER, length: 3.1, halfWidth: 1.05 }, turn: 0.5 },
      { shape: { ...FLUTTER, length: 2.1, halfWidth: 0.78 }, turn: -0.48 },
    ]),
  ),
  heartPick: small('Heart on a peg', PLATE_HEIGHT * 0.75, heartPickGeometry, true),
  // Garden things
  gnomon: {
    label: 'Sundial fin',
    height: 2.9,
    studs: [],
    footprint: { shape: 'box', width: 4, depth: 2 },
    build: gnomonGeometry,
  },
  coilLarge: coil(6, 6, 2.94),
  coilMiddle: coil(6, 4, 2.08),
  coilSmall: coil(4, 2, 1.12),
  doorway: fixture('Doorway', () => buttonGeometry(0.2, 0.52, 0.62)),
  wireBee: fixture('Bee on a wire', wireBeeGeometry),
  jar: small('Honey jar', 0.95, () => jarGeometry(0.95), true),
  roof: {
    label: 'Lantern roof',
    height: 1.7,
    studs: [[0, 1.7, 0]],
    footprint: { shape: 'box', width: 4, depth: 4 },
    build: () => roofGeometry(2.42, 1.7),
  },
  bough: fixture('Leafy bough', boughGeometry),
  canopy: {
    label: 'Tree crown',
    height: 2.2,
    studs: [],
    footprint: { shape: 'disc', diameter: 2 },
    build: () => canopyGeometry(2.2),
  },
  rosette: fixture('Climbing rose', rosetteGeometry),
  lilyPad: {
    label: 'Lily pad',
    height: PLATE_HEIGHT,
    studs: [[0, PLATE_HEIGHT, 0]],
    footprint: { shape: 'disc', diameter: 2 },
    fine: true,
    build: () => lilyPadGeometry(1.9),
  },
  telescope: {
    label: 'Telescope',
    height: 3.1,
    studs: [],
    footprint: { shape: 'disc', diameter: 2 },
    fine: true,
    build: telescopeGeometry,
  },
  /** Both wings of one side of a monarch, and the dark edge that goes behind them. */
  wingMonarch: fixture('Painted wing', () =>
    flutterGeometry([
      { shape: { ...FLUTTER, widestAt: 0.74, length: 5, halfWidth: 1.5 }, turn: 0.55 },
      { shape: { ...FLUTTER, widestAt: 0.72, length: 3.7, halfWidth: 1.25 }, turn: -0.36 },
    ]),
  ),
  wingEdge: fixture('Edge of a wing', () =>
    flutterGeometry([
      { shape: { ...FLUTTER, widestAt: 0.76, length: 5.7, halfWidth: 1.85 }, turn: 0.55 },
      { shape: { ...FLUTTER, widestAt: 0.74, length: 4.3, halfWidth: 1.6 }, turn: -0.36 },
    ]),
  ),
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

let glint: BufferGeometry | undefined
/** A ball one unit across the radius, for glints. */
export const glintGeometry = () => (glint ??= new SphereGeometry(1, 14, 10))

const geometries = new Map<PartType, BufferGeometry>()

const ease = (from: number, to: number, n: number) => {
  const t = Math.min(1, Math.max(0, (n - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/**
 * Painted-in shade where light has trouble getting: round the joint of a petal, along the
 * foot of a brick and at the bottom of each stud. It is what makes parts look as if they
 * touch, and costs nothing to draw.
 */
function shaded(geometry: BufferGeometry, { footprint, height, studs }: PartDefinition): BufferGeometry {
  const { position, normal } = geometry.attributes
  const shade = new Float32Array(position!.count * 3)
  for (let i = 0; i < position!.count; i++) {
    const [x, y, z] = [position!.getX(i), position!.getY(i), position!.getZ(i)]
    let light: number
    if (footprint) {
      light = 0.74 + 0.26 * ease(0, Math.min(0.55, height * 0.7), y)
      if (studs.length > 0 && y > height - 0.01 && Math.abs(normal!.getY(i)) < 0.5) light *= 0.7 + 0.3 * ease(height, height + 0.16, y)
    } else light = 0.6 + 0.4 * ease(0.2, 1.9, Math.hypot(x, y, z))
    shade.fill(light, i * 3, i * 3 + 3)
  }
  return geometry.setAttribute('color', new BufferAttribute(shade, 3))
}

/** Built on first use, then shared by every piece of that type. */
export function partGeometry(type: PartType): BufferGeometry {
  let geometry = geometries.get(type)
  if (!geometry) {
    geometry = shaded(PARTS[type].build(), PARTS[type])
    geometries.set(type, geometry)
  }
  return geometry
}

/** Gives back the graphics memory of every shape so far. They upload themselves again when needed. */
export const releaseParts = () => [...geometries.values(), ...(glint ? [glint] : [])].forEach((geometry) => geometry.dispose())

/** The same part cut more coarsely, for flowers standing in the garden. Not kept. */
export const simplePartGeometry = (type: PartType, detail: number): BufferGeometry => atDetail(detail, PARTS[type].build)
