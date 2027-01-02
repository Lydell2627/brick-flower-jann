import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Matrix4,
  Mesh,
  Sphere,
  Vector3,
  type IUniform,
} from 'three'
import { PALETTE } from '../materials/palette'
import { isPetal } from '../models/bloom'
import { seeded } from '../models/pile'
import type { FlowerModel } from '../models/types'
import { natural } from './air'
import { between, fromPath, ground, inPond, mix, onSpot, shade, SPOT_NAMES, type Bed } from './land'
import { instanced } from './nature'

/*
 * The real flowers that come up round each brick one: soft, matt and slightly different
 * every time, next to its shiny plastic.
 */

/** A ring of petals. Lengths are in flower heads; angles are up from level, in radians. */
interface Ring {
  petals: number
  length: number
  width: number
  /** Pitch of an open petal at its base, and how much that changes by the tip. */
  open: number
  curl?: number
  /** Distance from the middle, and height on the head. */
  from?: number
  up?: number
  /** Uses the second set of colours. */
  inner?: boolean
}

/** How a kind of wild flower grows. */
interface Wild {
  /** Shortest and tallest, in metres. */
  height: readonly [number, number]
  /** Size of the head as a share of the height. */
  head: number
  colors: readonly string[]
  inner?: readonly string[]
  heart: string
  /** Radius of the heart, in heads. */
  heartSize: number
  rings: readonly Ring[]
  /** Blossoms up the stem instead of one head at the top. */
  spike?: { rows: number; around: number; from: number; size: number }
  /** How far the head turns to look at you, in radians. */
  nod?: number
  leaves?: number
}

const round = (petals: number, more: Partial<Ring> = {}): Ring => ({ petals, length: 1, width: 0.5, open: 0.25, curl: -0.3, from: 0.12, ...more })

const DAISY = { height: [0.34, 0.6], head: 0.23, heartSize: 0.3, nod: 0.75 } as const

/** By flower id. A flower that is not here grows a wild cousin in its own petal colours. */
const WILD: Record<string, readonly Wild[]> = {
  'little-violet': [
    { height: [0.2, 0.36], head: 0.34, colors: ['#5a3fae', '#7a5bd0', '#8f74dd'], heart: '#ffc933', heartSize: 0.16, nod: 0.9, rings: [round(5, { width: 0.62, from: 0.06 })] },
  ],
  'moth-orchid': [
    {
      height: [0.4, 0.66], head: 0.19, colors: ['#d6408f', '#e87bb3', '#f3b1cf'], inner: ['#8c2468'], heart: '#ffd76a', heartSize: 0.12, nod: 1.05,
      rings: [round(3, { width: 0.42 }), round(2, { width: 0.98, length: 1.05, up: 0.03 }), round(1, { inner: true, length: 0.5, width: 0.34, open: 0.7, up: 0.05 })],
    },
  ],
  'california-poppy': [
    { height: [0.32, 0.58], head: 0.27, colors: ['#ff8a1c', '#ff9f2e', '#f5700f'], heart: '#f2c21c', heartSize: 0.17, nod: 0.35, rings: [round(4, { width: 1.02, open: 0.95, curl: -0.75, from: 0.05 })] },
  ],
  lavender: [
    { height: [0.42, 0.72], head: 0.3, colors: ['#8a68c8', '#a184db', '#6f50b3'], heart: '#8a68c8', heartSize: 0, rings: [], spike: { rows: 7, around: 5, from: 0.55, size: 0.085 }, nod: 0 },
  ],
  'pink-daisy': [{ ...DAISY, colors: ['#e0408f', '#ee6cab', '#f4a0c6'], heart: '#ffbe1e', rings: [round(13, { width: 0.2 })] }],
  sunflower: [
    { height: [0.72, 1.15], head: 0.2, colors: ['#ffc219', '#ffb00a', '#ffd34a'], heart: '#4a2a14', heartSize: 0.44, nod: 0.95, leaves: 4, rings: [round(13, { width: 0.26, from: 0.34, length: 0.8 }), round(12, { width: 0.24, from: 0.34, length: 0.68, open: 0.5, up: 0.03 })] },
  ],
  snapdragon: [
    { height: [0.5, 0.85], head: 0.3, colors: ['#b72a7e', '#e2559f', '#f3a0c4', '#8b2570'], heart: '#ffd76a', heartSize: 0, rings: [], spike: { rows: 7, around: 4, from: 0.5, size: 0.125 }, nod: 0 },
  ],
  'red-rose': [
    {
      height: [0.45, 0.75], head: 0.17, colors: ['#c81f2e', '#a81526', '#d93c44'], inner: ['#8f1020', '#a81526'], heart: '#6d0a18', heartSize: 0.24, nod: 0.55, leaves: 4,
      rings: [round(5, { width: 0.95, open: 0.35, curl: -0.1 }), round(5, { width: 0.85, length: 0.86, open: 0.85, curl: 0.1, up: 0.05 }), round(4, { inner: true, width: 0.75, length: 0.7, open: 1.2, curl: 0.35, up: 0.08 })],
    },
  ],
  // Still in bud, among a few in pink.
  rosebuds: [
    {
      height: [0.5, 0.9], head: 0.13, colors: ['#c81f2e', '#a81526', '#e2607f'], inner: ['#8f1020', '#c23a58'], heart: '#6d0a18', heartSize: 0.3, nod: 0.3, leaves: 4,
      rings: [round(5, { width: 0.95, open: 1.05, curl: 0.3 }), round(4, { inner: true, width: 0.8, length: 0.95, open: 1.3, curl: 0.4, up: 0.06 })],
    },
  ],
  'cherry-blossom': [
    { height: [0.26, 0.5], head: 0.28, colors: ['#ffd3df', '#ffe6ec', '#f9b3c7'], heart: '#d9477f', heartSize: 0.15, nod: 0.7, rings: [round(5, { width: 0.76, from: 0.05 })] },
  ],
  aster: [
    { ...DAISY, height: [0.36, 0.64], colors: ['#7b58c9', '#9c7ee0', '#6242b0'], inner: ['#b9a0ee', '#a68be6'], heart: '#f0cf3a', heartSize: 0.24, rings: [round(15, { width: 0.16 }), round(11, { inner: true, width: 0.15, length: 0.72, open: 0.65, up: 0.04 })] },
  ],
  'white-daisies': [{ ...DAISY, colors: ['#fbf8ee', '#f3eee0', '#fffdf6'], heart: '#ffbf1a', heartSize: 0.32, rings: [round(13, { width: 0.22 })] }],
  'tulip-trio': [
    {
      height: [0.42, 0.7], head: 0.21, colors: ['#e2323a', '#ff8a2a', '#de3f91', '#ffc02a'], heart: '#4d3a1c', heartSize: 0.12, nod: 0.12, leaves: 3,
      rings: [round(3, { width: 0.92, length: 1.15, open: 1.0, curl: 0.62, from: 0.1 }), round(3, { width: 0.88, length: 1.12, open: 1.08, curl: 0.6, from: 0.06, up: 0.02 })],
    },
  ],
  'coral-bloom': [
    { ...DAISY, head: 0.26, colors: ['#ff6a55', '#f9836b', '#ef4f48'], inner: ['#ffb0ba', '#ff97a6'], heart: '#ffca2e', rings: [round(9, { width: 0.42 }), round(8, { inner: true, width: 0.36, length: 0.7, open: 0.7, up: 0.05 })] },
  ],
  'grand-dahlia': [
    {
      height: [0.5, 0.82], head: 0.2, colors: ['#8f2f86', '#a83a94', '#74296f'], inner: ['#b48ae6', '#9c6bd8'], heart: '#ffd24a', heartSize: 0.18, nod: 0.75, leaves: 4,
      rings: [round(11, { width: 0.34, open: 0.05 }), round(10, { width: 0.32, length: 0.85, open: 0.45, up: 0.05 }), round(8, { inner: true, width: 0.28, length: 0.62, open: 0.9, up: 0.09 })],
    },
  ],
}
WILD['grand-bouquet'] = ['tulip-trio', 'red-rose', 'aster', 'white-daisies', 'sunflower', 'california-poppy', 'coral-bloom'].flatMap(
  (id) => WILD[id]!,
)

export function wildFor(flower: FlowerModel): readonly Wild[] {
  const known = WILD[flower.id]
  if (known) return known
  const seen = new Set(flower.pieces.filter(isPetal).map(({ color }) => PALETTE[color]))
  const [first = PALETTE.pink, second = first] = [...seen]
  return [{ ...DAISY, colors: [first], inner: [second], heart: PALETTE.sunshine, rings: [round(9, { width: 0.4 }), round(7, { inner: true, width: 0.32, length: 0.7, open: 0.65, up: 0.04 })] }]
}

/* Shapes. `position` is the open flower, `aShut` the same point while still in bud. */

/** What a point is painted with. */
const GREEN = 0
const PETAL = 1
const INNER = 2
const HEART = 3

interface Sketch {
  open: number[]
  shut: number[]
  paint: number[]
  index: number[]
}

/**
 * Petal outlines: how far along each row is, and its share of the full width. There are
 * thousands of petals, so only broad ones are worth a rounded edge and a cupped middle.
 */
const OUTLINES = {
  broad: { reach: [0, 0.48, 0.84, 1], width: [0.24, 0.92, 0.86, 0.1], lanes: [-1, 0, 1] },
  slim: { reach: [0, 0.62, 1], width: [0.3, 1, 0.34], lanes: [-1, 1] },
  bud: { reach: [0, 0.5, 1], width: [0, 1, 0], lanes: [-1, 1] },
}

function petal(sketch: Sketch, ring: Ring, angle: number, place: Matrix4, outline = ring.width > 0.5 ? OUTLINES.broad : OUTLINES.slim) {
  const start = sketch.open.length / 3
  const { reach: REACH, width: OUTLINE, lanes } = outline
  const points = (pitch: number, curl: number, narrow: number, from: number) => {
    let x = from
    let y = ring.up ?? 0
    let before = 0
    return REACH.map((reach, row) => {
      const angleHere = pitch + curl * ((reach + before) / 2)
      x += Math.cos(angleHere) * (reach - before) * ring.length
      y += Math.sin(angleHere) * (reach - before) * ring.length
      before = reach
      return lanes.map((lane) => {
        const side = lane * ring.width * 0.5 * OUTLINE[row]! * narrow
        // Edges lift into a shallow cup.
        const lift = Math.abs(lane) * ring.width * OUTLINE[row]! * (0.16 + (1 - narrow) * 0.5)
        return new Vector3(x - Math.sin(angleHere) * lift, y + Math.cos(angleHere) * lift, side)
      })
    })
  }
  const spin = new Matrix4().makeRotationY(angle)
  const add = (list: number[], rows: Vector3[][]) =>
    rows.flat().forEach((point) => {
      point.applyMatrix4(spin).applyMatrix4(place)
      list.push(point.x, point.y, point.z)
    })
  add(sketch.open, points(ring.open, ring.curl ?? 0, 1, ring.from ?? 0.1))
  add(sketch.shut, points(1.42, 0.12, 0.5, (ring.from ?? 0.1) * 0.55))
  REACH.forEach((reach) =>
    lanes.forEach((lane) => sketch.paint.push(ring.inner ? INNER : PETAL, 0.68 + reach * 0.42 - (1 - Math.abs(lane)) * 0.08)),
  )
  for (let row = 0; row < REACH.length - 1; row++) {
    for (let i = 0; i < lanes.length - 1; i++) {
      const a = start + row * lanes.length + i
      const b = a + lanes.length
      // Rows that come to a point need one triangle, not two.
      if (OUTLINE[row] !== 0) sketch.index.push(a, a + 1, b)
      if (OUTLINE[row + 1] !== 0) sketch.index.push(a + 1, b + 1, b)
    }
  }
}

/** Points that look the same in bud and in flower. */
function fixed(sketch: Sketch, points: readonly (readonly [number, number, number])[], paint: number, shades: readonly number[], faces: readonly number[], shutScale?: (p: Vector3) => Vector3) {
  const start = sketch.open.length / 3
  points.forEach(([x, y, z], i) => {
    sketch.open.push(x, y, z)
    const shut = shutScale ? shutScale(new Vector3(x, y, z)) : new Vector3(x, y, z)
    sketch.shut.push(shut.x, shut.y, shut.z)
    sketch.paint.push(paint, shades[i % shades.length]!)
  })
  sketch.index.push(...faces.map((i) => i + start))
}

function shapeOf(wild: Wild): BufferGeometry {
  const sketch: Sketch = { open: [], shut: [], paint: [], index: [] }

  // Stem: a thin three-sided stalk with a gentle curve, one unit tall.
  const levels = [0, 0.5, 1]
  const bow = (y: number) => Math.sin(y * Math.PI) * 0.035
  const thick = 0.0125
  fixed(
    sketch,
    levels.flatMap((y) => [0, 1, 2].map((s) => [bow(y) + Math.cos(s * 2.094) * thick, y, Math.sin(s * 2.094) * thick] as const)),
    GREEN,
    levels.flatMap((y) => Array(3).fill(0.55 + y * 0.45) as number[]),
    [0, 1].flatMap((l) => [0, 1, 2].flatMap((s) => {
      const a = l * 3 + s
      const b = l * 3 + ((s + 1) % 3)
      return [a, a + 3, b, b, a + 3, b + 3]
    })),
  )

  // Leaves: long, folded and arching.
  const leaves = wild.leaves ?? 2
  for (let i = 0; i < leaves; i++) {
    const angle = i * 2.4 + 0.5
    const y = 0.04 + (i / leaves) * 0.42
    const long = 0.34 - i * 0.03
    const wide = 0.05
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    const at = (out: number, up: number, side: number) => [c * out - s * side, y + up, s * out + c * side] as const
    fixed(
      sketch,
      [at(0, 0, 0), at(long * 0.5, long * 0.42, -wide), at(long * 0.5, long * 0.36, 0), at(long * 0.5, long * 0.42, wide), at(long, long * 0.34, 0)],
      GREEN,
      [0.6, 0.95, 0.8, 0.95, 1.15],
      [0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4],
    )
  }

  const place = new Matrix4()
    .makeTranslation(0, 1, 0)
    .multiply(new Matrix4().makeRotationX(wild.nod ?? 0))
    .multiply(new Matrix4().makeScale(wild.head, wild.head, wild.head))

  if (wild.spike) {
    const { rows, around, from, size } = wild.spike
    for (let row = 0; row < rows; row++) {
      const t = row / (rows - 1)
      const y = mix(from, 1.06, t)
      const scale = size * (1.15 - t * 0.62)
      for (let i = 0; i < around; i++) {
        petal(
          sketch,
          { petals: 1, length: 1, width: 0.86, open: 0.1 + t * 0.9, curl: 0.35, from: 0.12, inner: false },
          ((i + (row % 2) * 0.5) / around) * Math.PI * 2,
          new Matrix4().makeTranslation(bow(Math.min(y, 1)), y, 0).multiply(new Matrix4().makeScale(scale, scale, scale)),
          OUTLINES.bud,
        )
      }
    }
  }
  wild.rings.forEach((ring, r) => {
    for (let i = 0; i < ring.petals; i++) {
      // An orchid's wings sit level; everything else is spaced evenly, each ring half a step on.
      const angle = ring.petals === 2 ? [0.12, Math.PI - 0.12][i]! : ring.petals === 1 ? -Math.PI / 2 : ((i + (r % 2) * 0.5) / ring.petals) * Math.PI * 2 + (ring.petals === 3 ? Math.PI / 2 : 0)
      petal(sketch, ring, angle, place)
    }
  })

  if (wild.heartSize > 0) {
    // A low six-sided dome.
    const r = wild.heartSize
    const dome = [
      ...[0, 1, 2, 3, 4, 5].map((i) => [Math.cos((i * Math.PI) / 3) * r, 0.02, Math.sin((i * Math.PI) / 3) * r] as const),
      ...[0, 1, 2, 3, 4, 5].map((i) => [Math.cos((i * Math.PI) / 3) * r * 0.66, r * 0.46, Math.sin((i * Math.PI) / 3) * r * 0.66] as const),
      [0, r * 0.6, 0] as const,
    ].map((p) => new Vector3(...p).applyMatrix4(place).toArray() as [number, number, number])
    fixed(
      sketch,
      dome,
      HEART,
      [...Array(6).fill(0.62), ...Array(6).fill(0.95), 1.12] as number[],
      [0, 1, 2, 3, 4, 5].flatMap((i) => {
        const n = (i + 1) % 6
        return [i, i + 6, n, n, i + 6, n + 6, i + 6, 12, n + 6]
      }),
    )
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(sketch.open, 3))
  geometry.setAttribute('aShut', new Float32BufferAttribute(sketch.shut, 3))
  geometry.setAttribute('aPaint', new Float32BufferAttribute(sketch.paint, 2))
  geometry.setIndex(sketch.index)
  geometry.computeVertexNormals()
  return geometry
}

/* Planting */

export interface Patch {
  meshes: Mesh[]
  /** Seconds since the patch was sown. Flowers nearest the middle come up first. */
  age: IUniform<number>
  /** Where the open flowers are, for butterflies to visit. */
  heads: Vector3[]
}

/** Long enough ago that everything is out. */
export const GROWN = 1000
/** Seconds from the first shoot until the last flower has opened. */
export const GROW_TIME = 4.6

/** Metres of grass left open round anything built, and in front of it, so that flowers don't grow over its face. */
const ROOM = 0.34

/** Hundreds of wild flowers around one brick flower. */
export function patch(flower: FlowerModel, bed: Bed, count: number): Patch {
  const kinds = wildFor(flower)
  const random = seeded(`patch ${flower.id}`)
  const age = { value: GROWN }
  const heads: Vector3[] = []
  const meshes = kinds.map((wild) => {
    const places: number[] = []
    const grows: number[] = []
    const tones: number[] = []
    const inners: number[] = []
    const shades: number[] = []
    const share = Math.round(count / kinds.length)
    for (let made = 0, tries = 0; made < share && tries < share * 6; tries++) {
      const far = 0.62 + (bed.radius - 0.35) * random() ** 0.72
      const angle = random() * Math.PI * 2
      const x = bed.x + Math.cos(angle) * far
      const z = bed.z + Math.sin(angle) * far
      if (fromPath(x, z) < 0.72 + random() * 0.4 || inPond(x, z) > -0.08 || SPOT_NAMES.some((name) => onSpot(name, x, z, ROOM) || onSpot(name, x - ROOM * 0.8, z - ROOM * 1.5, 0))) continue
      const height = mix(wild.height[0], wild.height[1], random()) * mix(1.05, 0.72, between(far / bed.radius, 0.55, 1.1))
      const y = ground(x, z)
      places.push(x, y - 0.02, z, height)
      // Mostly turned towards the path and whoever is walking on it.
      const look = Math.atan2(1.6 * Math.sign(-x || 1) * 0.35, 1) + (random() - 0.5) * 1.9
      grows.push((far - 0.62) * 1.15 + random() * 0.75, look, random(), (random() - 0.5) * 0.3)
      const c = new Color(wild.colors[Math.floor(random() * wild.colors.length)]!).multiplyScalar(0.86 + random() * 0.24)
      const inner = wild.inner ?? wild.colors
      const d = new Color(inner[Math.floor(random() * inner.length)]!).multiplyScalar(0.9 + random() * 0.2)
      tones.push(c.r, c.g, c.b)
      inners.push(d.r, d.g, d.b)
      shades.push(shade(x, z))
      if (made % 9 === 0) heads.push(new Vector3(x, y + height, z))
      made++
    }
    const geometry = instanced(shapeOf(wild), places.length / 4, {
      iPlace: { size: 4, data: places },
      iGrow: { size: 4, data: grows },
      iTone: { size: 3, data: tones },
      iInner: { size: 3, data: inners },
      aShade: { size: 1, data: shades },
    })
    geometry.boundingSphere = new Sphere(new Vector3(bed.x, ground(bed.x, bed.z) + 0.5, bed.z), bed.radius + 1.2)
    const mesh = new Mesh(
      geometry,
      natural({
        twoSided: true,
        vivid: true,
        uniforms: { uAge: age, uHeart: { value: new Color(wild.heart) } },
        head: /* glsl */ `
          attribute vec3 aShut;
          attribute vec2 aPaint;
          attribute vec4 iPlace;
          attribute vec4 iGrow;
          attribute vec3 iTone;
          attribute vec3 iInner;
          uniform float uAge;
          uniform vec3 uHeart;

          /** Springs up a little too far, then settles. */
          float springing(float t) {
            float u = clamp(t, 0.0, 1.0) - 1.0;
            return 1.0 + 2.4 * u * u * u + 1.4 * u * u;
          }
        `,
        body: /* glsl */ `
          float since = uAge - iGrow.x;
          float risen = since <= 0.0 ? 0.0 : springing(since / 1.2);
          float opened = smoothstep(0.0, 1.0, (since - 0.75) / 1.35);
          vec3 at = mix(aShut, position, opened);
          float up = at.y;
          // Stems shoot up first; heads swell as they open.
          float swell = aPaint.x < 0.5 ? 1.0 : 0.55 + 0.45 * opened;
          at.xz = mix(vec2(0.0), at.xz, swell);
          at *= iPlace.w * vec3(sqrt(risen), risen, sqrt(risen));
          at.xz = turned(iGrow.y) * at.xz;
          vec2 push = (windAt(iPlace.xz, iGrow.z) * 0.42 + rippleAt(iPlace.xz) * 0.8 + vec2(iGrow.w, iGrow.w * 0.5)) * iPlace.w;
          at.xz += push * up * up;
          at.y -= dot(push, push) * up * up * 0.6;
          vPlace = iPlace.xyz + at;
          vec3 n = normal;
          n.xz = turned(iGrow.y) * n.xz;
          vFacing = aPaint.x < 0.5 ? normalize(n + vec3(0.0, 0.6, 0.0)) : normalize(n + vec3(0.0, 0.35, 0.25));
          vec3 paint = aPaint.x < 0.5 ? vec3(0.10, 0.19, 0.04) : aPaint.x < 1.5 ? iTone : aPaint.x < 2.5 ? iInner : uHeart;
          vTone = paint * aPaint.y;
          vThrough = aPaint.x < 0.5 ? 0.35 : aPaint.x < 2.5 ? 0.62 : 0.0;
        `,
      }),
    )
    mesh.name = 'wild'
    return mesh
  })
  return { meshes, age, heads }
}
