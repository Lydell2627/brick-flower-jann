import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, moved, ring, stack, troughBricks, troughPlates } from '../layout'
import { defineFlower, type StepSpec } from '../types'

const level = stack()
const base = level(PLATE)
const wall = level(BRICK)
const soil = level(PLATE)
const ground = level(0)
const ROD = BRICK * 2

/** A twig of `rods` sections at one stud of the soil, with a five-petalled bloom on top. */
function twig(rods: number, x: number, z: number, turn: number) {
  const up = stack()
  up(ground)
  const here = (y: number) => moved([at(y)], x, z)
  const lower = Array.from({ length: rods - 1 }, () => here(up(ROD))).flat()
  // Below the last section, where the leaf has room to rise clear of the bloom.
  const leaf = moved([at(up(PLATE), degrees(turn))], x, z)
  const upper = here(up(ROD))
  const hub = up(BRICK)
  const jumper = up(PLATE)
  const pollen = up(PLATE)
  const stem: StepSpec['pieces'] = [
    ...all({ partType: 'stemRod', color: 'soil' }, lower),
    ...all({ partType: 'leaf', color: 'leaf' }, leaf),
    ...all({ partType: 'stemRod', color: 'soil' }, upper),
  ]
  const petals: StepSpec['pieces'] = [
    ...all({ partType: 'round2x2', color: 'blush' }, here(hub)),
    ...all(
      { partType: 'petalNotched', color: 'blossom' },
      moved(ring({ count: 5, radius: 1.1, y: hub + BRICK / 2, stagger: (turn / 72) % 1, tilt: 0.05 }), x, z),
    ),
  ]
  const centre: StepSpec['pieces'] = [
    ...all({ partType: 'jumper2x2', color: 'magenta' }, here(jumper)),
    ...all({ partType: 'roundPlate1x1', color: 'sunshine' }, here(pollen)),
  ]
  return { stem, petals, centre }
}

const bricks = troughBricks(wall)
const low = twig(1, -2.5, 1.5, 215)
const tall = twig(3, 0.5, -1.5, 100)
const mid = twig(2, 3.5, 0.5, 325)

export default defineFlower({ id: 'cherry-blossom', name: 'Cherry blossom', level: 6 }, [
  { title: 'Base', bag: 'Trough', pieces: all({ partType: 'plate4x4', color: 'charcoal' }, troughPlates(base)) },
  {
    title: 'Trough',
    pieces: [
      ...all({ partType: 'brick2x4', color: 'charcoal' }, bricks.long),
      ...all({ partType: 'brick2x2', color: 'charcoal' }, bricks.short),
    ],
  },
  { title: 'Soil', pieces: all({ partType: 'plate4x4', color: 'soil' }, troughPlates(soil)) },
  { title: 'First twig', bag: 'First blossom', pieces: low.stem },
  { title: 'First blossom', pieces: low.petals },
  { title: 'Second twig', bag: 'Second blossom', pieces: [...low.centre, ...mid.stem] },
  { title: 'Second blossom', pieces: mid.petals },
  { title: 'Tallest twig', bag: 'Tallest blossom', pieces: [...mid.centre, ...tall.stem] },
  { title: 'Last blossom', pieces: tall.petals },
  { title: 'Pollen', pieces: tall.centre },
])
