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
const hubs = [level(BRICK), level(BRICK), level(BRICK)] as const
const centre = level(BRICK)

const green = { partType: 'stemRod', color: 'pine' } as const
const leaf = { partType: 'leaf', color: 'pine' } as const

/** Three crowded rings make a dome: drooping below, level in the middle, upright on top. */
const lower = all(
  { partType: 'petalDart', color: 'violet' },
  ring({ count: 12, radius: 2.1, y: hubs[0] + BRICK / 2, tilt: -0.22 }),
)
const middle = all(
  { partType: 'petalDart', color: 'lilac' },
  ring({ count: 12, radius: 2.1, y: hubs[1] + BRICK / 2, stagger: 0.5, tilt: 0.2 }),
)
const upper = all(
  { partType: 'petalDart', color: 'lavender' },
  ring({ count: 8, radius: 1.1, y: hubs[2] + BRICK / 2, tilt: 0.3 }),
)

export default defineFlower({ id: 'aster', name: 'Aster', level: 10 }, [
  {
    title: 'Pot',
    bag: 'Pot and stem',
    pieces: [
      { partType: 'plate4x4', color: 'sand', ...at(base) },
      { partType: 'jumper2x2', color: 'butter', ...at(foot) },
      { partType: 'round4x4', color: 'butter', ...at(pot) },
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
    title: 'Stem',
    pieces: [
      { ...green, ...at(rodLow) },
      { ...leaf, ...at(leafA, degrees(-20)) },
      { ...leaf, ...at(leafB, degrees(160)) },
      { ...green, ...at(rodHigh) },
      { partType: 'round2x2', color: 'pine', ...at(calyx) },
    ],
  },
  {
    title: 'Lower ring',
    bag: 'Lower ring',
    pieces: [{ partType: 'round4x4', color: 'violet', ...at(hubs[0]) }, ...lower.slice(0, 6)],
  },
  { title: 'Rest of the ring', pieces: lower.slice(6) },
  {
    title: 'Middle ring',
    bag: 'Middle ring',
    pieces: [{ partType: 'round4x4', color: 'lilac', ...at(hubs[1]) }, ...middle.slice(0, 6)],
  },
  { title: 'Rest of the middle', pieces: middle.slice(6) },
  {
    title: 'Upper ring',
    bag: 'Top',
    pieces: [{ partType: 'round2x2', color: 'lavender', ...at(hubs[2]) }, ...upper],
  },
  { title: 'Flower centre', pieces: [{ partType: 'dome2x2', color: 'lime', ...at(centre) }] },
])
