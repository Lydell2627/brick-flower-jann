import type { Box3 } from 'three'

/** The space the opening view must contain, centred on `centerY`. */
export interface Framing {
  width: number
  height: number
  centerY: number
  /** Camera angle from straight up, in degrees. */
  polar: number
  azimuth: number
}

/** A three-quarter view with breathing room, for any model standing on the table. */
export function frameBounds(bounds: Box3): Framing {
  // Models spin around the centre line, so allow for their widest reach on every side.
  const reach = Math.max(bounds.max.x, -bounds.min.x, bounds.max.z, -bounds.min.z)
  return {
    width: reach * 2 * 1.08,
    height: bounds.max.y * 1.3,
    centerY: bounds.max.y * 0.5,
    polar: 62,
    azimuth: 25,
  }
}
