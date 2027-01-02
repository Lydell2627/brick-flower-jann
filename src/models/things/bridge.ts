import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, stack, standing } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const bank = level(PLATE)
const piers = [level(BRICK), level(BRICK)] as const
const deck = level(PLATE)
const planks = level(PLATE)
const posts = level(BRICK)
const tops = level(PLATE)

const ACROSS = Math.PI / 2
const ENDS = [-4, 4] as const
/** Six posts on either side, with the lamps on the outer and middle ones. */
const ALONG = [-3.5, -2.5, -0.5, 0.5, 2.5, 3.5] as const
const rail = (z: number, y: number) => ALONG.map((x) => standing(x, z, y))

export default defineFlower({ id: 'bridge', name: 'The little bridge' }, [
  { title: 'Two banks', bag: 'Either side', pieces: all({ partType: 'plate4x4', color: 'leaf' }, ENDS.map((x) => standing(x, 0, bank))) },
  { title: 'Piers', pieces: all({ partType: 'brick2x4', color: 'stone' }, piers.flatMap((y) => ENDS.map((x) => standing(x, 0, y, ACROSS)))) },
  {
    title: 'Over the water',
    bag: 'The way across',
    pieces: all({ partType: 'plate2x8', color: 'bark' }, [standing(0, -1, deck), standing(0, 1, deck)]),
  },
  { title: 'Planks, so that it holds', pieces: all({ partType: 'plate2x4', color: 'soil' }, [-3, -1, 1, 3].map((x) => standing(x, 0, planks, ACROSS))) },
  {
    title: 'Something to lean on',
    bag: 'Rails',
    pieces: all({ partType: 'round1x1', color: 'bark' }, [...rail(1.5, posts), ...rail(-1.5, posts)]),
  },
  {
    title: 'And a light to see by',
    bag: 'Small lights',
    pieces: [
      ...all({ partType: 'dome1x1', color: 'butter' }, [...rail(1.5, tops), ...rail(-1.5, tops)].filter((_, i) => i % 2 === 0)),
      ...all({ partType: 'dome1x1', color: 'gold' }, [...rail(1.5, tops), ...rail(-1.5, tops)].filter((_, i) => i % 2 === 1)),
    ],
  },
])
