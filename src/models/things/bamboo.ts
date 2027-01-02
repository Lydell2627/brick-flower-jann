import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { sitting } from '../animals'
import { all, at, degrees, quad, stack, standing } from '../layout'
import { defineFlower, type StepSpec } from '../types'

const level = stack()
const ground = level(PLATE)
const grass = level(0)
const cub = sitting(grass, { x: 1, z: 2 })

/** One cane: joints one on top of another, a leaf or two near the top, and a tip. */
function cane(x: number, z: number, joints: number, leaves: readonly number[]): StepSpec['pieces'] {
  const up = stack()
  up(grass)
  const stem = Array.from({ length: joints }, (_, i) => ({
    partType: 'round1x1' as const,
    color: i % 2 === 0 ? ('leaf' as const) : ('lime' as const),
    ...standing(x, z, up(BRICK)),
  }))
  const blades = leaves.map((turn) => ({ partType: 'leaf' as const, color: 'stem' as const, ...standing(x, z, up(PLATE), degrees(turn)) }))
  return [...stem, ...blades, { partType: 'dome1x1', color: 'lime', ...standing(x, z, up(0.6)) }]
}

export default defineFlower({ id: 'bamboo', name: 'Bamboo, with company' }, [
  { title: 'Soft ground', bag: 'Bamboo', pieces: [...all({ partType: 'plate4x4', color: 'stem' }, quad(ground, 4)), { partType: 'jumper2x2', color: 'leaf', ...at(grass) }] },
  { title: 'The tall one', pieces: cane(-2.5, -2.5, 7, [200, 40]) },
  { title: 'Two more', bag: 'More bamboo', pieces: [...cane(0.5, -3.5, 5, [120]), ...cane(-3.5, 0.5, 4, [185])] },
  {
    title: 'Somebody has been eating it',
    bag: 'Company',
    pieces: [
      { partType: 'jumper2x2', color: 'charcoal', ...cub.feet },
      { partType: 'round2x2', color: 'white', ...cub.chest },
      ...all({ partType: 'paw', color: 'charcoal' }, [cub.onChest(50, 0.62), cub.onChest(-50, 0.62)]),
      { partType: 'pompom', color: 'white', ...cub.onChest(180, 0.5) },
    ],
  },
  {
    title: 'And isn’t even sorry',
    pieces: [
      { partType: 'beeHead', color: 'white', ...cub.head },
      { partType: 'patch', color: 'charcoal', ...cub.onHead(27, 1.42) },
      { partType: 'patchLeft', color: 'charcoal', ...cub.onHead(-27, 1.42) },
      { partType: 'nose', color: 'charcoal', ...cub.onHead(0, 1.16, 1.93) },
      { partType: 'smile', color: 'charcoal', ...cub.onHead(0, 0.7, 1.89) },
      ...all({ partType: 'cheek', color: 'blush' }, [cub.onHead(56, 0.8, 1.94), cub.onHead(-56, 0.8, 1.94)]),
      ...all({ partType: 'earRound', color: 'charcoal' }, cub.onTop()),
    ],
  },
])
