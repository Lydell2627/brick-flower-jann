import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Shape } from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { bladeGeometry, type BladeShape } from './blade'
import { steps } from './detail'
import { circleOutline, filletProfile, lobedOutline, roundedRectOutline, sweep, type Corner, type Strip } from './sweep'
import {
  BEVEL,
  BRICK_HEIGHT,
  CLEARANCE,
  PLATE_HEIGHT,
  SOCKET_DEPTH,
  STUD_HEIGHT,
  STUD_RADIUS,
  WALL,
} from './units'

/*
 * Every part is one merged geometry, so a placed piece costs one draw call.
 * Parts stand on y = 0, centred on their footprint. The petal is the
 * exception: its origin is the ball joint it hinges on.
 */

const QUARTER = Math.PI / 2
const STUD_SEGMENTS = 18
const ROUND_SEGMENTS = 40

function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts)
  parts.forEach((part) => part.dispose())
  merged.computeBoundingSphere()
  return merged
}

export type Point = readonly [x: number, y: number, z: number]

function stud([x, y, z]: Point): BufferGeometry {
  // Sunk slightly into the part so there is never a gap over a bevelled edge.
  const profile = filletProfile([
    [0, y - BEVEL],
    [0, y + STUD_HEIGHT, 0.04],
    [-STUD_RADIUS, y + STUD_HEIGHT],
  ])
  // Stop at the end of the fillet; the flat cap covers the rest.
  return sweep(circleOutline(STUD_RADIUS, STUD_SEGMENTS), profile.slice(0, 2)).translate(x, 0, z)
}

/** Where a part's studs stand, optionally limited to those that fit on a disc. */
export function studGrid(width: number, depth: number, y: number, discRadius = Infinity): Point[] {
  const centres: Point[] = []
  for (let i = 0; i < width; i++) {
    for (let j = 0; j < depth; j++) {
      const x = i - (width - 1) / 2
      const z = j - (depth - 1) / 2
      if (Math.hypot(x, z) + STUD_RADIUS <= discRadius + 0.02) centres.push([x, y, z])
    }
  }
  return centres
}

/** How far up the hollow under a part of this height goes. */
const cavityDepth = (height: number) =>
  Math.min(height - (PLATE_HEIGHT - SOCKET_DEPTH), BRICK_HEIGHT - WALL)

/** Hollow-bottomed shell profile shared by square and round bricks. */
function shellProfile(height: number, bottomBevel: number): Strip[] {
  const cavity = cavityDepth(height)
  return filletProfile([
    [-WALL, cavity],
    [-WALL, 0],
    [0, 0, bottomBevel],
    [0, height, BEVEL],
    [-BEVEL * 2, height],
  ])
}

export function brickGeometry(
  width: number,
  depth: number,
  height: number,
  studs: readonly Point[],
): BufferGeometry {
  const outline = roundedRectOutline(width / 2 - CLEARANCE, depth / 2 - CLEARANCE, BEVEL)
  return merge([sweep(outline, shellProfile(height, BEVEL)), ...studs.map(stud)])
}

/**
 * The corner studs of a 2x2 grid reach 1.007 from its centre, a hair past a
 * 2x2 round part. A slightly wider wall with a crisp lower edge hides them.
 */
const roundRadius = (diameter: number) => diameter / 2 + (diameter === 2 ? 0.012 : 0)
const roundBottomBevel = (diameter: number) => (diameter === 2 ? 0 : 0.02)

export function roundGeometry(
  diameter: number,
  height: number,
  studs: readonly Point[],
): BufferGeometry {
  const parts = [
    sweep(
      circleOutline(roundRadius(diameter), ROUND_SEGMENTS),
      shellProfile(height, roundBottomBevel(diameter)),
    ),
    ...studs.map(stud),
  ]
  // A centre tube lets an even-sized round part also sit on one central stud.
  if (diameter % 2 === 0) parts.push(centreTube(cavityDepth(height) + 0.02))
  return merge(parts)
}

function centreTube(top: number): BufferGeometry {
  const wall = 0.09
  const profile = filletProfile([
    [-wall, top],
    [-wall, 0.01],
    [0, 0.01],
    [0, top],
    [-wall, top],
  ])
  return sweep(circleOutline(STUD_RADIUS + 0.01 + wall, 14), profile, false)
}

const ROD_FLANGE = 0.5
const ROD_SHAFT = 0.32

/** A slim stem section: wide foot, thin shaft, wide head with one stud. */
export function stemRodGeometry(height: number): BufferGeometry {
  const at = (radius: number) => radius - ROD_FLANGE
  const profile: Corner[] = [
    [at(STUD_RADIUS + 0.01), SOCKET_DEPTH],
    [at(STUD_RADIUS + 0.01), 0],
    [0, 0, 0.03],
    [0, 0.2, 0.05],
    [at(ROD_SHAFT), 0.36, 0.16],
    [at(ROD_SHAFT), height - 0.36, 0.16],
    [0, height - 0.2, 0.05],
    [0, height, BEVEL],
    [-BEVEL * 2, height],
  ]
  return merge([
    sweep(circleOutline(ROD_FLANGE, 28), filletProfile(profile, 3)),
    stud([0, height, 0]),
  ])
}

const LEAF: BladeShape = {
  origin: [0.4, 0.16],
  length: 3.9,
  halfWidth: 1.08,
  rootHalfWidth: 0.2,
  widestAt: 0.48,
  tip: 0.8,
  halfThickness: 0.1,
  rootPitch: 0.6,
  tipPitch: -0.35,
  cup: 0.26,
  cupPower: 1.15,
}

/** A 1x1 round plate with a leaf growing out of its side. */
export function leafGeometry(shape: Partial<BladeShape> = {}): BufferGeometry {
  const blade = { ...LEAF, ...shape }
  return merge([
    sweep(circleOutline(0.5, 28), shellProfile(PLATE_HEIGHT, 0.02)),
    stud([0, PLATE_HEIGHT, 0]),
    bladeGeometry(blade),
  ])
}

export const PETAL_BALL_RADIUS = 0.27

export type PetalShape = Partial<Omit<BladeShape, 'origin'>> & Pick<BladeShape, 'length' | 'halfWidth'>

const PETAL: Omit<BladeShape, 'length' | 'halfWidth'> = {
  origin: [0.1, 0],
  rootHalfWidth: 0.17,
  widestAt: 0.66,
  tip: 0.5,
  halfThickness: 0.12,
  rootPitch: 0.5,
  tipPitch: -0.3,
  cup: 0.3,
  cupPower: 2,
}

function ball(radius: number, segments: number): BufferGeometry {
  const rows = steps(Math.ceil(segments * 0.6), 4)
  const strip: Strip = Array.from({ length: rows + 1 }, (_, i) => {
    const a = -Math.PI / 2 + (i / rows) * Math.PI
    const nr = Math.cos(a)
    const ny = Math.sin(a)
    return { r: (nr - 1) * radius, y: ny * radius, nr, ny }
  })
  return sweep(circleOutline(radius, segments), [strip], false)
}

/** A cupped petal on a ball joint. The ball sits at the origin and is the hinge. */
export function petalGeometry(shape: PetalShape): BufferGeometry {
  return merge([
    ball(PETAL_BALL_RADIUS, 20),
    bladeGeometry({ ...PETAL, ...shape, length: shape.length - PETAL.origin[0] }),
  ])
}

/** A smooth, studless cap. */
export function domeGeometry(diameter: number, height: number): BufferGeometry {
  const radius = roundRadius(diameter)
  const rim = 0.16
  const rows = steps(12, 4)
  const curve: Strip = Array.from({ length: rows + 1 }, (_, i) => {
    const a = (i / rows) * (Math.PI / 2)
    const nr = Math.cos(a) * (height - rim)
    const ny = Math.sin(a) * radius
    const n = Math.hypot(nr, ny)
    return {
      r: (Math.cos(a) - 1) * radius,
      y: rim + Math.sin(a) * (height - rim),
      nr: nr / n,
      ny: ny / n,
    }
  })
  const base = filletProfile([
    [-WALL, SOCKET_DEPTH],
    [-WALL, 0],
    [0, 0, roundBottomBevel(diameter)],
    [0, rim],
  ])
  return sweep(circleOutline(radius, ROUND_SEGMENTS), [...base, curve])
}

/** A tightly rolled rosebud: rings of petals, each standing a little higher than the one around it. */
export function budGeometry(diameter: number, height: number): BufferGeometry {
  const radius = roundRadius(diameter)
  const rolls = 4
  const profile: Corner[] = [
    [-WALL, SOCKET_DEPTH],
    [-WALL, 0],
    [0, 0],
  ]
  for (let roll = 0; roll < rolls; roll++) {
    const outer = (-roll / rolls) * radius
    const top = height * (0.55 + (0.45 * roll) / (rolls - 1))
    const lip = 0.1
    profile.push([outer - 0.02, top, 0.045], [outer - lip - 0.02, top, 0.045])
    if (roll < rolls - 1) profile.push([outer - radius / rolls, top - 0.22])
  }
  return sweep(circleOutline(radius, ROUND_SEGMENTS), filletProfile(profile, 3))
}


/** Four small round petals facing outward on a ball joint. */
export function floretGeometry(): BufferGeometry {
  const petals = Array.from({ length: 4 }, (_, i) =>
    bladeGeometry({
      ...PETAL,
      origin: [0.06, 0],
      length: 0.82,
      halfWidth: 0.42,
      rootHalfWidth: 0.16,
      widestAt: 0.6,
      halfThickness: 0.08,
      rootPitch: 0.35,
      tipPitch: 0,
      cup: 0.06,
      coarse: true,
    })
      // Stand the petal up to face along +X, then turn it round that axis.
      .rotateZ(-QUARTER)
      .rotateX((i + 0.5) * QUARTER)
      .translate(0.42, 0, 0),
  )
  const stalk = sweep(circleOutline(0.13, 10), filletProfile([[0, 0], [0, 0.46]])).rotateZ(-QUARTER)
  return merge([ball(PETAL_BALL_RADIUS, 14), stalk, ...petals, ball(0.15, 10).translate(0.5, 0, 0)])
}

/** An open, frilled bell on a ball joint, facing outward. */
export function bellGeometry(radius: number, length: number): BufferGeometry {
  const at = (share: number) => (share - 1) * radius
  const wall = 0.1
  const cup = filletProfile(
    [
      [at(0.2), 0.05],
      [at(0.55), length * 0.3, 0.1],
      [at(0.72), length * 0.72, 0.2],
      [at(1), length, 0.04],
      [at(1) - wall * 0.7, length + 0.05, 0.04],
      [at(0.72) - wall, length * 0.74, 0.1],
      [at(0.3), length * 0.42],
    ],
    3,
  )
  return merge([
    ball(PETAL_BALL_RADIUS, 16),
    sweep(lobedOutline(radius, 30, 5, 0.13), cup).rotateZ(-QUARTER),
    ball(radius * 0.36, 12).translate(length * 0.62, 0, 0),
  ])
}

/** A collar ringed with small buds. */
export function whorlGeometry(height: number): BufferGeometry {
  const buds = Array.from({ length: 6 }, (_, i) =>
    ball(0.25, 10)
      .translate(0.5, height * 0.5, 0)
      .rotateY((i / 6) * Math.PI * 2),
  )
  return merge([
    sweep(circleOutline(0.5, 24), shellProfile(height, 0.02)),
    stud([0, height, 0]),
    ...buds,
  ])
}

/** A 1x1 round plate with pointed leaves flaring from it. */
export function crownGeometry(): BufferGeometry {
  const leaves = Array.from({ length: 5 }, (_, i) =>
    bladeGeometry({
      ...LEAF,
      origin: [0.38, 0.14],
      length: 0.95,
      halfWidth: 0.33,
      widestAt: 0.4,
      halfThickness: 0.07,
      rootPitch: 0.35,
      tipPitch: 0.95,
      cup: 0.08,
      coarse: true,
    }).rotateY((i / 5) * Math.PI * 2),
  )
  return merge([
    sweep(circleOutline(0.5, 24), shellProfile(PLATE_HEIGHT, 0.02)),
    stud([0, PLATE_HEIGHT, 0]),
    ...leaves,
  ])
}

/** A small base with thin, ball-tipped threads standing up from it. */
export function stamenGeometry(): BufferGeometry {
  const threads = Array.from({ length: 5 }, (_, i) => {
    const length = 0.85 + (i % 2) * 0.14
    return [
      sweep(circleOutline(0.055, 8), filletProfile([[0, 0.2], [0, length]])),
      ball(0.105, 8).translate(0, length, 0),
    ].map((part) => part.rotateZ(-0.24).translate(0.08, 0, 0).rotateY((i / 5) * Math.PI * 2))
  })
  return merge([sweep(circleOutline(0.42, 24), shellProfile(PLATE_HEIGHT * 0.75, 0.02)), ...threads.flat()])
}

/* The guide, whoever it turns out to be */

/** A round, slightly squashed head with a flat crown for two antennae. */
export function headGeometry(height: number, girth: number, studs: readonly Point[]): BufferGeometry {
  const at = (radius: number) => radius - girth
  const cheeks: Strip = Array.from({ length: 11 }, (_, i) => {
    const a = -1.02 + (i / 10) * 2.06
    const [nr, ny] = [Math.cos(a), Math.sin(a)]
    return { r: (nr - 1) * girth, y: height * 0.5 + (ny * height * 0.5) / Math.sin(1.04), nr, ny }
  })
  const chin = cheeks[0]!
  const crown = cheeks.at(-1)!
  return merge([
    sweep(circleOutline(girth, 36), [
      ...filletProfile([
        [at(0.8), SOCKET_DEPTH],
        [at(0.8), 0],
        [chin.r, 0],
      ]),
      cheeks.map((point, i) => (i === 0 ? { ...point, y: 0 } : i === 10 ? { ...point, y: height } : point)),
      ...filletProfile([
        [crown.r, height],
        [at(0.1), height],
      ]),
    ]),
    ...studs.map(stud),
  ])
}

/** Something smooth and rounded that plugs into a wall: an eye, a cheek, a doorway. */
export function buttonGeometry(depth: number, tall: number, wide: number): BufferGeometry {
  return merge([ball(PETAL_BALL_RADIUS * 0.9, 12), ball(1, 22).scale(depth, tall, wide).translate(0.14, 0, 0)])
}

/** A small smile, plugging in by its middle. */
export function smileGeometry(): BufferGeometry {
  const dots = Array.from({ length: 11 }, (_, i) => {
    const a = ((i - 5) / 5) * 0.95
    return ball(0.062, 8).translate(0.1 - (1 - Math.cos(a)) * 0.16, (1 - Math.cos(a)) * 0.52, Math.sin(a) * 0.4)
  })
  return merge([ball(0.12, 8).translate(-0.04, 0, 0), ...dots])
}

/** A plump heart, standing upright in the x-y plane, about `size` across. */
export function heartGeometry(size: number, thick: number): BufferGeometry {
  const s = size / 2
  const shape = new Shape()
  shape.moveTo(0, -s)
  shape.bezierCurveTo(-s * 0.55, -s * 0.5, -s, -s * 0.12, -s, s * 0.34)
  shape.bezierCurveTo(-s, s * 0.78, -s * 0.34, s * 1.02, 0, s * 0.46)
  shape.bezierCurveTo(s * 0.34, s * 1.02, s, s * 0.78, s, s * 0.34)
  shape.bezierCurveTo(s, -s * 0.12, s * 0.55, -s * 0.5, 0, -s)
  const bevel = Math.min(thick * 0.5, s * 0.3)
  const solid = new ExtrudeGeometry(shape, {
    depth: Math.max(0.001, thick - bevel * 2),
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelOffset: -bevel * 0.8,
    bevelSegments: steps(4, 2),
    curveSegments: steps(10, 4),
  })
  solid.deleteAttribute('uv')
  solid.deleteAttribute('normal')
  const heart = mergeVertices(solid, 1e-4).translate(0, 0, -(thick - bevel * 2) / 2)
  heart.computeVertexNormals()
  return heart
}

/** A bow tie, plugging in by the back of its knot. */
export function bowGeometry(): BufferGeometry {
  const loop = (side: number) =>
    ball(0.5, 16)
      .scale(0.34, 0.72, 1)
      .rotateX(side * 0.16)
      .translate(0.2, 0, side * 0.5)
  return merge([ball(PETAL_BALL_RADIUS * 0.8, 10), loop(1), loop(-1), ball(0.24, 14).translate(0.3, 0, 0)])
}

/** A curling feeler on a round foot, with a heart on the end. */
export function antennaGeometry(): BufferGeometry {
  const pieces = 6
  const parts = [sweep(circleOutline(0.4, 20), shellProfile(PLATE_HEIGHT * 0.75, 0.02))]
  let x = 0
  let y = 0.24
  for (let i = 0; i < pieces; i++) {
    const lean = 0.05 + i * 0.19
    const length = 0.27
    parts.push(
      sweep(circleOutline(0.075, 10), filletProfile([[0, 0], [0, length + 0.03]]))
        .rotateZ(-lean)
        .translate(x, y, 0),
    )
    x += Math.sin(lean) * length
    y += Math.cos(lean) * length
  }
  parts.push(heartGeometry(0.62, 0.26).rotateZ(-0.35).translate(x + 0.08, y + 0.14, 0))
  return merge(parts)
}

const earFoot = () => sweep(circleOutline(0.4, 20), shellProfile(PLATE_HEIGHT * 0.75, 0.02))

/** A round ear leaning out from the top of a head, on a small round foot. */
export function roundEarGeometry(): BufferGeometry {
  return merge([earFoot(), ball(1, 22).scale(0.68, 0.66, 0.4).translate(0.85, 0.54, 0)])
}

/** A long, soft ear. */
export function longEarGeometry(): BufferGeometry {
  return merge([earFoot(), ball(1, 22).scale(0.47, 1.62, 0.27).rotateZ(-0.2).translate(0.42, 1.62, 0)])
}

/** A pointed ear, rounded at the tip. */
export function pointedEarGeometry(): BufferGeometry {
  const cone = filletProfile(
    [
      [-0.2, 0],
      [0, 0.12, 0.12],
      [-0.34, 0.95, 0.5],
      [-0.72, 1.5, 0.1],
    ],
    4,
  )
  return merge([earFoot(), sweep(circleOutline(0.76, 28), cone).scale(1, 1, 0.52).rotateZ(-0.34).translate(0.4, 0.12, 0)])
}

/** One side of a butterfly, standing upright: each lobe is a petal turned on edge. */
export function flutterGeometry(lobes: readonly { shape: PetalShape; turn: number }[]): BufferGeometry {
  return merge(lobes.map(({ shape, turn }) => petalGeometry(shape).rotateX(QUARTER).rotateZ(turn)))
}

/** A small spot high on the head, where the head has already curved away from its joint. */
export function browGeometry(): BufferGeometry {
  return buttonGeometry(0.4, 0.2, 0.3).rotateZ(0.5).translate(-0.18, 0, 0)
}

/** A curling tail, plugging in at its root. */
export function tailGeometry(thick: number, reach: number): BufferGeometry {
  const parts = [ball(PETAL_BALL_RADIUS * 0.9, 12)]
  let [x, y] = [0.12, 0]
  for (let i = 0; i < 9; i++) {
    const turn = 0.05 + i * 0.26
    const size = thick * (0.72 + 0.42 * Math.sin(((i + 1) / 10) * Math.PI))
    parts.push(ball(size, 14).translate(x, y, 0))
    x += Math.cos(turn) * reach
    y += Math.sin(turn) * reach
  }
  return merge(parts)
}

/** Three whiskers. */
export function whiskersGeometry(): BufferGeometry {
  const whiskers = [-0.26, 0, 0.26].map((lean) =>
    sweep(circleOutline(0.035, 6), filletProfile([[0, 0.05], [0, 0.95]])).rotateZ(-QUARTER + lean).translate(0.02, lean * 0.7, 0),
  )
  return merge([ball(PETAL_BALL_RADIUS * 0.8, 10), ...whiskers])
}

/** A heart to hold, facing outward. */
export function heldHeartGeometry(): BufferGeometry {
  return merge([ball(PETAL_BALL_RADIUS * 0.9, 10), heartGeometry(1.35, 0.5).rotateY(QUARTER).translate(0.36, 0, 0)])
}

/** A big heart standing on a short peg. */
export function heartPickGeometry(): BufferGeometry {
  return merge([
    earFoot(),
    sweep(circleOutline(0.16, 14), filletProfile([[0, 0.2], [0, 1]])),
    heartGeometry(2.3, 0.62).translate(0, 1.95, 0),
  ])
}

/* Garden things */

/** The fin of a sundial, on a 2x4 foot. */
export function gnomonGeometry(): BufferGeometry {
  const thick = 0.2
  const corners = [
    [-1.75, PLATE_HEIGHT - 0.03],
    [1.75, PLATE_HEIGHT - 0.03],
    [-1.75, 2.9],
  ] as const
  const positions: number[] = []
  const face = (...points: (readonly [number, number, number])[]) => positions.push(...points.flat())
  const at = (i: number, z: number) => [corners[i]![0], corners[i]![1], z] as const
  face(at(0, thick), at(1, thick), at(2, thick))
  face(at(0, -thick), at(2, -thick), at(1, -thick))
  for (const [i, j] of [[1, 0], [2, 1], [0, 2]] as const) {
    face(at(i, thick), at(j, thick), at(j, -thick))
    face(at(i, thick), at(j, -thick), at(i, -thick))
  }
  const fin = new BufferGeometry()
  fin.setAttribute('position', new Float32BufferAttribute(positions, 3))
  fin.computeVertexNormals()
  fin.setIndex(positions.map((_, i) => i).slice(0, positions.length / 3))
  return merge([sweep(roundedRectOutline(2 - CLEARANCE, 1 - CLEARANCE, BEVEL), shellProfile(PLATE_HEIGHT, BEVEL)), fin])
}

/** A storey of a straw hive: rope wound round and round, narrowing as it goes up. */
export function coilGeometry(bottom: number, top: number, height: number, studs: readonly Point[]): BufferGeometry {
  const ropes = 3
  const thick = height / ropes / 2
  const radiusAt = (t: number) => (top - bottom) * t ** 1.35
  const inside = filletProfile([
    [-WALL, cavityDepth(height)],
    [-WALL, 0],
    [radiusAt(0.16) - 0.02, 0],
  ])
  const wound: Strip[] = Array.from({ length: ropes }, (_, i) => {
    const middle = radiusAt((i + 0.5) / ropes)
    return Array.from({ length: 7 }, (_, j) => {
      const a = -QUARTER + (j / 6) * Math.PI
      const [nr, ny] = [Math.cos(a), Math.sin(a)]
      return { r: middle - 0.02 + nr * thick * 0.75, y: height * ((i + 0.5) / ropes) + ny * thick, nr, ny }
    })
  })
  // Each rope sits on the last; a flat ledge covers the step in between.
  const strips = wound.flatMap((rope, i) => {
    const next = wound[i + 1]
    const end = rope.at(-1)!
    return next ? [rope, [{ ...end, nr: 0, ny: 1 }, { ...next[0]!, nr: 0, ny: 1 }]] : [rope]
  })
  const parts = [sweep(circleOutline(bottom, 44), [...inside, ...strips]), ...studs.map(stud)]
  parts.push(centreTube(cavityDepth(height) + 0.02))
  return merge(parts)
}

/** A small bee on a springy wire. */
export function wireBeeGeometry(): BufferGeometry {
  const wire = [0, 1, 2, 3].map((i) =>
    sweep(circleOutline(0.05, 7), filletProfile([[0, 0], [0, 0.42]]))
      .rotateZ(-QUARTER + i * 0.3)
      .translate(0.12 + 0.4 * i - 0.035 * i * i, 0.06 * i * i, 0),
  )
  const [x, y] = [1.5, 0.72]
  return merge([
    ball(PETAL_BALL_RADIUS, 12),
    ...wire,
    ball(0.36, 14).scale(1.25, 0.92, 0.92).translate(x, y, 0),
    ball(0.24, 12).translate(x + 0.42, y + 0.06, 0),
    ball(0.3, 12).scale(0.75, 0.16, 1).rotateX(0.5).translate(x - 0.05, y + 0.42, 0.26),
    ball(0.3, 12).scale(0.75, 0.16, 1).rotateX(-0.5).translate(x - 0.05, y + 0.42, -0.26),
  ])
}

/** A little jar with a rounded lid. */
export function jarGeometry(height: number): BufferGeometry {
  const profile = filletProfile(
    [
      [-WALL, SOCKET_DEPTH],
      [-WALL, 0],
      [0, 0, 0.05],
      [0, height * 0.66, 0.12],
      [-0.13, height * 0.76, 0.05],
      [-0.05, height * 0.78, 0.03],
      [-0.05, height * 0.94, 0.05],
      [-0.2, height],
    ],
    3,
  )
  return sweep(circleOutline(0.48, 26), profile)
}

/** A square roof with a sweeping slope and turned-out eaves, gripping whatever holds it up. */
export function roofGeometry(half: number, height: number): BufferGeometry {
  const at = (reach: number) => reach - half
  const profile = filletProfile(
    [
      [at(1.8), SOCKET_DEPTH],
      [at(1.8), 0],
      [0, 0.06, 0.04],
      [0.03, 0.26, 0.05],
      [at(1.75), height * 0.42, 0.6],
      [at(0.62), height * 0.92, 0.1],
      [at(0.62), height, 0.05],
      [at(0.5), height],
    ],
    3,
  )
  return merge([sweep(roundedRectOutline(half, half, 0.34, 3), profile), stud([0, height, 0])])
}

/** Puffs of leaves, for a tree made of bricks. `x` runs outward from the middle of the tree. */
const PUFFS = [
  [1.55, 0.15, 0, 0.86],
  [1.15, 0.5, 0.62, 0.62],
  [1.15, 0.46, -0.62, 0.62],
  [2.1, 0.05, 0.45, 0.58],
  [2.1, 0.1, -0.45, 0.58],
] as const

/** A leafy branch on a ball joint. */
export function boughGeometry(): BufferGeometry {
  const branch = sweep(circleOutline(0.17, 10), filletProfile([[0, 0], [0, 1.2]])).rotateZ(-QUARTER + 0.08)
  return merge([ball(PETAL_BALL_RADIUS, 14), branch, ...PUFFS.map(([x, y, z, r]) => ball(r, 16).translate(x, y, z))])
}

/** The crown of a brick tree, on a 2x2 round foot. */
export function canopyGeometry(height: number): BufferGeometry {
  const puffs = [
    ball(1.12, 20).translate(0, height * 0.62, 0),
    ...Array.from({ length: 5 }, (_, i) =>
      ball(0.7, 16)
        .translate(0.88, height * 0.45 + (i % 2) * 0.24, 0)
        .rotateY((i / 5) * Math.PI * 2),
    ),
  ]
  return merge([sweep(circleOutline(roundRadius(2), ROUND_SEGMENTS), shellProfile(PLATE_HEIGHT, 0)), ...puffs])
}

/** A small rose on a short stem, plugging into a wall. */
export function rosetteGeometry(): BufferGeometry {
  const size = 0.62
  const at = (share: number) => (share - 1) * size
  const petals = filletProfile(
    [
      [at(0.2), 0.3],
      [at(0.8), 0.42, 0.12],
      [at(1), 0.78, 0.06],
      [at(0.86), 0.84, 0.04],
      [at(0.76), 0.66, 0.03],
      [at(0.7), 0.94, 0.04],
      [at(0.55), 0.98, 0.04],
      [at(0.47), 0.74, 0.03],
      [at(0.4), 1.06, 0.05],
      [at(0.12), 1.1],
    ],
    2,
  )
  return merge([
    ball(PETAL_BALL_RADIUS, 14),
    sweep(circleOutline(0.11, 8), filletProfile([[0, 0], [0, 0.4]])).rotateZ(-QUARTER),
    sweep(lobedOutline(size, 30, 5, 0.08), petals).rotateZ(-QUARTER),
  ])
}

/** A lily pad: a small round foot, and a wide floating leaf with a slice cut out of it. */
export function lilyPadGeometry(radius: number): BufferGeometry {
  const slit = 0.2
  const shape = new Shape()
  shape.moveTo(0.5, 0)
  shape.lineTo(Math.cos(slit) * radius, Math.sin(slit) * radius)
  shape.absarc(0, 0, radius, slit, Math.PI * 2 - slit, false)
  shape.lineTo(0.5, 0)
  const leaf = new ExtrudeGeometry(shape, { depth: 0.05, bevelThickness: 0.045, bevelSize: 0.05, bevelOffset: -0.05, bevelSegments: steps(3, 1), curveSegments: steps(34, 10) })
  leaf.deleteAttribute('uv')
  leaf.deleteAttribute('normal')
  const pad = mergeVertices(leaf, 1e-4)
  // Lying flat, and turned up a little all round its edge.
  pad.rotateX(-QUARTER)
  const { position } = pad.attributes
  for (let i = 0; i < position!.count; i++) {
    const out = Math.hypot(position!.getX(i), position!.getZ(i)) / radius
    position!.setY(i, position!.getY(i) + 0.27 + 0.12 * out ** 4)
  }
  pad.computeVertexNormals()
  const ribs = Array.from({ length: 7 }, (_, i) =>
    ball(1, 10).scale(radius * 0.34, 0.03, 0.045).translate(radius * 0.52, 0.34, 0).rotateY(0.62 + (i / 6) * (Math.PI * 2 - 1.24)),
  )
  return merge([sweep(circleOutline(1 - CLEARANCE, ROUND_SEGMENTS), shellProfile(0.3, 0.03)), pad, ...ribs, stud([0, PLATE_HEIGHT, 0])])
}

/** A brass telescope on a fork, looking up at the sky towards +x. */
export function telescopeGeometry(): BufferGeometry {
  const up = 0.62
  const tube = (radius: number, from: number, to: number, bevel = 0.04) =>
    sweep(circleOutline(radius, 30), filletProfile([[-radius + 0.02, from], [0, from, bevel], [0, to, bevel], [-0.09, to], [-0.09, to - 0.16]]))
  const barrel = [
    tube(0.62, -0.6, 1.5),
    tube(0.7, -0.66, -0.42),
    tube(0.7, 1.3, 1.52),
    tube(0.5, -1.55, -0.5),
    tube(0.56, -1.02, -0.86),
    tube(0.38, -2.15, -1.45),
    tube(0.46, -2.32, -2.1),
  ].map((part) => part.rotateZ(-QUARTER + up).translate(0, 1.72, 0))
  const fork = [-1, 1].map((side) =>
    sweep(roundedRectOutline(0.2, 0.09, 0.05), filletProfile([[0, PLATE_HEIGHT * 0.7], [0, 1.9, 0.05], [-0.1, 1.9]])).translate(0, 0, side * 0.78),
  )
  const pins = [-1, 1].map((side) => ball(0.17, 14).translate(0, 1.72, side * 0.88))
  return merge([sweep(circleOutline(1 - CLEARANCE, ROUND_SEGMENTS), shellProfile(PLATE_HEIGHT, 0.03)), centreTube(SOCKET_DEPTH + 0.02), ...fork, ...pins, ...barrel])
}
