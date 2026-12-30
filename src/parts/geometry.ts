import type { BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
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

const QUARTER = Math.PI / 2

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
