import type { ColorName } from '../../materials/palette'
import { partDefinition, type PartType } from '../../parts/catalog'
import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, moved, ring, stack, standing } from '../layout'
import { defineFlower, type StepSpec } from '../types'

type Pieces = StepSpec['pieces']

const level = stack()
const foot = level(PLATE)
const neck = [level(BRICK), level(BRICK)] as const
const collar = level(PLATE)
const bowl = level(BRICK)
const band = level(PLATE)
const shoulder = level(BRICK)
const moss = level(PLATE)
const ground = level(0)

/** A stem on one stud of the vase, and what grows on it, from the bottom up. */
function stem(x: number, z: number) {
  const up = stack()
  up(ground)
  return {
    leaves: (outward: number): Pieces => [
      { partType: 'leaf', color: 'pine', ...standing(x, z, up(PLATE), degrees(outward - 28)) },
      { partType: 'leaf', color: 'leaf', ...standing(x, z, up(PLATE), degrees(outward + 32)) },
    ],
    /** A sprig of tiny white blossom. */
    sprig: (): Pieces => [
      { partType: 'stemRod', color: 'sage', ...standing(x, z, up(BRICK * 2)) },
      { partType: 'whorl', color: 'white', ...standing(x, z, up(partDefinition('whorl').height)) },
      { partType: 'dome1x1', color: 'white', ...standing(x, z, up(PLATE)) },
    ],
    rods: (count: number): Pieces =>
      all({ partType: 'stemRod', color: 'leaf' }, Array.from({ length: count }, () => standing(x, z, up(BRICK * 2)))),
    /** A round brick with something plugged in all the way round. */
    ring: (core: ColorName, partType: PartType, color: ColorName, count: number, tilt = 0, stagger = 0): Pieces => {
      const y = up(BRICK)
      return [
        { partType: 'round2x2', color: core, ...standing(x, z, y) },
        ...all({ partType, color }, moved(ring({ count, radius: 1.1, y: y + BRICK / 2, tilt, stagger }), x, z)),
      ]
    },
    stamens: (color: ColorName): Pieces => {
      const y = up(PLATE)
      return all(
        { partType: 'stamens', color },
        [-0.5, 0.5].flatMap((dx) => [-0.5, 0.5].map((dz) => standing(x + dx, z + dz, y))),
      )
    },
    top: (partType: PartType, color: ColorName): Pieces => [{ partType, color, ...standing(x, z, up(BRICK)) }],
  }
}

// Four full heads round the rim, five studs apart, and a lily above them all.
const peony = stem(3.5, 0.5)
const ranunculus = stem(-0.5, 3.5)
const camellia = stem(-3.5, -0.5)
const hydrangea = stem(0.5, -3.5)
const lily = stem(0.5, 0.5)
const sprigs = [stem(1.5, 2.5), stem(-2.5, 1.5), stem(-1.5, -2.5), stem(2.5, -1.5)] as const

export default defineFlower({ id: 'grand-bouquet', name: 'Grand bouquet', level: 15 }, [
  {
    title: 'Foot of the vase',
    bag: 'Vase',
    pieces: [
      { partType: 'vaseFoot', color: 'white', ...at(foot) },
      ...all({ partType: 'round2x2', color: 'white' }, neck.map((y) => at(y))),
      { partType: 'roundPlate4x4', color: 'white', ...at(collar) },
    ],
  },
  {
    title: 'Bowl',
    pieces: [
      { partType: 'round6x6', color: 'white', ...at(bowl) },
      { partType: 'roundPlate6x6', color: 'sand', ...at(band) },
      { partType: 'round6x6', color: 'white', ...at(shoulder) },
      { partType: 'roundPlate8x8', color: 'pine', ...at(moss) },
    ],
  },
  {
    title: 'Leaves over the rim',
    bag: 'Greenery',
    pieces: [...peony.leaves(0), ...hydrangea.leaves(90), ...camellia.leaves(180), ...ranunculus.leaves(270)],
  },
  { title: 'White sprigs', pieces: sprigs.slice(0, 2).flatMap((sprig) => sprig.sprig()) },
  { title: 'More sprigs', pieces: sprigs.slice(2).flatMap((sprig) => sprig.sprig()) },
  { title: 'Outer peony', bag: 'Yellow peony', pieces: [...peony.rods(1), ...peony.ring('lime', 'petalCup', 'butter', 6, -0.05)] },
  { title: 'Inner peony', pieces: peony.ring('sunshine', 'petalRoseSmall', 'sunshine', 6, -0.07, 0.5) },
  { title: 'Peony stamens', pieces: peony.stamens('tangerine') },
  {
    title: 'Outer camellia',
    bag: 'Wine camellia',
    pieces: [...camellia.rods(2), ...camellia.ring('lime', 'petalCup', 'wine', 6, -0.05)],
  },
  { title: 'Inner camellia', pieces: camellia.ring('wine', 'petalRoseSmall', 'magenta', 6, -0.07, 0.5) },
  { title: 'Camellia stamens', pieces: camellia.stamens('sunshine') },
  {
    title: 'Lower florets',
    bag: 'Hydrangea',
    pieces: [...hydrangea.rods(2), ...hydrangea.ring('pine', 'floret', 'violet', 6, -0.25)],
  },
  { title: 'Middle florets', bag: 'Top of the hydrangea', pieces: hydrangea.ring('pine', 'floret', 'violet', 6, 0, 0.5) },
  {
    title: 'Upper florets',
    pieces: [...hydrangea.ring('pine', 'floret', 'lilac', 6, 0.3), ...hydrangea.top('dome2x2', 'lilac')],
  },
  {
    title: 'Outer ranunculus',
    bag: 'Orange ranunculus',
    pieces: [...ranunculus.rods(1), ...ranunculus.ring('leaf', 'petalRoseSmall', 'clay', 6, -0.2)],
  },
  { title: 'Inner ranunculus', pieces: ranunculus.ring('clay', 'petalRoseSmall', 'tangerine', 6, -0.05, 0.5) },
  { title: 'Heart', pieces: ranunculus.top('bud2x2', 'sunshine') },
  { title: 'Lily stem', bag: 'Lily', pieces: lily.rods(4) },
  { title: 'Lily petals', pieces: lily.ring('leaf', 'petalPointed', 'coral', 6, 0.15) },
  { title: 'Lily stamens', pieces: lily.stamens('butter') },
])
