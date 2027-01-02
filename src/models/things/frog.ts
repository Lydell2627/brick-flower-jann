import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { sitting } from '../animals'
import { all, at, stack } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const pad = level(PLATE)
const middle = level(PLATE)
const belly = level(BRICK)
const frog = sitting(level(0))
const [right, left] = frog.onTop()
/** Eyes stand up on top of a frog's head, which is how it can sit under the water and still see you. */
const look = (side: 1 | -1, angle: number) => {
  const [x, y] = (side > 0 ? right : left).position
  const turn = (angle * Math.PI) / 180
  return { position: [x + Math.sin(turn) * 0.6, y + 0.74, Math.cos(turn) * 0.6], rotation: [0, turn - Math.PI / 2, 0] } as const
}

export default defineFlower({ id: 'frog', name: 'The frog' }, [
  {
    title: 'Somewhere to sit',
    bag: 'Mostly tummy',
    pieces: [
      { partType: 'roundPlate6x6', color: 'stem', ...at(pad) },
      { partType: 'jumper2x2', color: 'leaf', ...at(middle) },
      { partType: 'round4x4', color: 'lime', ...at(belly) },
    ],
  },
  {
    title: 'Hands on hips',
    pieces: [
      { partType: 'jumper2x2', color: 'lime', ...frog.feet },
      { partType: 'round2x2', color: 'lime', ...frog.chest },
      ...all({ partType: 'paw', color: 'leaf' }, [frog.onChest(62, 0.6), frog.onChest(-62, 0.6)]),
      { partType: 'bow', color: 'scarlet', ...frog.onChest(0, 0.68) },
    ],
  },
  {
    title: 'A very wide smile',
    bag: 'Mostly eyes',
    pieces: [
      { partType: 'beeHead', color: 'lime', ...frog.head },
      { partType: 'smile', color: 'charcoal', ...frog.onHead(0, 1.1, 1.93) },
      ...all({ partType: 'cheek', color: 'blush' }, [frog.onHead(44, 1.16, 1.95), frog.onHead(-44, 1.16, 1.95)]),
    ],
  },
  {
    title: 'Looking at you',
    pieces: [
      ...all({ partType: 'round1x1', color: 'lime' }, [right, left]),
      ...all({ partType: 'eye', color: 'charcoal' }, [look(1, 8), look(-1, -8)]),
      ...all({ partType: 'dome1x1', color: 'lime' }, [right, left].map(({ position: [x, y, z], rotation }) => ({ position: [x, y + BRICK, z] as const, rotation }))),
    ],
  },
])
