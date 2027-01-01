import { describe, expect, it } from 'vitest'
import { MODELS } from '.'
import { approach } from './bounds'
import { solid } from './joints'
import { blockOf } from './partsList'
import { placesFor } from './placing'
import { clearance, overlaps, tangled } from './space'

describe.each(MODELS.map((model) => [model.name, model] as const))('the blocks of %s', (_, model) => {
  it('come in without passing through each other', () => {
    for (const [i, piece] of model.pieces.entries()) {
      const built = model.pieces.slice(0, i)
      const way = approach(piece)
      const home = solid(piece)
      const room = clearance(piece, built, 4)
      expect(room).toBeGreaterThan(0)
      if (room < 0.2) continue
      const others = built.map(solid).filter((other) => !tangled(home, other) && !overlaps(home, other))
      for (const out of [room / 3, room]) {
        const [x, y, z] = piece.position
        const moved = solid({ ...piece, position: [x + way.x * out, y + way.y * out, z + way.z * out] })
        expect(others.filter((other) => overlaps(moved, other)).length, `${piece.id} at ${out}`).toBe(0)
      }
    }
  })

  it('are never offered a place inside something else', () => {
    const placed: string[] = []
    for (const [i, piece] of model.pieces.entries()) {
      const built = model.pieces.slice(0, i).map(solid)
      for (const place of placesFor(model, placed, blockOf(model, piece).number)) {
        if (place.right) continue
        const trial = solid(place.piece)
        expect(built.some((other) => overlaps(trial, other) || tangled(trial, other))).toBe(false)
      }
      placed.push(piece.id)
    }
  })
})
