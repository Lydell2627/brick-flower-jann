import { isSupported } from './joints'
import { blocksOf, isBlock } from './partsList'
import type { FlowerModel, PieceData } from './types'

/** The step being built, or `steps.length` once every piece is on. */
export function currentStep(model: FlowerModel, placed: readonly string[]): number {
  const done = new Set(placed)
  return model.pieces.find((piece) => !done.has(piece.id))?.step ?? model.steps.length
}

export function placedPieces(model: FlowerModel, placed: readonly string[]): PieceData[] {
  const done = new Set(placed)
  return model.pieces.filter((piece) => done.has(piece.id))
}

/** Pieces of this step still to place, whether or not they can go on yet. */
function stepRemainder(model: FlowerModel, placed: readonly string[]): PieceData[] {
  const step = currentStep(model, placed)
  const done = new Set(placed)
  return model.pieces.filter((piece) => piece.step === step && !done.has(piece.id))
}

/** Where a block can go right now: any spot in this step that has something to hold on to. */
export function openSpots(model: FlowerModel, placed: readonly string[], number: number): PieceData[] {
  const block = blocksOf(model)[number - 1]
  if (!block) return []
  const built = placedPieces(model, placed)
  return stepRemainder(model, placed).filter(
    (piece) => isBlock(piece, block) && isSupported(piece, built),
  )
}

export function isNeeded(model: FlowerModel, placed: readonly string[], number: number): boolean {
  const block = blocksOf(model)[number - 1]
  return !!block && stepRemainder(model, placed).some((piece) => isBlock(piece, block))
}

/** How many of each block are left in the tray, by block number. */
export function blocksLeft(model: FlowerModel, placed: readonly string[], number: number): number {
  const block = blocksOf(model)[number - 1]!
  return block.count - placedPieces(model, placed).filter((piece) => isBlock(piece, block)).length
}

/** The longest start of a saved build that is still valid, in case the model has changed since. */
export function restore(model: FlowerModel, saved: unknown): string[] {
  const placed: string[] = []
  if (!Array.isArray(saved)) return placed
  for (const id of saved) {
    const piece = stepRemainder(model, placed).find((p) => p.id === id)
    if (!piece || !isSupported(piece, placedPieces(model, placed))) break
    placed.push(piece.id)
  }
  return placed
}
