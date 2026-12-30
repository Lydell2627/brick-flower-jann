import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, ring, stack, standing } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const base = level(PLATE)
/** Lifts the round pot clear of the studs around it. */
const foot = level(PLATE)
const pot = level(BRICK)
const soil = level(PLATE)
const jumper = level(PLATE)
const leafA = level(PLATE)
const leafB = level(PLATE)
const rods = [level(BRICK * 2), level(BRICK * 2), level(BRICK * 2)] as const
const calyx = level(BRICK)
const hub = level(BRICK)
const centre = level(PLATE)

const leaf = { partType: 'leafSword', color: 'sage' } as const
const petals = all(
  { partType: 'petalPoppy', color: 'tangerine' },
  ring({ count: 4, radius: 1.1, y: hub + BRICK / 2, stagger: 0.5, tilt: 0 }),
)

export default defineFlower({ id: 'california-poppy', name: 'California poppy', level: 3 }, [
  {
    title: 'Pot',
    bag: 'Pot',
    pieces: [
      { partType: 'plate4x4', color: 'sand', ...at(base) },
      { partType: 'jumper2x2', color: 'teal', ...at(foot) },
      { partType: 'round4x4', color: 'teal', ...at(pot) },
    ],
  },
  {
    title: 'Soil',
    pieces: [
      { partType: 'roundPlate4x4', color: 'soil', ...at(soil) },
      { partType: 'jumper2x2', color: 'pine', ...at(jumper) },
    ],
  },
  {
    title: 'Leaves',
    bag: 'Stem',
    pieces: [
      { ...leaf, ...at(leafA, degrees(-25)) },
      { ...leaf, ...at(leafB, degrees(140)) },
    ],
  },
  { title: 'Stem', pieces: all({ partType: 'stemRod', color: 'sage' }, rods.map((y) => at(y))) },
  {
    title: 'Petals',
    bag: 'Flower',
    pieces: [
      { partType: 'round2x2', color: 'leaf', ...at(calyx) },
      { partType: 'round2x2', color: 'tangerine', ...at(hub) },
      ...petals,
    ],
  },
  {
    title: 'Stamens',
    pieces: all(
      { partType: 'stamens', color: 'sunshine' },
      [-0.5, 0.5].flatMap((x) => [-0.5, 0.5].map((z) => standing(x, z, centre))),
    ),
  },
])
