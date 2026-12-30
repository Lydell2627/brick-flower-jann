import { describe, expect, it } from 'vitest'
import { EVERYTHING as MODELS } from '.'
import { onMat, pileOf, scatter, seeded } from './pile'

const MATS = [
  { width: 380, height: 190 },
  { width: 320, height: 172 },
  { width: 900, height: 200 },
]

describe.each(MODELS.flatMap((flower) => flower.bags.map((bag) => [flower.name, bag.name, flower, bag] as const)))(
  'the pile from %s, %s',
  (_, __, flower, bag) => {
    const pile = pileOf(flower, bag)

    it('has every block in the bag, each big enough to grab', () => {
      const pieces = flower.pieces.filter(({ step }) => step >= bag.first && step <= bag.last)
      expect(pile.length).toBe(pieces.length)
      expect(new Set(pile.map(({ id }) => id)).size).toBe(pile.length)
      expect(Math.min(...pile.map(({ size }) => size))).toBeGreaterThanOrEqual(44)
    })

    it('lands on the mat with no block buried', () => {
      for (const mat of MATS) {
        for (const seed of ['a', 'b', 'c', 'd']) {
          const spots = scatter(pile, mat, seeded(seed))
          for (const { id, size } of pile) {
            const spot = spots[id]!
            const inside = onMat(spot, size, mat)
            expect([inside.x, inside.y]).toEqual([spot.x, spot.y])
            // Something lying squarely on top would hide it: its middle must not be under another's.
            const buried = pile.some((other) => {
              const over = spots[other.id]!
              return over.layer > spot.layer && other.size >= size && Math.hypot(over.x - spot.x, over.y - spot.y) < size * 0.22
            })
            expect(buried, `${id} on ${mat.width}`).toBe(false)
          }
        }
      }
    })
  },
)

it('tips out the same way for the same seed', () => {
  const pile = pileOf(MODELS[0]!, MODELS[0]!.bags[0]!)
  expect(scatter(pile, MATS[0]!, seeded('x'))).toEqual(scatter(pile, MATS[0]!, seeded('x')))
  expect(scatter(pile, MATS[0]!, seeded('x'))).not.toEqual(scatter(pile, MATS[0]!, seeded('y')))
})
