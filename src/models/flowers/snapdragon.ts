import type { ColorName } from '../../materials/palette'
import { partDefinition } from '../../parts/catalog'
import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, ring, stack } from '../layout'
import { defineFlower, type StepSpec } from '../types'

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
const rods = [level(BRICK * 2), level(BRICK * 2)] as const

/** One storey of the spire. The blossoms get smaller, paler and more upright towards the top. */
function storey(color: ColorName, small: boolean, tilt: number, stagger: number): StepSpec['pieces'] {
  const y = level(BRICK)
  return [
    { partType: 'round2x2', color: 'sage', ...at(y) },
    ...all(
      { partType: small ? 'bellSmall' : 'bell', color },
      ring({ count: small ? 6 : 5, radius: 1.1, y: y + BRICK / 2, stagger, tilt }),
    ),
  ]
}

const storeys = [
  storey('plum', false, -0.35, 0),
  storey('magenta', false, -0.1, 0.5),
  storey('pink', false, 0.15, 0),
  storey('blush', true, 0.3, 0.5),
] as const
// Then it narrows to closed buds on a single stud.
const neck = level(PLATE)
const budsLow = level(partDefinition('whorl').height)
const budsHigh = level(partDefinition('whorl').height)
const tip = level(PLATE)

const green = { partType: 'stemRod', color: 'pine' } as const
const leaf = { partType: 'leaf', color: 'sage' } as const

export default defineFlower({ id: 'snapdragon', name: 'Snapdragon', level: 7 }, [
  {
    title: 'Pot',
    bag: 'Pot and stem',
    pieces: [
      { partType: 'plate4x4', color: 'charcoal', ...at(base) },
      { partType: 'jumper2x2', color: 'white', ...at(foot) },
      { partType: 'round4x4', color: 'white', ...at(pot) },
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
      { ...leaf, ...at(leafA, degrees(-30)) },
      { ...leaf, ...at(leafB, degrees(150)) },
      ...all(green, rods.map((y) => at(y))),
    ],
  },
  { title: 'Lowest blossoms', bag: 'Big blossoms', pieces: storeys[0] },
  { title: 'Second storey', pieces: storeys[1] },
  { title: 'Third storey', bag: 'Top of the spire', pieces: storeys[2] },
  { title: 'Young blossoms', pieces: storeys[3] },
  {
    title: 'Closed buds',
    pieces: [
      { partType: 'jumper2x2', color: 'lime', ...at(neck) },
      { partType: 'whorl', color: 'blossom', ...at(budsLow) },
      { partType: 'whorl', color: 'lime', ...at(budsHigh, degrees(30)) },
      { partType: 'dome1x1', color: 'lime', ...at(tip) },
    ],
  },
])
