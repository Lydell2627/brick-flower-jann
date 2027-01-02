import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, ring, stack } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const base = level(PLATE)
const foot = level(PLATE)
const pot = level(BRICK)
const soil = level(PLATE)
const jumper = level(PLATE)
const rodLow = level(BRICK * 2)
const leaves = [level(PLATE), level(PLATE)] as const
const rodHigh = level(BRICK * 2)
const calyx = level(BRICK)
const hubs = [level(BRICK), level(BRICK), level(BRICK)] as const
const neck = level(PLATE)
const column = level(BRICK)
const top = level(0.6)

const vine = { partType: 'stemRod', color: 'stem' } as const
/** Five of one and five of the other, so alike that only a botanist can say which are the petals. */
const ten = ring({ count: 10, radius: 2.1, y: hubs[0] + BRICK / 2, tilt: -0.12 })
const petals = ten.map((place, i) => ({ partType: 'petalPointed' as const, color: i % 2 === 0 ? ('white' as const) : ('blossom' as const), ...place }))
const threads = ring({ count: 14, radius: 2.1, y: hubs[1] + BRICK / 2, tilt: 0.18 }).map((place, i) => ({
  partType: 'petalShort' as const,
  color: i % 2 === 0 ? ('violet' as const) : ('lavender' as const),
  ...place,
}))

export default defineFlower({ id: 'passion-flower', name: 'Passion flower', bed: 18 }, [
  {
    title: 'Pot',
    bag: 'Pot and vine',
    pieces: [
      { partType: 'plate4x4', color: 'sand', ...at(base) },
      { partType: 'jumper2x2', color: 'teal', ...at(foot) },
      { partType: 'round4x4', color: 'teal', ...at(pot) },
      { partType: 'roundPlate4x4', color: 'soil', ...at(soil) },
      { partType: 'jumper2x2', color: 'stem', ...at(jumper) },
    ],
  },
  {
    title: 'Vine',
    pieces: [
      { ...vine, ...at(rodLow) },
      ...leaves.map((y, i) => ({ partType: 'leaf' as const, color: 'leaf' as const, ...at(y, degrees(-25 + i * 180)) })),
      { ...vine, ...at(rodHigh) },
      { partType: 'round2x2', color: 'leaf', ...at(calyx) },
    ],
  },
  { title: 'Five and five', bag: 'Petals', pieces: [{ partType: 'round4x4', color: 'lime', ...at(hubs[0]) }, ...petals.slice(0, 5)] },
  { title: 'And the other five', pieces: petals.slice(5) },
  { title: 'A crown of threads', bag: 'Threads', pieces: [{ partType: 'round4x4', color: 'lavender', ...at(hubs[1]) }, ...threads.slice(0, 7)] },
  { title: 'The rest of the crown', pieces: threads.slice(7) },
  {
    title: 'Five anthers',
    bag: 'Clockwork',
    pieces: [
      { partType: 'round2x2', color: 'lime', ...at(hubs[2]) },
      ...all({ partType: 'petalShort', color: 'gold' }, ring({ count: 5, radius: 1.1, y: hubs[2] + BRICK / 2, tilt: 0.05 })),
    ],
  },
  {
    title: 'Three stigmas',
    pieces: [
      { partType: 'jumper2x2', color: 'lime', ...at(neck) },
      { partType: 'round1x1', color: 'lime', ...at(column) },
      ...all({ partType: 'bellSmall', color: 'plum' }, ring({ count: 3, radius: 0.6, y: column + BRICK / 2, stagger: 0.5, tilt: 0.3 })),
      { partType: 'dome1x1', color: 'plum', ...at(top) },
    ],
  },
])
