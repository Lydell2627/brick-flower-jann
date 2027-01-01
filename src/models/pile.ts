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

/** Where the buttons are, which no block should end up under. */
const corners = (mat: { width: number; height: number }) => [
  { x: mat.width / 2 - 30, y: mat.height / 2 - 30, size: 60 },
  { x: 30 - mat.width / 2, y: mat.height / 2 - 30, size: 60 },
]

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
  const down = corners(mat)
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
  // Shaken down until they lie next to each other rather than through each other.
  return pushApart(spots, pile, mat, { passes: 60 })
}

/** How much of its picture a block fills at the very least, from the middle out. */
const SOLID = 0.34
/** All of it, for when there is room to spare. */
const WHOLE = 0.47
/** While one is pushed along, the others only make way. They don't all start moving. */
const CALM = 0.39
/** How closely loose blocks can be packed by shaking, as a share of the mat. */
const PACKED = 0.52
/** Share of the mat a pile may cover before its blocks are drawn smaller. */
const FULL = 0.4
/** Never smaller than a fingertip. */
const SMALLEST = 44

/** How big to draw each block, so that they all fit side by side. */
export function fitted(pile: readonly Pick<Loose, 'id' | 'size'>[], mat: { width: number; height: number }): Record<string, number> {
  const covered = pile.reduce((sum, { size }) => sum + Math.PI * (size * SOLID) ** 2, 0)
  const scale = Math.min(1, Math.sqrt((FULL * mat.width * mat.height) / covered))
  return Object.fromEntries(pile.map(({ id, size }) => [id, Math.max(SMALLEST, Math.round(size * scale))]))
}

/**
 * Lets blocks push each other apart until none is inside another. `held` is the one under
 * the finger, which the others make way for.
 */
export function pushApart(
  spots: Readonly<Record<string, Spot>>,
  blocks: readonly Pick<Loose, 'id' | 'size'>[],
  mat: { width: number; height: number },
  { held = '', passes = 6 } = {},
): Record<string, Spot> {
  const filled = blocks.reduce((sum, { size }) => sum + Math.PI * size ** 2, 0)
  const roomy = Math.sqrt((PACKED * mat.width * mat.height) / (filled || 1))
  const solid = Math.max(SOLID, Math.min(held ? CALM : WHOLE, roomy))
  const now = [
    ...blocks.map(({ id, size }) => ({ id, size, ...spots[id]! })),
    ...corners(mat).map((corner, i) => ({ ...corner, id: `corner ${i}`, layer: 0 })),
  ]
  const stays = (id: string) => id === held || id.startsWith('corner')
  const moved = new Set<string>()
  const settle = (rounds: number) => {
    for (let pass = 0; pass < rounds && !oneRound(); pass++);
  }
  /** Returns whether nothing was in anything's way. */
  const oneRound = () => {
    let calm = true
    now.forEach((a, i) => {
      for (const b of now.slice(i + 1)) {
        let [x, y] = [b.x - a.x, b.y - a.y]
        const apart = Math.hypot(x, y)
        const need = (a.size + b.size) * (stays(a.id) !== stays(b.id) && !held ? Math.max(solid, 0.43) : solid)
        if (apart >= need - 0.5 || (stays(a.id) && stays(b.id))) continue
        calm = false
        // Exactly on top of each other: part them any way at all, but always the same one.
        if (apart < 0.01) [x, y] = [Math.cos(i), Math.sin(i)]
        const push = (need - apart) / (apart || 1)
        const share = stays(a.id) ? 0 : stays(b.id) ? 1 : 0.5
        a.x -= x * push * share
        a.y -= y * push * share
        b.x += x * push * (1 - share)
        b.y += y * push * (1 - share)
        for (const one of [a, b]) {
          if (stays(one.id)) continue
          Object.assign(one, onMat(one, one.size, mat))
          moved.add(one.id)
        }
      }
    })
    return calm
  }
  settle(passes)
  // Whatever is still squeezed against the edge has nowhere to go but over to the other side.
  const finger = now.find(({ id }) => id === held)
  const stuck = finger ? now.filter((one) => !stays(one.id) && Math.hypot(one.x - finger.x, one.y - finger.y) < (one.size + finger.size) * SOLID * 0.62) : []
  for (const one of stuck) {
    const [x, y] = [finger!.x - one.x, finger!.y - one.y]
    const far = ((one.size + finger!.size) * solid) / (Math.hypot(x, y) || 1)
    Object.assign(one, onMat({ x: finger!.x + x * far, y: finger!.y + y * far }, one.size, mat))
  }
  if (stuck.length > 0) settle(passes)
  if (moved.size === 0) return { ...spots }
  return { ...spots, ...Object.fromEntries(now.filter(({ id }) => moved.has(id)).map(({ id, x, y, layer }) => [id, { x, y, layer }])) }
}

/** Keeps a block fully on the mat, wherever it is pushed. */
export function onMat({ x, y }: { x: number; y: number }, size: number, mat: { width: number; height: number }) {
  // The edge of a picture is only the room round its block.
  const reachX = Math.max(0, (mat.width - size * 0.84) / 2)
  const reachY = Math.max(0, (mat.height - size * 0.84) / 2)
  return { x: Math.max(-reachX, Math.min(reachX, x)), y: Math.max(-reachY, Math.min(reachY, y)) }
}
