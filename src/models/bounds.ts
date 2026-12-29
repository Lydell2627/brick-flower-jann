import { Box3, Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { partGeometry } from '../parts/catalog'
import type { FlowerModel, Placement } from './types'

export function placementMatrix({ position, rotation }: Placement): Matrix4 {
  const turn = new Quaternion().setFromEuler(new Euler(...rotation))
  return new Matrix4().compose(new Vector3(...position), turn, new Vector3(1, 1, 1))
}

/** The space the finished flower fills. */
export function modelBounds(model: FlowerModel): Box3 {
  const bounds = new Box3()
  for (const piece of model.pieces) {
    const geometry = partGeometry(piece.partType)
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    bounds.union(geometry.boundingBox!.clone().applyMatrix4(placementMatrix(piece)))
  }
  return bounds
}
