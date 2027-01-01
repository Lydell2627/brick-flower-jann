import { Vector3 } from 'three'
import { partDefinition, partGeometry, type PartType } from '../parts/catalog'
import { approach } from './bounds'
import { solid, type Solid } from './joints'
import type { PieceData } from './types'

/*
 * The room blocks take up. Plain blocks are boxes and drums; whatever reaches out further,
 * such as a petal or a leafy bough, is known by a handful of points on its surface. Rough,
 * but enough to keep one block from passing through another.
 */

/** Points enough to feel a shape by. */
const POINTS = 34
/** This close to where it plugs in, a part touches its neighbour and is meant to. */
const ROOT = 0.72
/** How far a point may press into a block before it counts. */
const PRESS = 0.08
/** Studs are meant to go into other blocks, so they don't count as sticking out. */
const STUDS = 0.24
/** Two surfaces closer than this are in each other's way. */
const TOUCH = 0.24

const feelers = new Map<PartType, readonly Vector3[]>()

/** Points spread over whatever sticks out of a part's own box or drum. */
function feelersOf(partType: PartType): readonly Vector3[] {
  let points = feelers.get(partType)
  if (!points) {
    const { position } = partGeometry(partType).attributes
    const out: Vector3[] = []
    for (let i = 0; i < position!.count; i++) {
      const point = new Vector3().fromBufferAttribute(position!, i)
      const jointed = partDefinition(partType).footprint === null
      if (jointed ? point.length() > ROOT : !isInside(partType, point, -STUDS)) out.push(point)
    }
    points = spread(out, POINTS)
    feelers.set(partType, points)
  }
  return points
}

/** Picks points as far from each other as can be. */
function spread(all: readonly Vector3[], count: number): Vector3[] {
  if (all.length <= count) return [...all]
  const picked = [all[0]!]
  const room = all.map((point) => point.distanceToSquared(picked[0]!))
  while (picked.length < count) {
    const furthest = room.indexOf(Math.max(...room))
    const next = all[furthest]!
    picked.push(next)
    all.forEach((point, i) => {
      room[i] = Math.min(room[i]!, point.distanceToSquared(next))
    })
  }
  return picked
}

/** Whether a point in a part's own space is inside its box or drum, by at least `deep`. */
function isInside(partType: PartType, { x, y, z }: Vector3, deep: number): boolean {
  const { footprint, height } = partDefinition(partType)
  if (!footprint || y < deep || y > height - deep) return false
  if (footprint.shape === 'disc') return Math.hypot(x, z) < footprint.diameter / 2 - deep
  return Math.abs(x) < footprint.width / 2 - deep && Math.abs(z) < footprint.depth / 2 - deep
}

function reach({ piece }: Solid): number {
  const geometry = partGeometry(piece.partType)
  if (!geometry.boundingSphere) geometry.computeBoundingSphere()
  return geometry.boundingSphere!.radius + geometry.boundingSphere!.center.length()
}

const world = new Vector3()
const own = new Vector3()

/** Whether whatever reaches out of one block runs into the other. Two plain blocks never do. */
export function tangled(a: Solid, b: Solid): boolean {
  const apart = Math.hypot(
    a.piece.position[0] - b.piece.position[0],
    a.piece.position[1] - b.piece.position[1],
    a.piece.position[2] - b.piece.position[2],
  )
  if (apart > reach(a) + reach(b)) return false
  const into = (from: Solid, to: Solid) =>
    feelersOf(from.piece.partType).some((point) =>
      isInside(to.piece.partType, own.copy(point).applyMatrix4(from.matrix).applyMatrix4(to.inverse), PRESS),
    )
  if (into(a, b) || into(b, a)) return true
  const theirs = feelersOf(b.piece.partType).map((point) => point.clone().applyMatrix4(b.matrix))
  if (theirs.length === 0) return false
  return feelersOf(a.piece.partType).some((point) => {
    world.copy(point).applyMatrix4(a.matrix)
    return theirs.some((other) => other.distanceToSquared(world) < TOUCH * TOUCH)
  })
}

/** Whether two plain blocks would be in the same space. */
export function overlaps(a: Solid, b: Solid): boolean {
  const [one, two] = [partDefinition(a.piece.partType), partDefinition(b.piece.partType)]
  const [ax, ay, az] = a.piece.position
  const [bx, by, bz] = b.piece.position
  const EPS = 0.01
  if (!one.footprint && !two.footprint) return Math.hypot(ax - bx, ay - by, az - bz) < 0.62
  if (!one.footprint || !two.footprint) return false
  if (ay + one.height <= by + EPS || by + two.height <= ay + EPS) return false
  const [ra, rb] = [reachOf(a), reachOf(b)]
  const [dx, dz] = [Math.abs(ax - bx), Math.abs(az - bz)]
  const radius = (part: typeof one) => (part.footprint?.shape === 'disc' ? part.footprint.diameter / 2 : 0)
  if (ra && rb) return dx < ra[0] + rb[0] - EPS && dz < ra[1] + rb[1] - EPS
  if (!ra && !rb) return Math.hypot(dx, dz) < radius(one) + radius(two) - 0.03
  const [box, round] = ra ? [ra, radius(two)] : [rb!, radius(one)]
  return Math.hypot(Math.max(0, dx - box[0]), Math.max(0, dz - box[1])) < round - 0.03
}

/** Half-width and half-depth of a square block, after any quarter turn. */
function reachOf({ piece }: Solid): [number, number] | null {
  const { footprint } = partDefinition(piece.partType)
  if (footprint?.shape !== 'box') return null
  const quarter = Math.abs(Math.sin(piece.rotation[1])) > 0.7
  return quarter ? [footprint.depth / 2, footprint.width / 2] : [footprint.width / 2, footprint.depth / 2]
}

/** The least a block visibly moves as it clicks on. */
const NUDGE = 0.18
const STRIDE = 0.2

/**
 * How far out a block can start and still come straight in without passing through
 * anything, up to `most`.
 */
export function clearance(piece: PieceData, built: readonly PieceData[], most: number): number {
  const way = approach(piece)
  const home = solid(piece)
  // Neighbours it ends up snug against are not in its way.
  const others = built.filter(({ id }) => id !== piece.id).map(solid).filter((other) => !tangled(home, other) && !overlaps(home, other))
  for (let out = STRIDE; out <= most + 1e-6; out += STRIDE) {
    const [x, y, z] = piece.position
    const moved = solid({ ...piece, position: [x + way.x * out, y + way.y * out, z + way.z * out] })
    if (others.some((other) => overlaps(moved, other) || tangled(moved, other))) return Math.max(NUDGE, out - STRIDE)
  }
  return most
}
