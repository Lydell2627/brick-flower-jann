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
const leaves = [level(PLATE), level(PLATE), level(PLATE)] as const
const rodHigh = level(BRICK * 2)
const calyx = level(BRICK)
const hubs = [level(BRICK), level(BRICK)] as const
const throat = level(PLATE)
const light = level(PLATE)

const vine = { partType: 'stemRod', color: 'pine' } as const

export default defineFlower({ id: 'moonflower', name: 'Moonflower', bed: 16 }, [
  {
    title: 'A pot the colour of evening',
    bag: 'Pot and vine',
    pieces: [
      { partType: 'plate4x4', color: 'charcoal', ...at(base) },
      { partType: 'jumper2x2', color: 'violet', ...at(foot) },
      { partType: 'round4x4', color: 'violet', ...at(pot) },
      { partType: 'roundPlate4x4', color: 'soil', ...at(soil) },
      { partType: 'jumper2x2', color: 'pine', ...at(jumper) },
    ],
  },
  {
    title: 'Vine',
    pieces: [
      { ...vine, ...at(rodLow) },
      ...leaves.map((y, i) => ({ partType: 'leaf' as const, color: 'pine' as const, ...at(y, degrees(-30 + i * 125)) })),
      { ...vine, ...at(rodHigh) },
      { partType: 'round2x2', color: 'sage', ...at(calyx) },
    ],
  },
  {
    title: 'It opens as you watch',
    bag: 'Moon',
    pieces: [
      { partType: 'round2x2', color: 'white', ...at(hubs[0]) },
      ...all({ partType: 'petalWing', color: 'white' }, ring({ count: 5, radius: 1.1, y: hubs[0] + BRICK / 2, tilt: 0.05 })),
    ],
  },
  {
    title: 'The star inside',
    pieces: [
      { partType: 'round2x2', color: 'butter', ...at(hubs[1]) },
      ...all({ partType: 'petalDart', color: 'butter' }, ring({ count: 5, radius: 1.1, y: hubs[1] + BRICK / 2, stagger: 0.5, tilt: 0.1 })),
      { partType: 'jumper2x2', color: 'lime', ...at(throat) },
      { partType: 'stamens', color: 'sunshine', ...at(light) },
    ],
  },
])
