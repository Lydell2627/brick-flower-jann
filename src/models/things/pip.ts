import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, ring, stack } from '../layout'
import { defineFlower, type Placement } from '../types'

const level = stack()
const foot = level(PLATE)
const tail = level(PLATE)
const lowerStripe = level(PLATE)
const chest = level(BRICK)
const upperStripe = level(PLATE)
const head = level(2.8)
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
      { partType: 'roundPlate2x2', color: 'sunshine', ...at(tail) },
      { partType: 'roundPlate2x2', color: 'charcoal', ...at(lowerStripe) },
      { partType: 'round2x2', color: 'sunshine', ...at(chest) },
      { partType: 'roundPlate2x2', color: 'charcoal', ...at(upperStripe) },
    ],
  },
  {
    title: 'Hold on, are those wings?',
    pieces: [
      ...all({ partType: 'wing', color: 'white' }, [
        round(118, 1.1, chest + BRICK / 2, 0.1),
        round(-118, 1.1, chest + BRICK / 2, 0.1),
      ]),
      { partType: 'bow', color: 'pink', ...round(0, 1.1, chest + 0.72) },
    ],
  },
  {
    title: 'A head for ideas',
    bag: 'The rest of whoever this is',
    pieces: [
      { partType: 'beeHead', color: 'sunshine', ...at(head) },
      ...all({ partType: 'eye', color: 'charcoal' }, [round(26, 1.95, head + 1.38), round(-26, 1.95, head + 1.38)]),
      { partType: 'smile', color: 'charcoal', ...round(0, 1.89, head + 0.88) },
      ...all({ partType: 'cheek', color: 'blush' }, [round(52, 1.94, head + 0.86), round(-52, 1.94, head + 0.86)]),
    ],
  },
  {
    title: 'Feelers',
    pieces: [
      { partType: 'antenna', color: 'pink', position: [0.5, crown, 0], rotation: [0, degrees(-25), 0] },
      { partType: 'antenna', color: 'pink', position: [-0.5, crown, 0], rotation: [0, degrees(205), 0] },
    ],
  },
])
