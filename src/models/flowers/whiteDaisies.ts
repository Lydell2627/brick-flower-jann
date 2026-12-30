import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, degrees, moved, ring, stack, standing, troughBricks, troughPlates } from '../layout'
import { defineFlower, type StepSpec } from '../types'

const level = stack()
const base = level(PLATE)
const wall = level(BRICK)
const soil = level(PLATE)
const ground = level(0)

/** A daisy on `rods` stem sections: eight white petals round a smooth yellow tile. */
function daisy(rods: number, x: number, z: number, turn: number) {
  const up = stack()
  up(ground)
  const lower = Array.from({ length: rods - 1 }, () => standing(x, z, up(BRICK * 2)))
  // Below the last section, where the leaf has room to rise clear of the bloom.
  const leaf = standing(x, z, up(PLATE), degrees(turn))
  const upper = standing(x, z, up(BRICK * 2))
  const hub = up(BRICK)
  const stem: StepSpec['pieces'] = [
    ...all({ partType: 'stemRod', color: 'sage' }, lower),
    { partType: 'leaf', color: 'sage', ...leaf },
    { partType: 'stemRod', color: 'sage', ...upper },
  ]
  const bloom: StepSpec['pieces'] = [
    { partType: 'round2x2', color: 'sunshine', ...standing(x, z, hub) },
    ...all(
      { partType: 'petalShort', color: 'white' },
      moved(ring({ count: 8, radius: 1.1, y: hub + BRICK / 2, stagger: 0.5, tilt: 0.12 }), x, z),
    ),
    { partType: 'tile2x2', color: 'sunshine', ...standing(x, z, up(PLATE)) },
  ]
  return { stem, bloom }
}

const bricks = troughBricks(wall)
const low = daisy(1, -2.5, 1.5, 215)
const mid = daisy(2, 3.5, 0.5, 325)
const tall = daisy(3, 0.5, -1.5, 100)

export default defineFlower({ id: 'white-daisies', name: 'White daisies', level: 11 }, [
  { title: 'Base', bag: 'Trough', pieces: all({ partType: 'plate4x4', color: 'clay' }, troughPlates(base)) },
  {
    title: 'Trough',
    pieces: [
      ...all({ partType: 'brick2x4', color: 'clay' }, bricks.long),
      ...all({ partType: 'brick2x2', color: 'clay' }, bricks.short),
    ],
  },
  { title: 'Soil', pieces: all({ partType: 'plate4x4', color: 'soil' }, troughPlates(soil)) },
  { title: 'First stem', bag: 'First daisy', pieces: low.stem },
  { title: 'First daisy', pieces: low.bloom },
  { title: 'Second stem', bag: 'Second daisy', pieces: mid.stem },
  { title: 'Second daisy', pieces: mid.bloom },
  { title: 'Tallest stem', bag: 'Tallest daisy', pieces: tall.stem },
  { title: 'Tallest daisy', pieces: tall.bloom },
])
