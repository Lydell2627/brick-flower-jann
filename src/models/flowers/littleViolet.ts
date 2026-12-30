import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, ring, stack } from '../layout'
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
const centre = level(BRICK)

const green = { partType: 'stemRod', color: 'stem' } as const
const leaf = { partType: 'leaf', color: 'leaf' } as const
/** Ball joints sit half sunk in the wall of the 2x2 hub. */
const petals = all(
  { partType: 'petalSmall', color: 'violet' },
  ring({ count: 6, radius: 1.1, y: hub + BRICK / 2, tilt: 0.16 }),
)

export default defineFlower({ id: 'little-violet', name: 'Little violet', level: 1 }, [
  {
    title: 'Pot',
    bag: 'Pot',
    pieces: [
      { partType: 'plate4x4', color: 'sand', ...at(base) },
      { partType: 'jumper2x2', color: 'clay', ...at(foot) },
      { partType: 'round4x4', color: 'clay', ...at(pot) },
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
      { partType: 'round2x2', color: 'sunshine', ...at(hub) },
    ],
  },
  { title: 'Petals', bag: 'Flower', pieces: petals },
  { title: 'Flower centre', pieces: [{ partType: 'dome2x2', color: 'sunshine', ...at(centre) }] },
])
