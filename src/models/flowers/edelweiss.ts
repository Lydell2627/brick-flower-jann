import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, ring, stack, standing } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const base = level(PLATE)
const foot = level(PLATE)
const rock = level(BRICK)
const ledge = level(PLATE)
const crack = level(PLATE)
const leaves = [level(PLATE), level(PLATE), level(PLATE)] as const
const stalk = level(BRICK * 2)
const hubs = [level(BRICK), level(BRICK)] as const
const buttons = level(PLATE)

const outer = all({ partType: 'petalPointed', color: 'white' }, ring({ count: 7, radius: 1.1, y: hubs[0] + BRICK / 2, tilt: -0.06 }))
const inner = all({ partType: 'petalDart', color: 'white' }, ring({ count: 7, radius: 1.1, y: hubs[1] + BRICK / 2, stagger: 0.5, tilt: 0.06 }))

export default defineFlower({ id: 'edelweiss', name: 'Edelweiss', bed: 17 }, [
  {
    title: 'A ledge, rather high up',
    bag: 'Rock',
    pieces: [
      { partType: 'plate4x4', color: 'stone', ...at(base) },
      { partType: 'jumper2x2', color: 'charcoal', ...at(foot) },
      { partType: 'round4x4', color: 'stone', ...at(rock) },
      { partType: 'roundPlate4x4', color: 'charcoal', ...at(ledge) },
      { partType: 'jumper2x2', color: 'soil', ...at(crack) },
    ],
  },
  {
    title: 'Holding on',
    pieces: [
      ...leaves.map((y, i) => ({ partType: 'leaf' as const, color: 'sage' as const, ...at(y, degrees(15 + i * 122)) })),
      { partType: 'stemRod', color: 'sage', ...at(stalk) },
    ],
  },
  { title: 'Wool, for the cold', bag: 'Star', pieces: [{ partType: 'round2x2', color: 'sage', ...at(hubs[0]) }, ...outer] },
  { title: 'And a second coat', bag: 'Second star', pieces: [{ partType: 'round2x2', color: 'white', ...at(hubs[1]) }, ...inner] },
  {
    title: 'Here are the real flowers',
    pieces: all({ partType: 'roundPlate1x1', color: 'sunshine' }, [standing(0.5, 0.5, buttons), standing(-0.5, 0.5, buttons), standing(0.5, -0.5, buttons), standing(-0.5, -0.5, buttons)]),
  },
])
