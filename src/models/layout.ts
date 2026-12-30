import type { Placement, StepSpec } from './types'

type Look = Pick<StepSpec['pieces'][number], 'partType' | 'color'>

/** The same part in several places. */
export const all = (look: Look, placements: readonly Placement[]) =>
  placements.map((placement) => ({ ...look, ...placement }))

/** One block standing somewhere other than the centre line. */
export const standing = (x: number, z: number, y: number, turn = 0): Placement => ({
  position: [x, y, z],
  rotation: [0, turn, 0],
})

/** Heights are stacked, not typed: each call returns where the last level ended. */
export function stack(): (height: number) => number {
  let top = 0
  return (height) => {
    const y = top
    top += height
    return y
  }
}

export const degrees = (angle: number) => (angle * Math.PI) / 180

/** Straight up from the centre line. */
export function at(y: number, turn = 0): Placement {
  return { position: [0, y, 0], rotation: [0, turn, 0] }
}

interface Ring {
  count: number
  radius: number
  y: number
  /** Turns the whole ring, in fractions of the gap between neighbours. */
  stagger?: number
  /** Raises (+) or lowers (-) the outer end of each piece, in radians. */
  tilt?: number
}

/** Evenly spaced placements around the centre line, each pointing outward along its own +X. */
export function ring({ count, radius, y, stagger = 0, tilt = 0 }: Ring): Placement[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = ((i + stagger) / count) * Math.PI * 2
    return {
      position: [Math.cos(angle) * radius, y, -Math.sin(angle) * radius],
      rotation: [0, angle, tilt],
    }
  })
}

/**
 * Four 2x4 bricks chasing each other round a 6x6 square, leaving a 2x2 well.
 * Mirroring every other layer makes the joints overlap, as in a real wall.
 */
export function pinwheel(y: number, mirrored = false): Placement[] {
  const offset = mirrored ? 1 : -1
  return Array.from({ length: 4 }, (_, i) => {
    const angle = (i * Math.PI) / 2
    const cos = Math.round(Math.cos(angle))
    const sin = Math.round(Math.sin(angle))
    // The first brick sits at (offset, -2); the rest are quarter turns of it.
    return {
      position: [offset * cos - 2 * sin, y, -offset * sin - 2 * cos],
      rotation: [0, angle, 0],
    }
  })
}

/** Four squares of side `size`, tiled around the centre line. */
export function quad(y: number, size: number): Placement[] {
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([sx, sz]) => ({
    position: [(sx! * size) / 2, y, (sz! * size) / 2],
    rotation: [0, 0, 0],
  }))
}

/** The eight outer studs of a 4x4 round plate: a ring of four, turned each way. */
export function rim(y: number): Placement[] {
  const radius = Math.hypot(1.5, 0.5)
  const turn = Math.atan2(0.5, 1.5) / (Math.PI / 2)
  return [-turn, turn].flatMap((stagger) => ring({ count: 4, radius, y, stagger }))
}

/** The same placements, standing somewhere other than the centre line. */
export const moved = (placements: readonly Placement[], dx: number, dz: number): Placement[] =>
  placements.map(({ position: [x, y, z], rotation }) => ({ position: [x + dx, y, z + dz], rotation }))

/**
 * One layer of an 8x4 trough: two rows of a 2x4 brick between two 2x2s. The long
 * bricks bridge the seam between the plates below, and between the plates above.
 */
export function troughBricks(y: number): { long: Placement[]; short: Placement[] } {
  const row = (z: number, x: number): Placement => ({ position: [x, y, z], rotation: [0, 0, 0] })
  return {
    long: [row(-1, 0), row(1, 0)],
    short: [row(-1, -3), row(-1, 3), row(1, -3), row(1, 3)],
  }
}

/** Two 4x4 plates end to end, covering an 8x4 trough. */
export const troughPlates = (y: number): Placement[] => [
  { position: [-2, y, 0], rotation: [0, 0, 0] },
  { position: [2, y, 0], rotation: [0, 0, 0] },
]
