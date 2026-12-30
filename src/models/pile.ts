import type { ColorName } from '../materials/palette'
import { partDefinition, partGeometry, type PartType } from '../parts/catalog'
import { BRICK_HEIGHT } from '../parts/units'
import { bagBlocks } from './partsList'
import type { Bag, FlowerModel, Vec3 } from './types'

/*
 * What tips out of a bag: which way up each block lands, and where.
 */

/** One block lying in the pile. */
export interface Loose {
  id: string
  /** The number the book calls this kind of block by. */
  number: number
  partType: PartType
  color: ColorName
  /** How it came to rest, as Euler angles in YXZ order: rolled over, then turned. */
  pose: Vec3
  /** Width of its picture in pixels. */
  size: number
}

export interface Spot {
  /** Pixels from the middle of the mat. */
  x: number
  y: number
  /** Higher lies on top. */
  layer: number
}

export type Random = () => number

/** Repeatable random numbers, so a bag tips out the same way after a reload. */
export function seeded(text: string): Random {
  let state = 0
  for (const letter of text) state = Math.imul(state ^ letter.charCodeAt(0), 0x9e3779b1) >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), state | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32
  }
}

const UPRIGHT = 0
const ON_ITS_SIDE = Math.PI / 2
const UPSIDE_DOWN = Math.PI

function roll(partType: PartType, random: Random): number {
  const { footprint, height } = partDefinition(partType)
  const chance = random()
  // A thin stem never stays standing, and only something thick can rest on its side.
  if (partType === 'stemRod') return ON_ITS_SIDE
  if (footprint && height >= BRICK_HEIGHT && chance < 0.5) return ON_ITS_SIDE
  return chance < 0.75 ? UPRIGHT : UPSIDE_DOWN
}

/** Big blocks look bigger, though not to scale, or the smallest would be too small to grab. */
const pictureSize = (partType: PartType) => {
  const geometry = partGeometry(partType)
  if (!geometry.boundingSphere) geometry.computeBoundingSphere()
  return Math.max(46, Math.round(62 * geometry.boundingSphere!.radius ** 0.6))
}

const piles = new WeakMap<Bag, readonly Loose[]>()

/** Every block in a bag, each lying its own way. */
export function pileOf(model: FlowerModel, bag: Bag): readonly Loose[] {
  let pile = piles.get(bag)
  if (!pile) {
    const random = seeded(`${model.id} ${bag.number}`)
    pile = bagBlocks(model, bag).flatMap(({ number, partType, color, count }) =>
      Array.from({ length: count }, (_, i) => ({
        id: `${number}-${i}`,
        number,
        partType,
        color,
        pose: [roll(partType, random), random() * Math.PI * 2, 0] as const,
        size: pictureSize(partType),
      })),
    )
    piles.set(bag, pile)
  }
  return pile
}

/** Tries at finding each block a roomy place. More gives a more even spread. */
const TRIES = 14
/** How much of its own width a block may be covered before a place counts as crowded. */
const OVERLAP = 0.58

/**
 * Tips blocks out on to a mat. Big ones go down first, so small ones end up on top of
 * them rather than lost underneath.
 */
export function scatter(
  pile: readonly Pick<Loose, 'id' | 'size'>[],
  mat: { width: number; height: number },
  random: Random,
): Record<string, Spot> {
  // A few blocks make a small heap, not a thin line across a wide screen.
  const area = pile.reduce((sum, { size }) => sum + size * size, 0)
  const width = Math.min(mat.width, Math.max(260, (area * 0.72) / mat.height + 90))

  const spots: Record<string, Spot> = {}
  // Keep the bottom corners clear for the buttons there.
  const down = [
    { x: mat.width / 2 - 28, y: mat.height / 2 - 28, size: 60 },
    { x: mat.width / 2 - 80, y: mat.height / 2 - 28, size: 60 },
    { x: 28 - mat.width / 2, y: mat.height / 2 - 28, size: 60 },
  ]
  const biggestFirst = [...pile].sort((a, b) => b.size * (0.9 + random() * 0.2) - a.size)
  biggestFirst.forEach(({ id, size }, layer) => {
    const reachX = Math.max(0, (width - size) / 2)
    const reachY = Math.max(0, (mat.height - size) / 2)
    let best = { x: 0, y: 0 }
    let bestRoom = -Infinity
    for (let attempt = 0; attempt < TRIES; attempt++) {
      const x = (random() * 2 - 1) * reachX
      const y = (random() * 2 - 1) * reachY
      const room = Math.min(
        ...down.map((other) => Math.hypot(x - other.x, y - other.y) / ((size + other.size) / 2) - OVERLAP),
        1,
      )
      if (room > bestRoom) [best, bestRoom] = [{ x, y }, room]
      if (room >= 0 && attempt > 2) break
    }
    down.push({ ...best, size })
    spots[id] = { ...best, layer }
  })
  return spots
}

/** Keeps a block fully on the mat, wherever it is pushed. */
export function onMat({ x, y }: { x: number; y: number }, size: number, mat: { width: number; height: number }) {
  const reachX = Math.max(0, (mat.width - size) / 2)
  const reachY = Math.max(0, (mat.height - size) / 2)
  return { x: Math.max(-reachX, Math.min(reachX, x)), y: Math.max(-reachY, Math.min(reachY, y)) }
}
