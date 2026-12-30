import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, ring, stack } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const base = level(PLATE)
/** Lifts the round pot clear of the studs around it. */
const foot = level(PLATE)
const potLow = level(BRICK)
const potHigh = level(BRICK)
const soil = level(PLATE)
const jumper = level(PLATE)
const rodLow = level(BRICK * 2)
const leafA = level(PLATE)
const leafB = level(PLATE)
const rodMid = level(BRICK * 2)
const leafC = level(PLATE)
const leafD = level(PLATE)
const rodHigh = level(BRICK * 2)
const calyx = level(BRICK)
const hubs = [level(BRICK), level(BRICK), level(BRICK)] as const
const bud = level(BRICK)

const green = { partType: 'stemRod', color: 'stem' } as const
const leaf = { partType: 'leaf', color: 'leaf' } as const
const pot = { partType: 'round4x4', color: 'charcoal' } as const

const RING = { count: 6, radius: 1.1 }
const sepals = all(
  { partType: 'petalPointed', color: 'leaf' },
  ring({ count: 5, radius: 1.1, y: calyx + BRICK / 2, tilt: -0.3 }),
)
/** Each ring stands inside the one below, closer to upright, and covers its gaps. */
const outer = all(
  { partType: 'petalRose', color: 'scarlet' },
  ring({ ...RING, y: hubs[0] + BRICK / 2, tilt: -0.55 }),
)
const middle = all(
  { partType: 'petalRose', color: 'scarlet' },
  ring({ ...RING, y: hubs[1] + BRICK / 2, stagger: 0.5, tilt: -0.32 }),
)
const inner = all(
  { partType: 'petalRoseSmall', color: 'scarlet' },
  ring({ ...RING, y: hubs[2] + BRICK / 2, tilt: -0.12 }),
)

export default defineFlower({ id: 'red-rose', name: 'Red rose', level: 5 }, [
  {
    title: 'Pot',
    bag: 'Pot',
    pieces: [
      { partType: 'plate4x4', color: 'sand', ...at(base) },
      { partType: 'jumper2x2', color: 'charcoal', ...at(foot) },
      { ...pot, ...at(potLow) },
      { ...pot, ...at(potHigh) },
    ],
  },
  {
    title: 'Soil',
    pieces: [
      { partType: 'roundPlate4x4', color: 'soil', ...at(soil) },
      { partType: 'jumper2x2', color: 'stem', ...at(jumper) },
    ],
  },
  {
    title: 'Lower stem',
    bag: 'Stem',
    pieces: [
      { ...green, ...at(rodLow) },
      { ...leaf, ...at(leafA, degrees(-20)) },
      { ...leaf, ...at(leafB, degrees(160)) },
    ],
  },
  {
    title: 'Upper stem',
    pieces: [
      { ...green, ...at(rodMid) },
      { ...leaf, ...at(leafC, degrees(-110)) },
      { ...leaf, ...at(leafD, degrees(70)) },
      { ...green, ...at(rodHigh) },
    ],
  },
  { title: 'Sepals', bag: 'Outer rose', pieces: [{ partType: 'round2x2', color: 'leaf', ...at(calyx) }, ...sepals] },
  { title: 'Outer petals', pieces: [{ partType: 'round2x2', color: 'scarlet', ...at(hubs[0]) }, ...outer] },
  { title: 'Middle petals', bag: 'Heart of the rose', pieces: [{ partType: 'round2x2', color: 'scarlet', ...at(hubs[1]) }, ...middle] },
  { title: 'Inner petals', pieces: [{ partType: 'round2x2', color: 'scarlet', ...at(hubs[2]) }, ...inner] },
  { title: 'Rosebud', pieces: [{ partType: 'bud2x2', color: 'scarlet', ...at(bud) }] },
])
