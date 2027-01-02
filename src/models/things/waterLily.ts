import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, quad, ring, stack, standing } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const water = level(PLATE)
const float = level(PLATE)
const hubs = [level(BRICK), level(BRICK)] as const
const heart = level(PLATE)
const middle = level(PLATE)

const outer = all({ partType: 'petalPointed', color: 'white' }, ring({ count: 8, radius: 1.1, y: hubs[0] + BRICK / 2, tilt: 0.02 }))
const inner = all({ partType: 'petalDart', color: 'blossom' }, ring({ count: 7, radius: 1.1, y: hubs[1] + BRICK / 2, stagger: 0.5, tilt: 0.5 }))

export default defineFlower({ id: 'water-lily', name: 'Water lily' }, [
  { title: 'Water, standing still', bag: 'The pond', pieces: all({ partType: 'plate4x4', color: 'teal' }, quad(water, 4)) },
  {
    title: 'Pads',
    pieces: [
      ...all({ partType: 'lilyPad', color: 'leaf' }, [standing(-3, 3, float, degrees(-90)), standing(3, -3, float, degrees(90)), standing(3, 3, float, 0)]),
      { partType: 'jumper2x2', color: 'stem', ...at(float) },
    ],
  },
  {
    title: 'Opening',
    bag: 'Outer petals',
    pieces: [{ partType: 'round2x2', color: 'lime', ...at(hubs[0]) }, ...outer.slice(0, 4)],
  },
  { title: 'All the way round', pieces: outer.slice(4) },
  {
    title: 'Still half asleep',
    bag: 'The heart of it',
    pieces: [{ partType: 'round2x2', color: 'blush', ...at(hubs[1]) }, ...inner],
  },
  {
    title: 'What the bees come for',
    pieces: [
      { partType: 'jumper2x2', color: 'sunshine', ...at(heart) },
      { partType: 'stamens', color: 'gold', ...at(middle) },
    ],
  },
])
