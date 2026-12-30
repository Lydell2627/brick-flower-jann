import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, moved, ring, stack } from '../layout'
import { defineFlower, type StepSpec } from '../types'

type Pieces = StepSpec['pieces']

const level = stack()
const foot = level(PLATE)
const dish = level(BRICK)
const moss = level(PLATE)
const ground = level(0)
const ROD = BRICK * 2

/**
 * One long-stemmed bud: a leaf, a tall stem, sepals just letting go, and petals still
 * wrapped. `sepals` turns those, to keep clear of the bud next door.
 */
function rosebud(x: number, z: number, rods: number, leafTurn: number, sepals = 0.5) {
  const up = stack()
  up(ground)
  const here = (y: number, turn = 0) => moved([at(y, degrees(turn))], x, z)
  const leaf = up(PLATE)
  const stalk = Array.from({ length: rods }, () => here(up(ROD))).flat()
  const calyx = up(BRICK)
  const hub = up(BRICK)
  const bud = up(BRICK)
  const stem: Pieces = [
    ...all({ partType: 'leaf', color: 'pine' }, here(leaf, leafTurn)),
    ...all({ partType: 'stemRod', color: 'pine' }, stalk),
    ...all({ partType: 'round2x2', color: 'pine' }, here(calyx)),
    ...all({ partType: 'petalDart', color: 'pine' }, moved(ring({ count: 3, radius: 1.1, y: calyx + BRICK / 2, stagger: sepals, tilt: -0.35 }), x, z)),
  ]
  const head: Pieces = [
    ...all({ partType: 'round2x2', color: 'scarlet' }, here(hub)),
    ...all({ partType: 'petalRoseSmall', color: 'scarlet' }, moved(ring({ count: 5, radius: 1.1, y: hub + BRICK / 2, tilt: 0.14 }), x, z)),
    ...all({ partType: 'bud2x2', color: 'wine' }, here(bud)),
  ]
  return { stem, head }
}

const first = rosebud(2.5, 1.5, 2, -30)
const second = rosebud(-2.5, 2.5, 3, 240)
const third = rosebud(-2.5, -2.5, 4, 150)
const fourth = rosebud(2.5, -1.5, 5, 60, 0)

export default defineFlower({ id: 'rosebuds', name: 'Four rosebuds', bed: 15 }, [
  {
    title: 'A small dish',
    bag: 'Dish, and one thing more',
    pieces: [
      { partType: 'roundPlate6x6', color: 'white', ...at(foot) },
      { partType: 'round6x6', color: 'white', ...at(dish) },
      { partType: 'roundPlate8x8', color: 'pine', ...at(moss) },
      { partType: 'jumper2x2', color: 'pine', ...at(ground) },
      { partType: 'heartPick', color: 'pink', ...at(ground + PLATE) },
    ],
  },
  { title: 'Shortest stem', bag: 'First rosebud', pieces: first.stem },
  { title: 'First bud', pieces: first.head },
  { title: 'Second stem', bag: 'Second rosebud', pieces: second.stem },
  { title: 'Second bud', pieces: second.head },
  { title: 'Third stem', bag: 'Third rosebud', pieces: third.stem },
  { title: 'Third bud', pieces: third.head },
  { title: 'Tallest stem', bag: 'Fourth rosebud', pieces: fourth.stem },
  { title: 'Last bud', pieces: fourth.head },
])
