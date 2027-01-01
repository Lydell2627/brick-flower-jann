import { Sphere, Vector3, type PerspectiveCamera } from 'three'
import { pieceBounds } from '../models/bounds'
import type { Place } from '../models/placing'
import type { Point } from '../state/buildStore'

/** Smallest catch radius in pixels: about half a fingertip-sized target. */
const MIN_CATCH = 30
/** Largest, when places can be wrong: letting go of a big block nearby should not count as a decision. */
const MAX_CATCH = 44
/** A right place catches from further off, and wins when it is nearly a tie: a finger is not a pair of tweezers. */
const HELPFUL = 0.6
/** With nothing wrong to choose, anywhere near will do. */
const CARELESS = 3
/** Two places this close together on screen count as the same, and the nearer one wins. */
const SAME = 9

const sphere = new Sphere()
const spot = new Vector3()

/**
 * The place nearest a point on screen, if it is close enough to catch the block.
 * Working on screen rather than in space keeps small and far-side places easy to hit.
 */
export function placeAt(
  point: Point,
  places: readonly Place[],
  camera: PerspectiveCamera,
  size: { width: number; height: number },
): Place | null {
  const pixelsAtOne = size.height / 2 / Math.tan((camera.fov * Math.PI) / 360)
  const strict = places.some(({ right }) => !right)
  let best: Place | null = null
  let bestDistance = Infinity
  let bestDepth = Infinity
  for (const place of places) {
    pieceBounds(place.piece).getBoundingSphere(sphere)
    const depth = camera.position.distanceTo(sphere.center)
    const generous = Math.max(MIN_CATCH, ((sphere.radius * pixelsAtOne) / depth) * 0.85)
    const catchRadius = strict ? Math.min(generous, MAX_CATCH) : generous * CARELESS
    spot.copy(sphere.center).project(camera)
    const x = ((spot.x + 1) / 2) * size.width
    const y = ((1 - spot.y) / 2) * size.height
    const distance = Math.hypot(point.x - x, point.y - y) * (strict && place.right ? HELPFUL : 1)
    if (distance > catchRadius) continue
    const nearer = Math.abs(distance - bestDistance) < SAME ? depth < bestDepth : distance < bestDistance
    if (!nearer) continue
    best = place
    bestDistance = distance
    bestDepth = depth
  }
  return best
}

/** Lets the controls ask the running scene which place a screen point is over. */
export const aim: { placeAt: (point: Point) => Place | null } = { placeAt: () => null }
