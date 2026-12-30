import { Matrix4, Vector3 } from 'three'
import { partDefinition } from '../parts/catalog'
import { STUD_RADIUS } from '../parts/units'
import { placementMatrix } from './bounds'
import type { PieceData } from './types'

const EPS = 0.002
/** A round part's wall may press this far into a stud it grips. */
const GRIP = 0.05

export interface Solid {
  piece: PieceData
  matrix: Matrix4
  inverse: Matrix4
}

const solids = new WeakMap<PieceData, Solid>()

/** A piece with its placement worked out once and remembered. */
export function solid(piece: PieceData): Solid {
  let result = solids.get(piece)
  if (!result) {
    const matrix = placementMatrix(piece)
    result = { piece, matrix, inverse: matrix.clone().invert() }
    solids.set(piece, result)
  }
  return result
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
      if (footprint.shape === 'disc') {
        const fromCentre = Math.hypot(x, z)
        if (fromCentre < EPS) return true
        // The corner studs of a square grid run into a round wall instead of under it.
        if (fromCentre + STUD_RADIUS > footprint.diameter / 2 + GRIP) return false
      }
      const inside = Math.abs(x) <= w / 2 - 0.5 + EPS && Math.abs(z) <= d / 2 - 0.5 + EPS
      return inside && isWhole(x + w / 2 - 0.5) && isWhole(z + d / 2 - 0.5)
    })
}

/** Radius of the wall things plug into, or null if a block has none tall enough. */
export function wallOf({ partType }: PieceData): number | null {
  const { footprint, girth, height } = partDefinition(partType)
  if (footprint?.shape !== 'disc' || height < 0.7) return null
  return girth ?? footprint.diameter / 2
}

/** World position of a petal's ball if it is plugged into the wall of a round part. */
function ballJoint(petal: Solid, hub: Solid): Vector3[] {
  const part = partDefinition(hub.piece.partType)
  const wall = wallOf(hub.piece)
  if (partDefinition(petal.piece.partType).footprint || wall === null) return []
  const world = new Vector3().setFromMatrixPosition(petal.matrix)
  const { x, y, z } = world.clone().applyMatrix4(hub.inverse)
  const gap = Math.hypot(x, z) - wall
  return gap > 0 && gap < 0.2 && y > 0.27 && y < part.height - 0.27 ? [world] : []
}

/** Every point where two pieces hold on to each other. */
export const joints = (a: Solid, b: Solid): Vector3[] => [
  ...studJoints(a, b),
  ...studJoints(b, a),
  ...ballJoint(a, b),
  ...ballJoint(b, a),
]

/** Whether a piece would stand on the table or grip something already built. */
export function isSupported(piece: PieceData, built: readonly PieceData[]): boolean {
  return (
    Math.abs(piece.position[1]) <= EPS ||
    built.some((other) => joints(solid(piece), solid(other)).length > 0)
  )
}
