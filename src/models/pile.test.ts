import { describe, expect, it } from 'vitest'
import { EVERYTHING as MODELS } from '.'
import { fitted, onMat, pileOf, pushApart, scatter, seeded } from './pile'

const MATS = [
  { width: 393, height: 198 },
  { width: 360, height: 180 },
  { width: 900, height: 236 },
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

    it('lands side by side on the mat, never one block through another', () => {
      for (const mat of MATS) {
        const sizes = fitted(pile, mat)
        const drawn = pile.map(({ id }) => ({ id, size: sizes[id]! }))
        for (const seed of ['a', 'b', 'c', 'd']) {
          const spots = scatter(drawn, mat, seeded(seed))
          for (const [i, { id, size }] of drawn.entries()) {
            expect(size).toBeGreaterThanOrEqual(44)
            const spot = spots[id]!
            const inside = onMat(spot, size, mat)
            expect([inside.x, inside.y]).toEqual([spot.x, spot.y])
            for (const other of drawn.slice(i + 1)) {
              const apart = Math.hypot(spots[other.id]!.x - spot.x, spots[other.id]!.y - spot.y)
              // Pictures have room round them, so this much closer still looks side by side.
              expect(apart, `${id} and ${other.id} on ${mat.width}`).toBeGreaterThan((size + other.size) * 0.25)
            }
          }
        }
      }
    })

    it('makes way for a block pushed through the middle', () => {
      const mat = MATS[0]!
      const sizes = fitted(pile, mat)
      const drawn = pile.map(({ id }) => ({ id, size: sizes[id]! }))
      let spots = scatter(drawn, mat, seeded('push'))
      const { id, size } = drawn[0]!
      for (let x = -mat.width / 2; x <= mat.width / 2; x += 8) {
        spots = pushApart({ ...spots, [id]: { ...spots[id]!, ...onMat({ x, y: 0 }, size, mat) } }, drawn, mat, { held: id, passes: 8 })
        for (const other of drawn.slice(1)) {
          expect(Math.hypot(spots[other.id]!.x - spots[id]!.x, spots[other.id]!.y - spots[id]!.y)).toBeGreaterThan((size + other.size) * 0.2)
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
