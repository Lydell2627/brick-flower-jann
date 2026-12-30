import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import type { ColorName } from '../../materials/palette'
import { all, at, degrees, moved, ring, stack, troughBricks, troughPlates } from '../layout'
import { defineFlower, type StepSpec } from '../types'

const level = stack()
const base = level(PLATE)
const wall = level(BRICK)
const soil = level(PLATE)
const ground = level(0)
const ROD = BRICK * 2

interface Tulip {
  color: ColorName
  rods: number
  x: number
  z: number
  /** Which way each sword leaf points, in degrees. They grow at the foot of the stem. */
  leaves: readonly number[]
}

function tulip({ color, rods, x, z, leaves }: Tulip) {
  const up = stack()
  up(ground)
  const here = (y: number, turn = 0) => moved([at(y, degrees(turn))], x, z)
  const blades = leaves.flatMap((turn) => here(up(PLATE), turn))
  const stalk = Array.from({ length: rods }, () => here(up(ROD))).flat()
  const hub = up(BRICK)
  const jumper = up(PLATE)
  const pollen = up(PLATE)
  const stem: StepSpec['pieces'] = [
    ...all({ partType: 'leafSword', color: 'leaf' }, blades),
    ...all({ partType: 'stemRod', color: 'stem' }, stalk),
  ]
  const head: StepSpec['pieces'] = [
    ...all({ partType: 'round2x2', color: 'leaf' }, here(hub)),
    ...all({ partType: 'jumper2x2', color: 'soil' }, here(jumper)),
    ...all({ partType: 'roundPlate1x1', color: 'sunshine' }, here(pollen)),
  ]
  const petals: StepSpec['pieces'] = all(
    { partType: 'petalCup', color },
    moved(ring({ count: 6, radius: 1.1, y: hub + BRICK / 2, tilt: -0.08 }), x, z),
  )
  return { stem, head, petals }
}

const bricks = troughBricks(wall)
const left = tulip({ color: 'tangerine', rods: 2, x: -3.5, z: 1.5, leaves: [190] })
const right = tulip({ color: 'magenta', rods: 3, x: 3.5, z: 0.5, leaves: [-20, 60] })
const back = tulip({ color: 'scarlet', rods: 4, x: -0.5, z: -1.5, leaves: [100, 150] })

export default defineFlower({ id: 'tulip-trio', name: 'Tulip trio', level: 12 }, [
  { title: 'Base', bag: 'Trough', pieces: all({ partType: 'plate4x4', color: 'teal' }, troughPlates(base)) },
  {
    title: 'Trough',
    pieces: [
      ...all({ partType: 'brick2x4', color: 'teal' }, bricks.long),
      ...all({ partType: 'brick2x2', color: 'teal' }, bricks.short),
    ],
  },
  { title: 'Soil', pieces: all({ partType: 'plate4x4', color: 'soil' }, troughPlates(soil)) },
  { title: 'First tulip', bag: 'Orange tulip', pieces: [...left.stem, ...left.head] },
  { title: 'Orange petals', pieces: left.petals },
  { title: 'Second tulip', bag: 'Pink tulip', pieces: [...right.stem, ...right.head] },
  { title: 'Pink petals', pieces: right.petals },
  { title: 'Tallest tulip', bag: 'Red tulip', pieces: [...back.stem, ...back.head] },
  { title: 'Red petals', pieces: back.petals },
])
