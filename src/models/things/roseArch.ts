import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import type { ColorName } from '../../materials/palette'
import { all, moved, ring, stack, standing } from '../layout'
import { defineFlower, type StepSpec } from '../types'

const level = stack()
const base = level(PLATE)
const post = Array.from({ length: 6 }, () => level(BRICK))
const beam = level(PLATE)
const rail = level(PLATE)
const top = level(PLATE)

const LEFT = -3
const RIGHT = 3

/** One side: square timbers with round ones between them for the roses to climb. */
function side(x: number, color: ColorName) {
  const pieces = (from: number, to: number): StepSpec['pieces'] =>
    post.slice(from, to).map((y, i) => ({
      partType: (from + i) % 2 === 0 ? ('brick2x2' as const) : ('round2x2' as const),
      color: (from + i) % 2 === 0 ? ('soil' as const) : ('bark' as const),
      ...standing(x, 0, y),
    }))
  const climb = (storey: number, stagger: number): StepSpec['pieces'] => {
    const y = post[storey]! + BRICK / 2
    const places = moved(ring({ count: 4, radius: 1.1, y, stagger, tilt: 0.15 }), x, 0)
    return [
      ...all({ partType: 'rosette', color }, [places[0]!, places[2]!]),
      ...all({ partType: 'petalDart', color: 'pine' }, [places[1]!, places[3]!]),
    ]
  }
  return { pieces, climb }
}

const left = side(LEFT, 'blush')
const right = side(RIGHT, 'blossom')

export default defineFlower({ id: 'rose-arch', name: 'The rose arch' }, [
  {
    title: 'Two feet',
    bag: 'Left and right',
    pieces: all({ partType: 'plate4x4', color: 'leaf' }, [standing(LEFT, 0, base), standing(RIGHT, 0, base)]),
  },
  { title: 'Lower posts', pieces: [...left.pieces(0, 3), ...right.pieces(0, 3)] },
  { title: 'Upper posts', pieces: [...left.pieces(3, 6), ...right.pieces(3, 6)] },
  {
    title: 'Across the top',
    bag: 'Beam and climbers',
    pieces: [
      { partType: 'plate2x8', color: 'soil', ...standing(0, 0, beam) },
      { partType: 'plate2x8', color: 'bark', ...standing(0, 0, rail) },
    ],
  },
  { title: 'First roses', pieces: [...left.climb(1, 0.5), ...right.climb(1, 0.5)] },
  { title: 'Higher roses', bag: 'Last roses', pieces: [...left.climb(3, 0), ...right.climb(3, 0)] },
  {
    title: 'And over',
    pieces: all(
      { partType: 'whorl', color: 'blush' },
      [-3.5, -1.5, 0.5, 2.5].map((x, i) => standing(x, i % 2 ? 0.5 : -0.5, top)),
    ),
  },
])
