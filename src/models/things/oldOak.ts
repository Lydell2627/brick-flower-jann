import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, quad, ring, stack, standing } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const base = level(PLATE)
const foot = level(PLATE)
const roots = level(BRICK)
const trunk = [level(BRICK), level(BRICK), level(BRICK)] as const
const fork = level(BRICK)
const middle = level(BRICK)
const top = level(BRICK)
const crown = level(PLATE)

const boughs = (y: number, count: number, radius: number, stagger: number, tilt: number) =>
  ring({ count, radius, y: y + BRICK / 2, stagger, tilt })

export default defineFlower({ id: 'old-oak', name: 'The old oak' }, [
  { title: 'Turf', bag: 'Roots and trunk', pieces: all({ partType: 'plate4x4', color: 'leaf' }, quad(base, 4)) },
  {
    title: 'Roots',
    pieces: [
      { partType: 'jumper2x2', color: 'soil', ...at(foot) },
      { partType: 'round4x4', color: 'bark', ...at(roots) },
      ...all({ partType: 'dome1x1', color: 'gold' }, [standing(3.5, 2.5, foot), standing(-2.5, 3.5, foot), standing(2.5, -3.5, foot)]),
    ],
  },
  { title: 'Trunk', pieces: all({ partType: 'round2x2', color: 'bark' }, trunk.map((y) => at(y))) },
  {
    title: 'Lowest boughs',
    bag: 'Lower boughs',
    pieces: [
      { partType: 'round4x4', color: 'bark', ...at(fork) },
      ...all({ partType: 'bough', color: 'pine' }, boughs(fork, 7, 2.1, 0, -0.12)),
    ],
  },
  {
    title: 'Second storey',
    bag: 'Crown',
    pieces: [
      { partType: 'round2x2', color: 'bark', ...at(middle) },
      ...all({ partType: 'bough', color: 'stem' }, boughs(middle, 4, 1.1, 0.5, 0.42)),
    ],
  },
  {
    title: 'Top of the tree',
    pieces: [
      { partType: 'round2x2', color: 'bark', ...at(top) },
      { partType: 'canopy', color: 'leaf', ...at(crown) },
    ],
  },
])
