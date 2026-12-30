import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, rim, ring, stack } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const base = level(PLATE)
/** Lifts the round pot clear of the studs around it. */
const foot = level(PLATE)
const pot = level(BRICK)
const soil = level(PLATE)
const jumper = level(PLATE)
const rodLow = level(BRICK * 2)
const leafA = level(PLATE)
const leafB = level(PLATE)
const rodHigh = level(BRICK * 2)
const calyx = level(BRICK)
const hub = level(BRICK)
const disc = level(PLATE)
const seeds = level(PLATE)

const green = { partType: 'stemRod', color: 'stem' } as const
const leaf = { partType: 'leaf', color: 'leaf' } as const
const petals = all(
  { partType: 'petalSlim', color: 'magenta' },
  ring({ count: 14, radius: 2.1, y: hub + BRICK / 2, tilt: 0.02 }),
)
const seedPieces = all({ partType: 'roundPlate1x1', color: 'tangerine' }, rim(seeds))

export default defineFlower({ id: 'pink-daisy', name: 'Pink daisy', level: 5 }, [
  {
    title: 'Pot',
    bag: 'Pot',
    pieces: [
      { partType: 'plate4x4', color: 'sand', ...at(base) },
      { partType: 'jumper2x2', color: 'violet', ...at(foot) },
      { partType: 'round4x4', color: 'violet', ...at(pot) },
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
    title: 'Stem',
    bag: 'Stem',
    pieces: [
      { ...green, ...at(rodLow) },
      { ...leaf, ...at(leafA, degrees(-20)) },
      { ...leaf, ...at(leafB, degrees(160)) },
    ],
  },
  {
    title: 'Flower base',
    pieces: [
      { ...green, ...at(rodHigh) },
      { partType: 'round2x2', color: 'leaf', ...at(calyx) },
      { partType: 'round4x4', color: 'magenta', ...at(hub) },
    ],
  },
  { title: 'Petals', bag: 'Petals', pieces: petals.slice(0, 7) },
  { title: 'More petals', pieces: petals.slice(7) },
  {
    title: 'Flower centre',
    bag: 'Flower centre',
    pieces: [{ partType: 'roundPlate4x4', color: 'sunshine', ...at(disc) }, ...seedPieces.slice(0, 4)],
  },
  {
    title: 'Pollen',
    pieces: [...seedPieces.slice(4), { partType: 'dome2x2', color: 'sunshine', ...at(seeds) }],
  },
])
