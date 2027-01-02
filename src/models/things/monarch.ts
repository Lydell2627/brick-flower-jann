import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { sitting } from '../animals'
import { all, at, ring, stack } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const ground = level(PLATE)
const foot = level(PLATE)
const flower = level(BRICK)
const middle = level(PLATE)
const tail = level(BRICK)
const band = level(PLATE)
const monarch = sitting(level(0))

const petals = all({ partType: 'petalShort', color: 'pink' }, ring({ count: 14, radius: 2.1, y: flower + BRICK / 2, tilt: 0.1 }))

export default defineFlower({ id: 'monarch', name: 'The monarch' }, [
  {
    title: 'Somewhere worth landing',
    bag: 'A flower',
    pieces: [
      { partType: 'plate4x4', color: 'leaf', ...at(ground) },
      { partType: 'jumper2x2', color: 'stem', ...at(foot) },
      { partType: 'round4x4', color: 'magenta', ...at(flower) },
      ...petals.slice(0, 7),
    ],
  },
  { title: 'The other half of it', pieces: [...petals.slice(7), { partType: 'roundPlate4x4', color: 'sunshine', ...at(middle) }] },
  {
    title: 'Dressed for a long journey',
    bag: 'The monarch',
    pieces: [
      { partType: 'round2x2', color: 'charcoal', ...at(tail) },
      { partType: 'roundPlate2x2', color: 'white', ...at(band) },
      { partType: 'jumper2x2', color: 'charcoal', ...monarch.feet },
      { partType: 'round2x2', color: 'charcoal', ...monarch.chest },
      ...all({ partType: 'wingEdge', color: 'charcoal' }, [monarch.behind(1, 0.6, 14, 162), monarch.behind(-1, 0.6, 14, 162)]),
      ...all({ partType: 'wingMonarch', color: 'tangerine' }, [monarch.behind(1, 0.6, 14, 118), monarch.behind(-1, 0.6, 14, 118)]),
      { partType: 'heart', color: 'scarlet', ...monarch.onChest(0, 0.62) },
    ],
  },
  {
    title: 'Two thousand miles to go',
    pieces: [
      { partType: 'beeHead', color: 'butter', ...monarch.head },
      ...all({ partType: 'eye', color: 'charcoal' }, [monarch.onHead(26, 1.38), monarch.onHead(-26, 1.38)]),
      { partType: 'smile', color: 'charcoal', ...monarch.onHead(0, 0.88, 1.89) },
      ...all({ partType: 'cheek', color: 'blush' }, [monarch.onHead(52, 0.86, 1.94), monarch.onHead(-52, 0.86, 1.94)]),
      ...all({ partType: 'antenna', color: 'charcoal' }, monarch.onTop(25)),
    ],
  },
])
