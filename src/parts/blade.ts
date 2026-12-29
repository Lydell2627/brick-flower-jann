import { BufferGeometry, Float32BufferAttribute } from 'three'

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
  tipPitch: number
  /** How far the side edges rise above the centreline. */
  cup: number
  /** 2 gives a rounded trough, 1 gives a V-fold with a midrib. */
  cupPower: number
}

const RINGS = 22
const SIDES = 20

export function bladeGeometry(shape: BladeShape): BufferGeometry {
  // width(u) = u^rise * (1-u)^tip, normalised so the peak is 1 at `widestAt`.
  const rise = (shape.tip * shape.widestAt) / (1 - shape.widestAt)
  const swell = (u: number) => u ** rise * (1 - u) ** shape.tip
  const peak = swell(shape.widestAt)

  const positions: number[] = []
  const index: number[] = []
  let x = shape.origin[0]
  let y = shape.origin[1]
  let previousU = 0

  for (let ring = 0; ring <= RINGS; ring++) {
    // Rings bunch up towards the tip, where the outline turns fastest.
    const u = Math.sin(((ring / RINGS) * Math.PI) / 2)
    const pitchAt = (t: number) => shape.rootPitch + (shape.tipPitch - shape.rootPitch) * t
    const midPitch = pitchAt((u + previousU) / 2)
    const step = (u - previousU) * shape.length
    x += Math.cos(midPitch) * step
    y += Math.sin(midPitch) * step
    previousU = u

    const pitch = pitchAt(u)
    const bulge = swell(u) / peak
    const root = shape.rootHalfWidth * Math.sqrt(1 - u)
    const width = Math.hypot(shape.halfWidth * bulge, root)
    const thickness = shape.halfThickness * Math.sqrt(1 - u ** 6)

    for (let side = 0; side < SIDES; side++) {
      const a = (side / SIDES) * Math.PI * 2
      // A superellipse: flat faces with rounded edges, like moulded plastic.
      const across = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.75
      const through = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6
      const lift = through * thickness + shape.cup * bulge * Math.abs(across) ** shape.cupPower
      positions.push(x - Math.sin(pitch) * lift, y + Math.cos(pitch) * lift, across * width)
    }
  }

  for (let ring = 0; ring < RINGS; ring++) {
    for (let side = 0; side < SIDES; side++) {
      const next = (side + 1) % SIDES
      const a = ring * SIDES + side
      const b = ring * SIDES + next
      if (ring < RINGS - 1) index.push(a, a + SIDES, b, b, a + SIDES, b + SIDES)
      // The last ring has collapsed to a point.
      else index.push(a, a + SIDES, b)
    }
  }
  // Close the root. It is always hidden inside the part's own connector.
  for (let side = 1; side < SIDES - 1; side++) index.push(0, side, side + 1)

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}
