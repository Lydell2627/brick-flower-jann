import { Box3, Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { partDefinition, partGeometry } from '../parts/catalog'
import type { FlowerModel, PieceData, Placement } from './types'

export function placementMatrix({ position, rotation }: Placement): Matrix4 {
  const turn = new Quaternion().setFromEuler(new Euler(...rotation))
  return new Matrix4().compose(new Vector3(...position), turn, new Vector3(1, 1, 1))
}

export function pieceBounds(piece: PieceData): Box3 {
  const geometry = partGeometry(piece.partType)
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  return geometry.boundingBox!.clone().applyMatrix4(placementMatrix(piece))
}

export function boundsOf(pieces: readonly PieceData[]): Box3 {
  return pieces.reduce((box, piece) => box.union(pieceBounds(piece)), new Box3())
}

/** The space the finished flower fills. */
export const modelBounds = (model: FlowerModel): Box3 => boundsOf(model.pieces)

/** How far the whole model, or what shows of it during a step, sticks out from the centre line. */
export function reachOf(model: FlowerModel, step?: number): number {
  const point = new Vector3()
  let reach = step === undefined ? 0 : MIN_FOCUS / 2 + 1
  // While the table is in view, so is everything standing on it. Otherwise it is a close-up of what is new.
  const whole = step === undefined || stepBounds(model, step).min.y === 0
  for (const piece of model.pieces) {
    if (step !== undefined && (whole ? piece.step > step : piece.step !== step)) continue
    const matrix = placementMatrix(piece)
    const { position } = partGeometry(piece.partType).attributes
    for (let i = 0; i < position!.count; i++) {
      point.fromBufferAttribute(position!, i).applyMatrix4(matrix)
      reach = Math.max(reach, Math.hypot(point.x, point.z))
    }
  }
  return reach
}

/** Smallest height worth looking at, so a step of tiny blocks still shows its surroundings. */
const MIN_FOCUS = 5
/** How tall a build may be, next to its width and what there is to do now, to be shown whole. */
const FITS = 1

/**
 * The part of the build to look at during a step: all of it while it fits, so nothing is cut
 * off halfway, and otherwise the new pieces and what they join on to.
 */
export function stepBounds(model: FlowerModel, step: number): Box3 {
  const box = boundsOf(model.pieces.filter((piece) => piece.step === step))
  if (box.isEmpty()) return modelBounds(model)
  box.min.y = Math.max(0, Math.min(box.min.y, box.max.y - MIN_FOCUS))
  const built = boundsOf(model.pieces.filter((piece) => piece.step <= step))
  const width = Math.max(built.max.x - built.min.x, built.max.z - built.min.z)
  if (built.max.y <= FITS * Math.max(box.max.y - box.min.y, width)) {
    box.min.y = 0
    box.max.y = built.max.y
  }
  const reach = MIN_FOCUS / 2 + 1
  const sides = new Box3(new Vector3(-reach, box.min.y, -reach), new Vector3(reach, box.max.y, reach))
  for (const piece of model.pieces) {
    const own = piece.step <= step ? pieceBounds(piece) : null
    if (!own || own.max.y <= box.min.y) continue
    sides.expandByPoint(own.min.setY(box.min.y)).expandByPoint(own.max.setY(box.max.y))
  }
  return box.union(sides)
}

/** The way a piece comes in: down on to studs, or inwards for a petal's ball joint. */
export function approach(piece: PieceData): Vector3 {
  if (partDefinition(piece.partType).footprint) return new Vector3(0, 1, 0)
  return new Vector3(1, 0, 0).transformDirection(placementMatrix(piece))
}
