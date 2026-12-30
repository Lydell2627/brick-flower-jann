import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, ring, stack } from '../layout'
import { defineFlower, type Placement } from '../types'

const level = stack()
const foot = level(PLATE)
const tail = level(BRICK)
const lowerStripe = level(PLATE)
const chest = level(BRICK)
const upperStripe = level(PLATE)
const head = level(2.5)
const crown = level(PLATE)

/** Something on the outside of Pip, `angle` degrees round from the nose. */
const round = (angle: number, radius: number, y: number, tilt = 0): Placement =>
  ring({ count: 1, radius, y, stagger: ((270 + angle + 360) % 360) / 360, tilt })[0]!

export default defineFlower({ id: 'pip', name: 'Pip' }, [
  {
    title: 'Stripes',
    bag: 'Start with the small one',
    pieces: [
      { partType: 'jumper2x2', color: 'charcoal', ...at(foot) },
      { partType: 'round2x2', color: 'sunshine', ...at(tail) },
      { partType: 'roundPlate2x2', color: 'charcoal', ...at(lowerStripe) },
      { partType: 'round2x2', color: 'sunshine', ...at(chest) },
      { partType: 'roundPlate2x2', color: 'charcoal', ...at(upperStripe) },
    ],
  },
  {
    title: 'Hold on, are those wings?',
    pieces: all({ partType: 'wing', color: 'white' }, [
      round(118, 1.1, chest + BRICK / 2, 0.1),
      round(-118, 1.1, chest + BRICK / 2, 0.1),
    ]),
  },
  {
    title: 'A head for ideas',
    bag: 'The rest of whoever this is',
    pieces: [
      { partType: 'beeHead', color: 'sunshine', ...at(head) },
      ...all({ partType: 'eye', color: 'charcoal' }, [round(25, 1.7, head + 1.3), round(-25, 1.7, head + 1.3)]),
      { partType: 'smile', color: 'charcoal', ...round(0, 1.63, head + 0.8) },
      ...all({ partType: 'cheek', color: 'blush' }, [round(50, 1.69, head + 0.82), round(-50, 1.69, head + 0.82)]),
    ],
  },
  {
    title: 'Feelers',
    pieces: [
      { partType: 'antenna', color: 'charcoal', position: [0.5, crown, 0], rotation: [0, degrees(-25), 0] },
      { partType: 'antenna', color: 'charcoal', position: [-0.5, crown, 0], rotation: [0, degrees(205), 0] },
    ],
  },
])
