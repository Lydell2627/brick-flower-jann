import { Vector3 } from 'three'
import { partDefinition } from '../parts/catalog'
import { STUD_RADIUS } from '../parts/units'
import { joints, solid, wallOf, type Solid } from './joints'
import { blockOf, blocksOf, isBlock } from './partsList'
import { openSpots, placedPieces } from './progress'
import type { FlowerModel, PieceData, Vec3 } from './types'

/*
 * Real blocks go on wherever their studs fit, right or wrong. This works out every place
 * a block could click on, so that knowing which one is right is up to the builder.
 */

export interface Place {
  /** Stands for the block while it is held here. Its id is only real if the place is right. */
  piece: PieceData
  right: boolean
}

const EPS = 0.01
const key = ([x, y, z]: Vec3) => [x, y, z].map((n) => Math.round(n * 50)).join()

/** Whether turning this block a quarter makes any difference to how it fits. */
export function canTurn(model: FlowerModel, number: number): boolean {
  const block = blocksOf(model)[number - 1]
  const footprint = block && partDefinition(block.partType).footprint
  return footprint?.shape === 'box' && footprint.width !== footprint.depth
}

/** Half-width and half-depth of a square block, after any quarter turn. */
function reachOf({ piece }: Solid): [number, number] | null {
  const { footprint } = partDefinition(piece.partType)
  if (footprint?.shape !== 'box') return null
  const quarter = Math.abs(Math.sin(piece.rotation[1])) > 0.7
  return quarter ? [footprint.depth / 2, footprint.width / 2] : [footprint.width / 2, footprint.depth / 2]
}

/** Whether two blocks would be in the same space. Good enough for square and round blocks standing upright. */
function clash(a: Solid, b: Solid): boolean {
  const [one, two] = [partDefinition(a.piece.partType), partDefinition(b.piece.partType)]
  const [ax, ay, az] = a.piece.position
  const [bx, by, bz] = b.piece.position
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

/** Whether a stud would run into the wall of a block instead of going up inside it. */
function onAStud(solid: Solid, built: readonly Solid[]): boolean {
  const { footprint } = partDefinition(solid.piece.partType)
  if (footprint?.shape !== 'disc') return false
  const wall = footprint.diameter / 2
  return built.some((other) =>
    partDefinition(other.piece.partType).studs.some((stud) => {
      const { x, y, z } = new Vector3(...stud).applyMatrix4(other.matrix).applyMatrix4(solid.inverse)
      if (Math.abs(y) > EPS) return false
      const out = Math.hypot(x, z)
      return out - STUD_RADIUS < wall - 0.06 && out + STUD_RADIUS > wall + 0.06
    }),
  )
}

/** Where a block's own sockets are, from its middle. */
function socketsOf(partType: PieceData['partType']): [number, number][] {
  const { footprint } = partDefinition(partType)
  if (!footprint) return []
  const [w, d] =
    footprint.shape === 'box' ? [footprint.width, footprint.depth] : [footprint.diameter, footprint.diameter]
  const sockets: [number, number][] = []
  for (let i = 0; i < w; i++) {
    for (let j = 0; j < d; j++) {
      const [x, z] = [i - (w - 1) / 2, j - (d - 1) / 2]
      if (footprint.shape === 'box' || Math.hypot(x, z) + STUD_RADIUS <= footprint.diameter / 2 + 0.05) sockets.push([x, z])
    }
  }
  // An even round block also has a tube in its middle that takes one stud.
  if (footprint.shape === 'disc' && footprint.diameter % 2 === 0) sockets.push([0, 0])
  return sockets
}

/**
 * Everywhere a block could click on to what is built. `turned` holds it a quarter round.
 * `loose` lets anything from the bag count as right, not only this step's blocks.
 */
export function placesFor(
  model: FlowerModel,
  placed: readonly string[],
  number: number,
  { turned = false, loose = false } = {},
): Place[] {
  const block = blocksOf(model)[number - 1]
  if (!block) return []
  const { partType, color } = block
  const turnable = canTurn(model, number)
  const isTurned = (piece: PieceData) => Math.abs(Math.sin(piece.rotation[1])) > 0.7

  const right = openSpots(model, placed, number, loose).filter((piece) => !turnable || isTurned(piece) === turned)
  const places: Place[] = right.map((piece) => ({ piece, right: true }))
  const taken = new Set(right.map(({ position }) => key(position)))
  const built = placedPieces(model, placed).map(solid)

  const consider = (position: Vec3, rotation: Vec3) => {
    const at = key(position)
    if (taken.has(at)) return
    taken.add(at)
    const piece: PieceData = { id: `? ${at}`, partType, color, position, rotation, step: -1 }
    const trial = solid(piece)
    if (built.some((other) => clash(trial, other)) || onAStud(trial, built)) return
    if (!built.some((other) => joints(trial, other).length > 0)) return
    places.push({ piece, right: false })
  }

  if (partDefinition(partType).footprint) {
    const quarter = turnable && turned
    const rotation: Vec3 = [0, quarter ? Math.PI / 2 : 0, 0]
    const sockets = socketsOf(partType)
    for (const other of built) {
      for (const stud of partDefinition(other.piece.partType).studs) {
        const { x, y, z } = new Vector3(...stud).applyMatrix4(other.matrix)
        for (const [sx, sz] of sockets) {
          const [dx, dz] = quarter ? [sz, sx] : [sx, sz]
          consider([x - dx, y, z - dz], rotation)
        }
      }
    }
  } else {
    // Something that plugs into a wall fits every wall like the one it belongs on, at any
    // of the angles used anywhere on this build.
    for (const example of model.pieces.filter((piece) => isBlock(piece, block))) {
      const home = model.pieces.find((hub) => joints(solid(example), solid(hub)).length > 0)
      if (!home) continue
      const [hx, hy, hz] = home.position
      const [x, y, z] = example.position
      for (const other of built) {
        if (wallOf(other.piece) !== wallOf(home)) continue
        const [ox, oy, oz] = other.piece.position
        consider([ox + x - hx, oy + y - hy, oz + z - hz], example.rotation)
      }
    }
  }
  return places
}

/** What to say about a wrong place, without giving the right one away. */
export function whyNot(model: FlowerModel, placed: readonly string[], place: Place): 'turn' | 'later' | 'place' {
  const { number } = blockOf(model, place.piece)
  if (canTurn(model, number) && openSpots(model, placed, number).some((spot) => key(spot.position) === key(place.piece.position))) {
    return 'turn'
  }
  return openSpots(model, placed, number).length === 0 ? 'later' : 'place'
}
