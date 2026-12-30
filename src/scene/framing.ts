import { MathUtils, type Box3 } from 'three'

/** The space a view must contain, centred on `centerY`. */
export interface Framing {
  width: number
  height: number
  centerY: number
  /** Camera angle from straight up, in degrees. */
  polar: number
  azimuth: number
}

/**
 * A three-quarter view with breathing room. `reach` is how far the subject sticks out from the
 * centre line: it can be turned to any side, so that much must fit all round.
 */
export function frameBounds(bounds: Box3, reach: number, polar = 62): Framing {
  const tall = bounds.max.y - bounds.min.y
  const angle = MathUtils.degToRad(polar)
  return {
    width: reach * 2 * 1.15,
    height: (tall * Math.sin(angle) + 2 * reach * Math.cos(angle)) * 1.1,
    centerY: (bounds.min.y + bounds.max.y) / 2,
    polar,
    azimuth: 25,
  }
}
