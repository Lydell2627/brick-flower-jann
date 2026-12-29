import { DoubleSide, Matrix4, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { describe, expect, it } from 'vitest'
import { FLOWERS } from '.'
import { partDefinition, partGeometry, type PartType } from '../parts/catalog'
import { placementMatrix } from './bounds'
import type { PieceData } from './types'

/*
 * Physical checks on every flower: pieces attach to something already built,
 * and solid parts never pass through each other.
 */

const EPS = 0.002
/** Overlap shallower than this is invisible. */
const MAX_OVERLAP = 0.02
/** Around a joint, overlap is the connection itself. */
const JOINT_REACH = 0.48

interface Solid {
  piece: PieceData
  matrix: Matrix4
  inverse: Matrix4
}

const solid = (piece: PieceData): Solid => {
  const matrix = placementMatrix(piece)
  return { piece, matrix, inverse: matrix.clone().invert() }
}

const isWhole = (n: number) => Math.abs(n - Math.round(n)) < EPS

/** World positions where `upper` grips a stud of `lower`. */
function studJoints(lower: Solid, upper: Solid): Vector3[] {
  const { footprint } = partDefinition(upper.piece.partType)
  if (!footprint) return []
  return partDefinition(lower.piece.partType)
    .studs.map((stud) => new Vector3(...stud).applyMatrix4(lower.matrix))
    .filter((world) => {
      const { x, y, z } = world.clone().applyMatrix4(upper.inverse)
      if (Math.abs(y) > EPS) return false
      const [w, d] =
        footprint.shape === 'box'
          ? [footprint.width, footprint.depth]
          : [footprint.diameter, footprint.diameter]
      if (footprint.shape === 'disc' && Math.hypot(x, z) < EPS) return true
      const inside = Math.abs(x) <= w / 2 - 0.5 + EPS && Math.abs(z) <= d / 2 - 0.5 + EPS
      return inside && isWhole(x + w / 2 - 0.5) && isWhole(z + d / 2 - 0.5)
    })
}

/** World position of a petal's ball if it is plugged into the wall of a round part. */
function ballJoint(petal: Solid, hub: Solid): Vector3[] {
  const part = partDefinition(hub.piece.partType)
  if (partDefinition(petal.piece.partType).footprint || part.footprint?.shape !== 'disc') return []
  const world = new Vector3().setFromMatrixPosition(petal.matrix)
  const { x, y, z } = world.clone().applyMatrix4(hub.inverse)
  const gap = Math.hypot(x, z) - part.footprint.diameter / 2
  return gap > 0 && gap < 0.2 && y > 0.27 && y < part.height - 0.27 ? [world] : []
}

const joints = (a: Solid, b: Solid) => [
  ...studJoints(a, b),
  ...studJoints(b, a),
  ...ballJoint(a, b),
  ...ballJoint(b, a),
]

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

  it('has 40 to 60 pieces with unique ids, in step order', () => {
    expect(flower.pieces.length).toBeGreaterThanOrEqual(40)
    expect(flower.pieces.length).toBeLessThanOrEqual(60)
    expect(new Set(flower.pieces.map((p) => p.id)).size).toBe(flower.pieces.length)
    const steps = flower.pieces.map((p) => p.step)
    expect(steps).toEqual([...steps].sort((a, b) => a - b))
    expect(new Set(steps).size).toBe(flower.steps.length)
  })

  it('attaches every piece to the table or to an earlier piece', () => {
    const floating = solids.filter(
      (piece, i) =>
        Math.abs(piece.piece.position[1]) > EPS &&
        !solids.slice(0, i).some((earlier) => joints(piece, earlier).length > 0),
    )
    expect(floating.map((s) => `${s.piece.id} ${s.piece.partType}`)).toEqual([])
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
})
