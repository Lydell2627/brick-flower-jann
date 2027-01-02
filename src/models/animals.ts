import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../parts/units'
import { at, degrees, moved, ring, stack } from './layout'
import type { Placement } from './types'

/*
 * Small animals that sit somewhere: feet, a chest and a big round head that faces +z. The
 * guide has its own, sturdier body in `guides/body.ts`.
 */

export interface Spot {
  x?: number
  z?: number
  /** Turns the whole animal, in degrees from facing +z. */
  turn?: number
}

/** Where everything goes on an animal whose feet are at height `y`. */
export function sitting(y: number, { x = 0, z = 0, turn = 0 }: Spot = {}) {
  const level = stack()
  level(y)
  const feet = level(PLATE)
  const chest = level(BRICK)
  const head = level(2.8)
  const crown = level(PLATE)
  const here = (placement: Placement) => moved([placement], x, z)[0]!
  /** Something on the outside, `angle` degrees round from the nose. */
  const round = (angle: number, radius: number, up: number, tilt = 0): Placement =>
    here(ring({ count: 1, radius, y: up, stagger: ((((270 + angle + turn) % 360) + 360) % 360) / 360, tilt })[0]!)
  return {
    feet: here(at(feet)),
    chest: here(at(chest)),
    // The two studs on a head run from ear to ear, so it turns with its face.
    head: here(at(head, degrees(turn))),
    onChest: (angle: number, up: number, tilt = 0) => round(angle, 1.1, chest + up, tilt),
    onHead: (angle: number, up: number, out = 1.95) => round(angle, out, head + up),
    /** Plugged into the back, but reaching out to the side, to be seen from the front. */
    behind: (side: 1 | -1, up: number, sweep: number, from: number): Placement => ({
      position: round(side * from, 1.1, chest + up).position,
      rotation: [0, degrees(turn + (side > 0 ? sweep : 180 - sweep)), 0],
    }),
    /** Two things on top of the head, each leaning out to its own side. */
    onTop: (lean = 0): [Placement, Placement] => {
      const side = degrees(turn)
      const stand = (way: 1 | -1, angle: number): Placement => ({
        position: [x + Math.cos(side) * 0.5 * way, crown, z - Math.sin(side) * 0.5 * way],
        rotation: [0, degrees(turn + angle), 0],
      })
      return [stand(1, -lean), stand(-1, 180 + lean)]
    },
    crown,
  }
}
