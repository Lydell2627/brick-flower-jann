import { BufferGeometry, Float32BufferAttribute } from 'three'
import { steps } from './detail'

/** A thick, curved, leaf-like solid growing along +X. Used by petals and leaves. */
export interface BladeShape {
  /** Where the blade starts, in part space. */
  origin: readonly [x: number, y: number]
  length: number
  /** Half-width at the widest point, and at the root. */
  halfWidth: number
  rootHalfWidth: number
  /** Position of the widest point, 0 (root) to 1 (tip). */
  widestAt: number
  /** Tip shape: 0.5 is round, higher values are more pointed. */
  tip: number
  halfThickness: number
  /** Pitch of the centreline in radians, at the root and at the tip. */
  rootPitch: number
  /** Halfway along. Left out, the pitch changes evenly from root to tip. */
  midPitch?: number
  tipPitch: number
  /** How far the side edges rise above the centreline. */
  cup: number
  /** 2 gives a rounded trough, 1 gives a V-fold with a midrib. */
  cupPower: number
  /** Splits the tip into two round lobes this long, as on a cherry petal. */
  lobes?: number
  /** Fewer rings and sides, for blades too small to need them all. */
  coarse?: boolean
}

/** How much of the outline a lobed blade keeps, so its tip stays wide enough to split. */
const LOBED_OUTLINE = 0.88

export function bladeGeometry(shape: BladeShape): BufferGeometry {
  const rings = steps(shape.coarse ? 9 : 22, 5)
  const sides = steps(shape.coarse ? 12 : 20, 8)
  // width(u) = u^rise * (1-u)^tip, normalised so the peak is 1 at `widestAt`.
  const rise = (shape.tip * shape.widestAt) / (1 - shape.widestAt)
  const swell = (u: number) => u ** rise * (1 - u) ** shape.tip
  const peak = swell(shape.widestAt)

  const { rootPitch, tipPitch, midPitch = (rootPitch + tipPitch) / 2, lobes = 0 } = shape
  // The curve through all three pitches; a straight line when the middle one is their average.
  const pitchAt = (t: number) =>
    rootPitch * (1 - t) * (1 - 2 * t) + midPitch * 4 * t * (1 - t) + tipPitch * t * (2 * t - 1)

  const positions: number[] = []
  const index: number[] = []
  let x = shape.origin[0]
  let y = shape.origin[1]
  let previousU = 0

  for (let ring = 0; ring <= rings; ring++) {
    // Rings bunch up towards the tip, where the outline turns fastest.
    const u = Math.sin(((ring / rings) * Math.PI) / 2)
    const midPitch = pitchAt((u + previousU) / 2)
    const step = (u - previousU) * shape.length
    x += Math.cos(midPitch) * step
    y += Math.sin(midPitch) * step
    previousU = u

    const pitch = pitchAt(u)
    const bulge = swell(lobes ? u * LOBED_OUTLINE : u) / peak
    const root = shape.rootHalfWidth * Math.sqrt(1 - u)
    const width = Math.hypot(shape.halfWidth * bulge, root)
    const thickness = shape.halfThickness * Math.sqrt(1 - u ** 6)

    for (let side = 0; side < sides; side++) {
      const a = (side / sides) * Math.PI * 2
      // A superellipse: flat faces with rounded edges, like moulded plastic.
      const across = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.75
      const through = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6
      const lift = through * thickness + shape.cup * bulge * Math.abs(across) ** shape.cupPower
      const lobe = lobes * u ** 4 * Math.sqrt(1 - (2 * Math.abs(across) - 1) ** 2)
      positions.push(
        x + Math.cos(pitch) * lobe - Math.sin(pitch) * lift,
        y + Math.sin(pitch) * lobe + Math.cos(pitch) * lift,
        across * width,
      )
    }
  }

  for (let ring = 0; ring < rings; ring++) {
    for (let side = 0; side < sides; side++) {
      const next = (side + 1) % sides
      const a = ring * sides + side
      const b = ring * sides + next
      if (ring < rings - 1 || lobes) index.push(a, a + sides, b, b, a + sides, b + sides)
      // Without lobes, the last ring has collapsed to a point.
      else index.push(a, a + sides, b)
    }
  }
  // Close the root. It is always hidden inside the part's own connector.
  for (let side = 1; side < sides - 1; side++) index.push(0, side, side + 1)

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}
