import { BufferGeometry, Float32BufferAttribute } from 'three'
import { steps } from './detail'

/**
 * Sweeps a 2D profile around a closed outline to make a solid.
 *
 * A profile lives in (r, y) space: `r` is the distance outward from the outline
 * (0 on the outline, negative inside it) and `y` is height. It is drawn with
 * the solid on its left, so an outer wall runs upward. Bricks, round bricks,
 * rods, studs and domes are all this one function with different inputs.
 */

/** A profile corner. `fillet` rounds it; without one the edge stays crisp. */
export type Corner = readonly [r: number, y: number, fillet?: number]

interface ProfileVertex {
  r: number
  y: number
  /** Normal in profile space. */
  nr: number
  ny: number
}

/** Vertices joined smoothly. Separate strips meet at a hard edge or tangentially. */
export type Strip = ProfileVertex[]

interface OutlineVertex {
  x: number
  z: number
  nx: number
  nz: number
}

/** Returns the outline offset outward by `r`. The vertex count must not vary. */
export type Outline = (r: number) => OutlineVertex[]

export function circleOutline(radius: number, fullSegments: number): Outline {
  const segments = steps(fullSegments, 7)
  return (r) =>
    Array.from({ length: segments }, (_, i) => {
      const a = (i / segments) * Math.PI * 2
      const nx = Math.cos(a)
      const nz = Math.sin(a)
      const d = Math.max(radius + r, 0)
      return { x: nx * d, z: nz * d, nx, nz }
    })
}

/** A circle whose edge swells into round lobes, deeper the further out it is. */
export function lobedOutline(radius: number, fullSegments: number, lobes: number, depth: number): Outline {
  const segments = steps(fullSegments, lobes * 3)
  return (r) => {
    const size = Math.max(radius + r, 0)
    return Array.from({ length: segments }, (_, i) => {
      const a = (i / segments) * Math.PI * 2
      const nx = Math.cos(a)
      const nz = Math.sin(a)
      const d = size * (1 + depth * (size / radius) ** 2 * Math.cos(a * lobes))
      return { x: nx * d, z: nz * d, nx, nz }
    })
  }
}

export function roundedRectOutline(
  halfX: number,
  halfZ: number,
  radius: number,
  fullSegmentsPerCorner = 3,
): Outline {
  const segmentsPerCorner = steps(fullSegmentsPerCorner, 1)
  const signs = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ] as const
  return (r) => {
    const cornerRadius = Math.max(radius + r, 0)
    const cx = halfX + r - cornerRadius
    const cz = halfZ + r - cornerRadius
    return signs.flatMap(([sx, sz], corner) =>
      Array.from({ length: segmentsPerCorner + 1 }, (_, i) => {
        const a = ((corner + i / segmentsPerCorner) * Math.PI) / 2
        const nx = Math.cos(a)
        const nz = Math.sin(a)
        return { x: sx * cx + nx * cornerRadius, z: sz * cz + nz * cornerRadius, nx, nz }
      }),
    )
  }
}

/** Turns a polyline into smooth-shaded strips, rounding any corner with a fillet. */
export function filletProfile(corners: readonly Corner[], fullArcSteps = 2): Strip[] {
  const arcSteps = steps(fullArcSteps, 1)
  const directions = corners.slice(1).map(([r, y], i) => {
    const [pr, py] = corners[i]!
    const length = Math.hypot(r - pr, y - py)
    return { dr: (r - pr) / length, dy: (y - py) / length }
  })

  const strips: Strip[] = []
  let [startR, startY] = corners[0]!

  directions.forEach((dir, i) => {
    const normal = { nr: dir.dy, ny: -dir.dr }
    const [endR, endY, fillet = 0] = corners[i + 1]!
    const next = directions[i + 1]
    if (!fillet || !next) {
      strips.push([
        { r: startR, y: startY, ...normal },
        { r: endR, y: endY, ...normal },
      ])
      startR = endR
      startY = endY
      return
    }

    const turn = Math.atan2(dir.dr * next.dy - dir.dy * next.dr, dir.dr * next.dr + dir.dy * next.dy)
    const tangent = fillet * Math.tan(Math.abs(turn) / 2)
    const arcR = endR - dir.dr * tangent
    const arcY = endY - dir.dy * tangent
    strips.push([
      { r: startR, y: startY, ...normal },
      { r: arcR, y: arcY, ...normal },
    ])

    // The arc's centre is on the solid side of a convex corner, the open side of a concave one.
    const side = Math.sign(turn) * fillet
    const centreR = arcR - normal.nr * side
    const centreY = arcY - normal.ny * side
    const arc: Strip = []
    for (let step = 0; step <= arcSteps; step++) {
      const a = (turn * step) / arcSteps
      const nr = normal.nr * Math.cos(a) - normal.ny * Math.sin(a)
      const ny = normal.nr * Math.sin(a) + normal.ny * Math.cos(a)
      arc.push({ r: centreR + nr * side, y: centreY + ny * side, nr, ny })
    }
    strips.push(arc)
    const last = arc[arc.length - 1]!
    startR = last.r
    startY = last.y
  })
  return strips
}

/**
 * Builds the solid. The profile's two ends are closed with flat caps, so a
 * profile that already ends on the axis passes `caps: false`.
 */
export function sweep(outline: Outline, strips: readonly Strip[], caps = true): BufferGeometry {
  const positions: number[] = []
  const normals: number[] = []
  const index: number[] = []

  for (const strip of strips) {
    const base = positions.length / 3
    let count = 0
    for (const v of strip) {
      const ring = outline(v.r)
      count = ring.length
      for (const o of ring) {
        positions.push(o.x, v.y, o.z)
        normals.push(o.nx * v.nr, v.ny, o.nz * v.nr)
      }
    }
    for (let row = 0; row < strip.length - 1; row++) {
      for (let i = 0; i < count; i++) {
        const j = (i + 1) % count
        const a = base + row * count + i
        const b = base + row * count + j
        index.push(a, a + count, b, b, a + count, b + count)
      }
    }
  }

  const addCap = (v: ProfileVertex, up: boolean) => {
    const ring = outline(v.r)
    const base = positions.length / 3
    for (const o of ring) {
      positions.push(o.x, v.y, o.z)
      normals.push(0, up ? 1 : -1, 0)
    }
    // Every outline is convex, so a fan from its first vertex fills it.
    for (let i = 1; i < ring.length - 1; i++) {
      if (up) index.push(base, base + i + 1, base + i)
      else index.push(base, base + i, base + i + 1)
    }
  }
  if (caps) {
    addCap(strips[0]![0]!, false)
    addCap(strips.at(-1)!.at(-1)!, true)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setIndex(index)
  return geometry
}
