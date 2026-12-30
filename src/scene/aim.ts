import { Sphere, Vector3, type PerspectiveCamera } from 'three'
import { pieceBounds } from '../models/bounds'
import type { PieceData } from '../models/types'
import type { Point } from '../state/buildStore'

/** Smallest catch radius in pixels: about half a fingertip-sized target. */
const MIN_CATCH = 30

const sphere = new Sphere()
const spot = new Vector3()

/**
 * The open spot nearest a point on screen, if it is close enough to catch the block.
 * Working on screen rather than in space keeps small and far-side spots easy to hit.
 */
export function spotAt(
  point: Point,
  spots: readonly PieceData[],
  camera: PerspectiveCamera,
  size: { width: number; height: number },
): PieceData | null {
  const pixelsAtOne = size.height / 2 / Math.tan((camera.fov * Math.PI) / 360)
  let best: PieceData | null = null
  let bestDistance = Infinity
  for (const piece of spots) {
    pieceBounds(piece).getBoundingSphere(sphere)
    const catchRadius = Math.max(
      MIN_CATCH,
      ((sphere.radius * pixelsAtOne) / camera.position.distanceTo(sphere.center)) * 0.85,
    )
    spot.copy(sphere.center).project(camera)
    const x = ((spot.x + 1) / 2) * size.width
    const y = ((1 - spot.y) / 2) * size.height
    const distance = Math.hypot(point.x - x, point.y - y)
    if (distance < catchRadius && distance < bestDistance) {
      best = piece
      bestDistance = distance
    }
  }
  return best
}

/** Lets the controls ask the running scene which spot a screen point would fill. */
export const aim: { spotAt: (point: Point) => PieceData | null } = { spotAt: () => null }
