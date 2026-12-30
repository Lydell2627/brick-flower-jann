import { describe, expect, it } from 'vitest'
import { EVERYTHING as MODELS } from '.'
import { blockOf, blocksOf, stepBlocks } from './partsList'
import { blocksLeft, currentStep, isNeeded, openSpots, restore } from './progress'

describe.each(MODELS.map((flower) => [flower.name, flower] as const))('building %s', (_, flower) => {
  const ids = flower.pieces.map((piece) => piece.id)
  const blocks = blocksOf(flower)

  it('numbers blocks from 1 and accounts for every piece', () => {
    expect(blocks.map((block) => block.number)).toEqual(blocks.map((_, i) => i + 1))
    expect(blocks.reduce((sum, block) => sum + block.count, 0)).toBe(flower.pieces.length)
    const perStep = flower.steps.flatMap((_, step) => stepBlocks(flower, step))
    expect(perStep.reduce((sum, block) => sum + block.count, 0)).toBe(flower.pieces.length)
  })

  it('never gets stuck, whichever open spot is filled first', () => {
    for (const pick of [(n: number) => 0 * n, (n: number) => n - 1]) {
      const placed: string[] = []
      while (currentStep(flower, placed) < flower.steps.length) {
        const spots = blocks.flatMap((block) => openSpots(flower, placed, block.number))
        expect(spots.length, `after ${placed.length} pieces`).toBeGreaterThan(0)
        placed.push(spots[pick(spots.length)]!.id)
      }
      expect(placed.length).toBe(ids.length)
      expect(blocks.every((block) => blocksLeft(flower, placed, block.number) === 0)).toBe(true)
      expect(restore(flower, placed)).toEqual(placed)
    }
  })

  it('offers no spot for a block from a later step', () => {
    const last = blockOf(flower, flower.pieces.at(-1)!).number
    expect(isNeeded(flower, [], last)).toBe(false)
    expect(openSpots(flower, [], last)).toEqual([])
  })

  it('drops the broken part of a saved build', () => {
    expect(restore(flower, null)).toEqual([])
    expect(restore(flower, 'nonsense')).toEqual([])
    expect(restore(flower, [ids[0], 'gone', ids[1]])).toEqual([ids[0], ids[1]])
    expect(restore(flower, [ids[0], ids[0]])).toEqual([ids[0]])
    expect(restore(flower, [ids.at(-1)])).toEqual([])
    expect(new Set(restore(flower, ids.toReversed()))).toEqual(new Set(ids))
  })
})
