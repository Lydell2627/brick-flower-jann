import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, quad, stack, standing } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const base = level(PLATE)
const foot = level(PLATE)
const plinth = level(BRICK)
const step = level(PLATE)
const pillar = [level(BRICK), level(BRICK)] as const
const collar = level(PLATE)
const dial = level(PLATE)
const face = level(PLATE)

/** Hour marks round the rim: the quarters in gold, the hours between in stone. */
const QUARTERS = [[3.5, 0.5], [-0.5, 3.5], [-3.5, -0.5], [0.5, -3.5]] as const
const BETWEEN = [[2.5, 2.5], [-2.5, 2.5], [-2.5, -2.5], [2.5, -2.5]] as const
const marks = (places: readonly (readonly [number, number])[]) => places.map(([x, z]) => standing(x, z, face))

export default defineFlower({ id: 'sundial', name: 'Sundial' }, [
  {
    title: 'Mossy footing',
    bag: 'Pillar',
    pieces: all({ partType: 'plate4x4', color: 'stem' }, quad(base, 4)),
  },
  {
    title: 'Plinth',
    pieces: [
      { partType: 'jumper2x2', color: 'stone', ...at(foot) },
      { partType: 'round4x4', color: 'stone', ...at(plinth) },
      { partType: 'roundPlate2x2', color: 'charcoal', ...at(step) },
    ],
  },
  {
    title: 'Pillar',
    pieces: [
      ...all({ partType: 'round2x2', color: 'stone' }, pillar.map((y) => at(y))),
      { partType: 'roundPlate4x4', color: 'charcoal', ...at(collar) },
    ],
  },
  {
    title: 'The face',
    bag: 'Dial',
    pieces: [
      { partType: 'roundPlate8x8', color: 'stone', ...at(dial) },
      { partType: 'gnomon', color: 'gold', ...at(face, Math.PI / 2) },
    ],
  },
  { title: 'Four quarters', pieces: all({ partType: 'roundPlate1x1', color: 'gold' }, marks(QUARTERS)) },
  { title: 'The hours between', pieces: all({ partType: 'dome1x1', color: 'charcoal' }, marks(BETWEEN)) },
])
