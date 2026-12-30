import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, quad, rim, ring, stack } from '../layout'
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
const hub = level(BRICK)
const disc = level(PLATE)
const seeds = level(PLATE)

const green = { partType: 'stemRod', color: 'stem' } as const
const leaf = { partType: 'leaf', color: 'leaf' } as const
const pot = { partType: 'round4x4', color: 'teal' } as const
const petals = all(
  { partType: 'petalLarge', color: 'sunshine' },
  ring({ count: 10, radius: 2.1, y: hub + BRICK / 2, tilt: 0.05 }),
)
const seedPieces = all({ partType: 'roundPlate1x1', color: 'clay' }, rim(seeds))

export default defineFlower({ id: 'sunflower', name: 'Sunflower', level: 4 }, [
  { title: 'Base', bag: 'Pot', pieces: all({ partType: 'plate4x4', color: 'sand' }, quad(base, 4)) },
  {
    title: 'Pot',
    pieces: [
      { partType: 'jumper2x2', color: 'teal', ...at(foot) },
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
    ],
  },
  {
    title: 'Flower base',
    pieces: [
      { ...green, ...at(rodHigh) },
      { partType: 'round2x2', color: 'leaf', ...at(calyx) },
      { partType: 'round4x4', color: 'leaf', ...at(hub) },
    ],
  },
  { title: 'Petals', bag: 'Petals', pieces: petals.slice(0, 5) },
  { title: 'More petals', pieces: petals.slice(5) },
  {
    title: 'Seed disc',
    bag: 'Flower centre',
    pieces: [{ partType: 'roundPlate4x4', color: 'soil', ...at(disc) }, ...seedPieces.slice(0, 4)],
  },
  {
    title: 'Flower centre',
    pieces: [...seedPieces.slice(4), { partType: 'dome2x2', color: 'soil', ...at(seeds) }],
  },
])
