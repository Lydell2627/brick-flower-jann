import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { partDefinition } from '../../parts/catalog'
import { all, at, degrees, stack, standing } from '../layout'
import { defineFlower, type StepSpec } from '../types'

const level = stack()
const base = level(PLATE)
/** Lifts the round pot clear of the studs around it. */
const foot = level(PLATE)
const pot = level(BRICK)
const soil = level(PLATE)
const ground = level(0)

/** One stalk: brown stem, golden cup, then rings of buds up to the tip. */
function stalk(rods: number, x: number, z: number, leafTurn?: number) {
  const up = stack()
  up(ground)
  const leaf = leafTurn === undefined ? [] : [standing(x, z, up(PLATE), degrees(leafTurn))]
  const wood = Array.from({ length: rods }, () => standing(x, z, up(BRICK * 2)))
  const cup = standing(x, z, up(PLATE), degrees(x * 40))
  const buds = Array.from({ length: 3 }, (_, i) => standing(x, z, up(partDefinition('whorl').height), degrees(30 * i)))
  const tip = standing(x, z, up(PLATE))
  const pieces: StepSpec['pieces'] = [
    ...all({ partType: 'leafSword', color: 'sage' }, leaf),
    ...all({ partType: 'stemRod', color: 'soil' }, wood),
    { partType: 'crown', color: 'gold', ...cup },
    ...all({ partType: 'whorl', color: 'lilac' }, buds),
    { partType: 'dome1x1', color: 'lavender', ...tip },
  ]
  return pieces
}

const stalks = [stalk(1, 1.5, 0.5, -10), stalk(2, -0.5, 1.5), stalk(2, 0.5, -1.5), stalk(3, -1.5, -0.5, 170)] as const

export default defineFlower({ id: 'lavender', name: 'Lavender', level: 4 }, [
  {
    title: 'Pot',
    bag: 'Pot and first stalk',
    pieces: [
      { partType: 'plate4x4', color: 'sand', ...at(base) },
      { partType: 'jumper2x2', color: 'violet', ...at(foot) },
      { partType: 'round4x4', color: 'violet', ...at(pot) },
      { partType: 'roundPlate4x4', color: 'soil', ...at(soil) },
    ],
  },
  { title: 'Short stalk', pieces: stalks[0] },
  { title: 'Second stalk', bag: 'Middle stalks', pieces: stalks[1] },
  { title: 'Third stalk', pieces: stalks[2] },
  { title: 'Tall stalk', bag: 'Tall stalk', pieces: stalks[3] },
])
