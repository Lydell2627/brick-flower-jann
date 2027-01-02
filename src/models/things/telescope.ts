import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, stack, standing } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const night = level(PLATE)
const foot = level(PLATE)
const plinth = level(BRICK)
const step = level(PLATE)
const pillar = [level(BRICK), level(BRICK)] as const
const collar = level(PLATE)
const scope = level(3.1)
/** The seven stars of the Small Bear, more or less where they belong. */
const BEAR = [[3.5, -0.5], [2.5, -2.5], [0.5, -3.5], [-1.5, -2.5], [-2.5, -1.5], [-3.5, 0.5], [-2.5, 2.5]] as const

export default defineFlower({ id: 'telescope', name: 'The telescope' }, [
  {
    title: 'A piece of the night',
    bag: 'The night, and a stand',
    pieces: [
      { partType: 'roundPlate8x8', color: 'violet', ...at(night) },
      { partType: 'jumper2x2', color: 'charcoal', ...at(foot) },
      { partType: 'round4x4', color: 'charcoal', ...at(plinth) },
    ],
  },
  {
    title: 'The stand',
    pieces: [
      { partType: 'roundPlate2x2', color: 'gold', ...at(step) },
      ...all({ partType: 'round2x2', color: 'soil' }, pillar.map((y) => at(y))),
    ],
  },
  {
    title: 'Something to look through',
    bag: 'Telescope and stars',
    pieces: [
      { partType: 'jumper2x2', color: 'gold', ...at(collar) },
      { partType: 'telescope', color: 'gold', ...at(scope, degrees(35)) },
    ],
  },
  { title: 'Seven stars', pieces: all({ partType: 'dome1x1', color: 'butter' }, BEAR.map(([x, z]) => standing(x, z, foot))) },
])
