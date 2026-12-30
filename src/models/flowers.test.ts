import { DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { describe, expect, it } from 'vitest'
import { FLOWERS } from '.'
import { partGeometry, type PartType } from '../parts/catalog'
import { bloomRotation, BLOOM_TIME, FOLD, isPetal } from './bloom'
import { isSupported, joints, solid, type Solid } from './joints'

/*
 * Physical checks on every flower: pieces attach to something already built,
 * and solid parts never pass through each other.
 */

/** Overlap shallower than this is invisible. */
const MAX_OVERLAP = 0.02
/** Around a joint, overlap is the connection itself. */
const JOINT_REACH = 0.48

const trees = new Map<PartType, MeshBVH>()
function tree(type: PartType): MeshBVH {
  let bvh = trees.get(type)
  if (!bvh) {
    bvh = new MeshBVH(partGeometry(type).clone())
    trees.set(type, bvh)
  }
  return bvh
}

const RAY_DIRECTION = new Vector3(0.531, 0.743, 0.407).normalize()

/** How deep the surface of `a` reaches into `b`, ignoring the area around each joint. */
function overlap(a: Solid, b: Solid, ignore: Vector3[]): number {
  const toB = b.inverse.clone().multiply(a.matrix)
  const near = ignore.map((joint) => joint.clone().applyMatrix4(b.inverse))
  const bvh = tree(b.piece.partType)
  const box = bvh.geometry.boundingBox ?? (bvh.geometry.computeBoundingBox(), bvh.geometry.boundingBox!)
  const { position } = partGeometry(a.piece.partType).attributes
  const point = new Vector3()
  let deepest = 0
  for (let i = 0; i < position!.count; i++) {
    point.fromBufferAttribute(position!, i).applyMatrix4(toB)
    if (!box.containsPoint(point) || near.some((joint) => joint.distanceTo(point) < JOINT_REACH)) continue
    const depth = bvh.closestPointToPoint(point)!.distance
    if (depth <= deepest) continue
    // Winding number, which stays right where a part's own solids (a stud and its plate) overlap.
    const winding = bvh
      .raycast(new Ray(point, RAY_DIRECTION), DoubleSide)
      .reduce((sum, hit) => sum + Math.sign(hit.face!.normal.dot(RAY_DIRECTION)), 0)
    if (winding > 0) deepest = depth
  }
  return deepest
}

describe.each(FLOWERS.map((flower) => [flower.name, flower] as const))('%s', (_, flower) => {
  const solids = flower.pieces.map(solid)

  it('has unique ids, in step order', () => {
    expect(new Set(flower.pieces.map((p) => p.id)).size).toBe(flower.pieces.length)
    const steps = flower.pieces.map((p) => p.step)
    expect(steps).toEqual([...steps].sort((a, b) => a - b))
    expect(new Set(steps).size).toBe(flower.steps.length)
  })

  it('attaches every piece to the table or to an earlier piece', () => {
    const floating = flower.pieces.filter((piece, i) => !isSupported(piece, flower.pieces.slice(0, i)))
    expect(floating.map((piece) => `${piece.id} ${piece.partType}`)).toEqual([])
  })

  it('holds together as one object', () => {
    const reached = new Set([solids[0]!])
    for (const current of reached) {
      for (const other of solids) {
        if (!reached.has(other) && joints(current, other).length > 0) reached.add(other)
      }
    }
    expect(reached.size).toBe(solids.length)
  })

  it('has no parts passing through each other', () => {
    const clashes: string[] = []
    solids.forEach((a, i) => {
      for (const b of solids.slice(i + 1)) {
        const ignore = joints(a, b)
        const depth = Math.max(overlap(a, b, ignore), overlap(b, a, ignore))
        if (depth > MAX_OVERLAP) {
          clashes.push(`${a.piece.id} ${a.piece.partType} / ${b.piece.id} ${b.piece.partType}: ${depth.toFixed(3)}`)
        }
      }
    })
    expect(clashes).toEqual([])
  })

  it('blooms without petals cutting into the rest', () => {
    const rest = solids.filter(({ piece }) => !isPetal(piece))
    const clashes = solids
      .filter(({ piece }) => isPetal(piece))
      .flatMap((petal) => {
        const [x, turn, tilt] = petal.piece.rotation
        const folded = solid({ ...petal.piece, rotation: [x, turn, tilt + FOLD] })
        return rest
          .map((other) => ({ other, depth: overlap(folded, other, joints(folded, other)) }))
          .filter(({ depth }) => depth > MAX_OVERLAP)
          .map(({ other, depth }) => `${petal.piece.id} / ${other.piece.id} ${other.piece.partType}: ${depth.toFixed(3)}`)
      })
    expect(clashes).toEqual([])
  })

  it('ends the bloom exactly as built', () => {
    for (const piece of flower.pieces.filter(isPetal)) {
      bloomRotation(piece, BLOOM_TIME).forEach((angle, i) => expect(angle).toBeCloseTo(piece.rotation[i]!, 6))
    }
  })
})

describe('levels', () => {
  it('count up from 1, each with more pieces than the last', () => {
    expect(FLOWERS.map((flower) => flower.level)).toEqual(FLOWERS.map((_, i) => i + 1))
    const sizes = FLOWERS.map((flower) => flower.pieces.length)
    expect(sizes).toEqual([...new Set(sizes)].sort((a, b) => a - b))
  })
})

describe.each(FLOWERS.map((flower) => [flower.name, flower] as const))('bags of %s', (_, flower) => {
  it('hold every step once, in order', () => {
    expect(flower.bags.map((bag) => bag.number)).toEqual(flower.bags.map((_, i) => i + 1))
    const steps = flower.bags.flatMap(({ first, last }) =>
      Array.from({ length: last - first + 1 }, (_, i) => first + i),
    )
    expect(steps).toEqual(flower.steps.map((_, i) => i))
  })

  it('are worth opening, but never too much to search through', () => {
    expect(flower.bags.length).toBeGreaterThan(1)
    for (const bag of flower.bags) {
      const size = flower.pieces.filter(({ step }) => step >= bag.first && step <= bag.last).length
      expect(size, bag.name).toBeGreaterThanOrEqual(5)
      expect(size, bag.name).toBeLessThanOrEqual(20)
    }
  })
})
