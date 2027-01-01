import { describe, expect, it } from 'vitest'
import { EVERYTHING as MODELS } from '.'
import { blockOf, blocksOf } from './partsList'
import { canTurn, placesFor } from './placing'
import { currentStep, openSpots } from './progress'

const turnedOf = (angle: number) => Math.abs(Math.sin(angle)) > 0.7

describe.each(MODELS.map((model) => [model.name, model] as const))('building %s without being shown where', (_, model) => {
  it('always offers the right place, among honest wrong ones', () => {
    const placed: string[] = []
    let wrong = 0
    for (const piece of model.pieces) {
      const { number } = blockOf(model, piece)
      const places = placesFor(model, placed, number, { turned: turnedOf(piece.rotation[1]) })
      const mine = places.find((place) => place.right && place.piece.id === piece.id)
      expect(mine, `${piece.id} ${piece.partType}`).toBeDefined()
      // Nothing is offered twice, so a right place never hides under a wrong one.
      const spots = places.map(({ piece: { position } }) => position.map((n) => n.toFixed(2)).join())
      expect(new Set(spots).size).toBe(spots.length)
      wrong += places.filter((place) => !place.right).length
      placed.push(piece.id)
    }
    expect(wrong / model.pieces.length, 'wrong places per block').toBeGreaterThan(1)
  })

  it('can be kind: nothing wrong close to something right', () => {
    const placed: string[] = []
    for (const piece of model.pieces) {
      const places = placesFor(model, placed, blockOf(model, piece).number, { turned: turnedOf(piece.rotation[1]), kind: 2.1 })
      const right = places.filter((place) => place.right)
      for (const { piece: wrong } of places.filter((place) => !place.right)) {
        for (const { piece: home } of right) {
          expect(Math.hypot(...wrong.position.map((n, i) => n - home.position[i]!))).toBeGreaterThanOrEqual(2.1)
        }
      }
      placed.push(piece.id)
    }
  })

  it('can be finished in any order within a bag', () => {
    const placed: string[] = []
    const loose = { loose: true }
    while (currentStep(model, placed) < model.steps.length) {
      // Always the last thing that fits: the opposite of the book's order.
      const spot = blocksOf(model)
        .flatMap(({ number }) => openSpots(model, placed, number, loose.loose))
        .at(-1)
      expect(spot, `after ${placed.length}`).toBeDefined()
      placed.push(spot!.id)
    }
    expect(placed.length).toBe(model.pieces.length)
  })
})

it('only asks for a turn when a turn matters', () => {
  const dahlia = MODELS.find(({ id }) => id === 'grand-dahlia')!
  const kinds = blocksOf(dahlia).filter(({ number }) => canTurn(dahlia, number)).map(({ partType }) => partType)
  expect(new Set(kinds)).toEqual(new Set(['brick2x4']))
})
