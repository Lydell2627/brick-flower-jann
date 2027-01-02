/*
 * The lie of the land. One unit is about a metre. The view looks down a winding path
 * (towards -z) into a low sun.
 */

const smooth = (t: number) => t * t * (3 - 2 * t)
export const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))
export const between = (n: number, from: number, to: number) => smooth(clamp((n - from) / (to - from), 0, 1))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

function corner(x: number, z: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 2 ** 32
}

/** Soft random hills and dips, 0 to 1, repeatable for the same place. */
export function noise(x: number, z: number): number {
  const x0 = Math.floor(x)
  const z0 = Math.floor(z)
  const u = smooth(x - x0)
  const v = smooth(z - z0)
  return mix(
    mix(corner(x0, z0), corner(x0 + 1, z0), u),
    mix(corner(x0, z0 + 1), corner(x0 + 1, z0 + 1), u),
    v,
  )
}

/** Noise with finer noise on top of it. */
export function rough(x: number, z: number, layers = 4): number {
  let sum = 0
  let size = 0.5
  let whole = 0
  for (let i = 0; i < layers; i++) {
    sum += noise(x, z) * size
    whole += size
    size /= 2
    x = x * 2.03 + 17.1
    z = z * 2.03 - 9.7
  }
  return sum / whole
}

/** Where the light comes from: low, ahead and to the right. */
export const SUN = (() => {
  const [x, y, z] = [0.36, 0.26, -0.9]
  const length = Math.hypot(x, y, z)
  return [x / length, y / length, z / length] as const
})()

/* The path */

const PATH_START = 13
const PATH_END = -15.5
export const pathX = (z: number) => 1.5 * Math.sin(z * 0.23 + 0.9) + 0.45 * Math.sin(z * 0.57)

/** Distance from the middle of the path; far away beyond either end. */
export function fromPath(x: number, z: number): number {
  const past = Math.max(0, z - PATH_START, PATH_END - z)
  return Math.hypot(x - pathX(z), past * 1.5)
}

export const pathPoints = (count: number) =>
  Array.from({ length: count }, (_, i) => {
    const z = mix(PATH_START, PATH_END, i / (count - 1))
    return { x: pathX(z), z }
  })

/* The pond: a dip in the grass to begin with, and water once it has remembered. */

/** Two round ends, with a narrow place between them that wants a bridge. */
export const POND = [
  { x: -7.5, z: -9.6, radius: 2.3 },
  { x: -6.1, z: -12.4, radius: 1.35 },
] as const

/** How far inside the pond a place is: 1 in the middle of either end, 0 at the rim, less outside. */
export const inPond = (x: number, z: number) => Math.max(...POND.map((end) => 1 - Math.hypot(x - end.x, z - end.z) / end.radius))

/** Height of the ground. Gentle where flowers grow, then rising all round into hills. */
export function ground(x: number, z: number): number {
  const wild = rolling(x, z)
  const inside = inPond(x, z)
  if (inside < -0.75) return wild
  // Level all the way round, or the water would run out of one side.
  return mix(wild, BANK, between(inside, -0.75, -0.06)) - between(inside, -0.1, 0.55) * 0.62
}

function rolling(x: number, z: number): number {
  const out = Math.hypot(x, (z + 4) * 0.9)
  const roll = (rough(x * 0.085 + 4, z * 0.085, 3) - 0.5) * 1.5
  const rise = between(out, 15, 46) ** 1.4 * (3.5 + rough(x * 0.05, z * 0.05, 3) * 6)
  const worn = 0.1 * Math.exp(-((fromPath(x, z) / 0.75) ** 2))
  return roll + rise - worn
}

/** Height of the pond's bank, and of its water when it is full. */
export const BANK = rolling(POND[0].x, POND[0].z)
export const WATER = BANK - 0.09

/* Where flowers go */

export interface Bed {
  x: number
  z: number
  /** How far its meadow flowers spread. */
  radius: number
}

/**
 * Beds alternate down both sides of the path, nearest first. The last and grandest
 * stands at the end of it.
 */
export function beds(count: number): Bed[] {
  return Array.from({ length: count }, (_, i) => {
    if (i === count - 1 && count > 1) return { x: pathX(-13.2), z: -13.2, radius: 2.9 }
    const z = mix(7.2, -11.2, count > 2 ? i / (count - 2) : 0)
    const side = i % 2 === 0 ? -1 : 1
    const out = 2.35 + ((i * 7) % 3) * 0.75
    return { x: pathX(z) + side * out, z, radius: 2.35 }
  })
}

/* Where built things stand */

/** The smallest stone, with a paper bag under it. `top` is how high something sits on it. */
export const STONE = { x: 4.9, z: 7.6, size: 0.62, top: 0.27 } as const

const beside = (z: number, out: number) => ({ x: pathX(z) + out, z })

/** Each thing's place, which way it is turned, and how many metres one of its studs is. */
export const SPOTS = {
  sundial: { ...beside(7.1, 1.75), turn: 0.5, stud: 0.115 },
  hive: { ...beside(-1.3, 1.8), turn: -0.35, stud: 0.125 },
  lantern: { ...beside(-5.5, -1.7), turn: 0.4, stud: 0.165 },
  'old-oak': { ...beside(-9.8, 1.85), turn: 0, stud: 0.15 },
  'rose-arch': { ...beside(-15.6, 0), turn: 0.12, stud: 0.32 },
  // Across the narrow part of the pond, from one bank to the other.
  bridge: { x: -6.55, z: -11.5, turn: -0.46, stud: 0.215, on: 'bank' },
  'water-lily': { x: -8.1, z: -9.3, turn: 0.3, stud: 0.13, on: 'water' },
  frog: { x: -6.35, z: -8.85, turn: 0.45, stud: 0.115, on: 'water' },
  telescope: { ...beside(2.9, -1.75), turn: 0.5, stud: 0.125 },
  monarch: { ...beside(0.95, 1.75), turn: -0.4, stud: 0.115 },
  bamboo: { ...beside(-2.6, -1.75), turn: 0.4, stud: 0.135 },
} satisfies Record<string, { x: number; z: number; turn: number; stud: number; on?: 'bank' | 'water' }>

export type SpotName = keyof typeof SPOTS
export const SPOT_NAMES = Object.keys(SPOTS) as SpotName[]
export const isSpot = (id: string): id is SpotName => id in SPOTS

/** How high off the ground something stands: on the grass, on the bank over a dip, or floating. */
export function footOf(id: string, x: number, z: number): number {
  const spot: { on?: string; stud: number } | undefined = isSpot(id) ? SPOTS[id] : undefined
  if (spot?.on === 'bank') return BANK - 0.04
  // Its lowest plates are the water it floats on.
  if (spot?.on === 'water') return WATER - spot.stud * 0.34
  return ground(x, z)
}

/** Whether a place on the ground is under one of them, or within `margin` of it. */
export function onSpot(name: SpotName, x: number, z: number, margin = 0): boolean {
  const spot = SPOTS[name]
  // The arch has two small feet with the path between them.
  if (name === 'rose-arch') return Math.min(Math.hypot(x - spot.x - 0.95, z - spot.z), Math.hypot(x - spot.x + 0.95, z - spot.z)) < 0.6
  return Math.hypot(x - spot.x, z - spot.z) < spot.stud * 4.6 + margin
}

/* Trees */

export interface TreeSpot {
  x: number
  z: number
  height: number
  seed: number
  /** The great oak is grown with far more care than the ones behind it. */
  grand?: boolean
}

export const TREES: readonly TreeSpot[] = [
  { x: 8.8, z: -15.5, height: 12.5, seed: 3, grand: true },
  { x: -13.5, z: -18, height: 8.5, seed: 11 },
  { x: -19, z: -9, height: 9.5, seed: 23 },
  { x: 20, z: -8.5, height: 8.5, seed: 31 },
  { x: -7.5, z: -27, height: 8, seed: 47 },
  { x: 2.5, z: -31, height: 9, seed: 53 },
  { x: 17, z: -28, height: 10, seed: 61 },
  { x: -23, z: -23, height: 10.5, seed: 71 },
  { x: 24, z: 5, height: 9, seed: 83 },
  { x: -22, z: 6, height: 8.5, seed: 97 },
]

/** How much of the sun the trees keep off a place on the ground, 0 to 1. */
export function shade(x: number, z: number): number {
  let light = 1
  for (const tree of TREES) {
    // A shadow falls away from the sun, as far as the crown is high.
    const crown = tree.height * 0.62
    const dx = x - (tree.x - (SUN[0] / SUN[1]) * crown)
    const dz = z - (tree.z - (SUN[2] / SUN[1]) * crown)
    const width = tree.height * (tree.grand ? 0.46 : 0.34)
    // Long low light stretches it along its own direction.
    const along = (dx * SUN[0] + dz * SUN[2]) / Math.hypot(SUN[0], SUN[2])
    const across = Math.sqrt(Math.max(0, dx * dx + dz * dz - along * along))
    light *= 1 - 0.5 * (1 - between(Math.hypot(along / 1.9, across), width * 0.55, width * 1.25))
    // And it is dark right by the trunk.
    light *= 1 - 0.7 * (1 - between(Math.hypot(x - tree.x, z - tree.z), 0.4, 2.2))
  }
  return 1 - light
}
