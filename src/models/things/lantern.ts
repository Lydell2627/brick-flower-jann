import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, stack, standing } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const base = level(PLATE)
const foot = level(PLATE)
const plinth = level(BRICK)
const pillar = [level(BRICK), level(BRICK)] as const
const shelf = level(PLATE)
const chamber = level(BRICK)
const roof = level(1.7)
const tip = level(PLATE)

const posts = [-1.5, 1.5].flatMap((x) => [-1.5, 1.5].map((z) => standing(x, z, chamber)))

export default defineFlower({ id: 'lantern', name: 'Stone lantern' }, [
  {
    title: 'Footing',
    bag: 'Pillar',
    pieces: [
      { partType: 'plate4x4', color: 'stem', ...at(base) },
      { partType: 'jumper2x2', color: 'stone', ...at(foot) },
      { partType: 'round4x4', color: 'stone', ...at(plinth) },
    ],
  },
  { title: 'Pillar', pieces: all({ partType: 'round2x2', color: 'stone' }, pillar.map((y) => at(y))) },
  {
    title: 'The light',
    bag: 'Lamp',
    pieces: [
      { partType: 'roundPlate6x6', color: 'stone', ...at(shelf) },
      { partType: 'round2x2', color: 'butter', ...at(chamber) },
      ...all({ partType: 'round1x1', color: 'charcoal' }, posts),
    ],
  },
  {
    title: 'Roof',
    pieces: [
      { partType: 'roof', color: 'charcoal', ...at(roof) },
      { partType: 'dome1x1', color: 'stone', ...at(tip) },
    ],
  },
])
