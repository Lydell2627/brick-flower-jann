import type { ColorName } from '../../materials/palette'
import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { at, degrees, ring, stack } from '../layout'
import type { Placement } from '../types'

/*
 * Every guide is put together the same way, from the feet up: a small round body, a big
 * round head that faces +z, and wings behind, because the garden's guide has to get about.
 */

const level = stack()
export const FOOT = level(PLATE)
const HIPS = level(PLATE)
const WAIST = level(PLATE)
export const CHEST = level(BRICK)
const NECK = level(PLATE)
export const HEAD = level(2.8)
const CROWN = level(PLATE)

/** Something on the outside, `angle` degrees round from the nose. */
export const round = (angle: number, radius: number, y: number, tilt = 0): Placement =>
  ring({ count: 1, radius, y, stagger: ((270 + angle + 360) % 360) / 360, tilt })[0]!

/** Something on the chest or the head, which bulges out further. */
export const onChest = (angle: number, up: number, tilt = 0) => round(angle, 1.1, CHEST + up, tilt)
export const onHead = (angle: number, up: number, out = 1.95) => round(angle, out, HEAD + up)

/** Plugged into the back, but reaching out to the side: a wing that can be seen from the front. */
export function behind(side: 1 | -1, up: number, sweep = 16, from = 148): Placement {
  const { position } = onChest(side * from, up)
  return { position, rotation: [0, degrees(side > 0 ? sweep : 180 - sweep), 0] }
}

/** Two things standing on top of the head, each leaning out to its own side. */
export const onTop = (turn = 0): [right: Placement, left: Placement] => [
  { position: [0.5, CROWN, 0], rotation: [0, degrees(-turn), 0] },
  { position: [-0.5, CROWN, 0], rotation: [0, degrees(180 + turn), 0] },
]

/** Feet, two bands, a chest and a collar. */
export const body = (feet: ColorName, hips: ColorName, waist: ColorName, chest: ColorName, neck: ColorName) =>
  [
    { partType: 'jumper2x2', color: feet, ...at(FOOT) },
    { partType: 'roundPlate2x2', color: hips, ...at(HIPS) },
    { partType: 'roundPlate2x2', color: waist, ...at(WAIST) },
    { partType: 'round2x2', color: chest, ...at(CHEST) },
    { partType: 'roundPlate2x2', color: neck, ...at(NECK) },
  ] as const

export const head = (color: ColorName) => ({ partType: 'beeHead', color, ...at(HEAD) }) as const
