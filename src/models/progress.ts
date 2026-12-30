import { isSupported } from './joints'
import { blocksOf, isBlock } from './partsList'
import type { Bag, FlowerModel, PieceData } from './types'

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
  return piecesLeft(model, placed, { first: step, last: step })
}

/** Pieces of the current bag still to place, for building without steps. */
function bagRemainder(model: FlowerModel, placed: readonly string[]): PieceData[] {
  const bag = currentBag(model, placed)
  return bag ? piecesLeft(model, placed, bag) : []
}

/**
 * Where a block belongs right now: any spot in this step, or with `loose` in the whole
 * bag, that has something to hold on to.
 */
export function openSpots(
  model: FlowerModel,
  placed: readonly string[],
  number: number,
  loose = false,
): PieceData[] {
  const block = blocksOf(model)[number - 1]
  if (!block) return []
  const built = placedPieces(model, placed)
  const wanted = loose ? bagRemainder(model, placed) : stepRemainder(model, placed)
  return wanted.filter((piece) => isBlock(piece, block) && isSupported(piece, built))
}

export function isNeeded(model: FlowerModel, placed: readonly string[], number: number): boolean {
  const block = blocksOf(model)[number - 1]
  return !!block && stepRemainder(model, placed).some((piece) => isBlock(piece, block))
}

/** The bag the current step's blocks are in, or null once every piece is on. */
export function currentBag(model: FlowerModel, placed: readonly string[]): Bag | null {
  const step = currentStep(model, placed)
  return model.bags.find(({ first, last }) => step >= first && step <= last) ?? null
}

/** Pieces of a stretch of steps that are not on the build yet. */
export function piecesLeft(
  model: FlowerModel,
  placed: readonly string[],
  { first, last }: Pick<Bag, 'first' | 'last'>,
): PieceData[] {
  const done = new Set(placed)
  return model.pieces.filter(({ id, step }) => step >= first && step <= last && !done.has(id))
}

/** How many of a block are still to be used from the current bag. */
export function blocksLeft(model: FlowerModel, placed: readonly string[], number: number): number {
  const block = blocksOf(model)[number - 1]
  const bag = currentBag(model, placed)
  if (!block || !bag) return 0
  return piecesLeft(model, placed, bag).filter((piece) => isBlock(piece, block)).length
}

/**
 * Everything in a saved build that still holds together, in an order it could have gone on
 * in. Models may have changed since, and two people may have built it at once.
 */
export function restore(model: FlowerModel, saved: unknown): string[] {
  const placed: string[] = []
  if (!Array.isArray(saved)) return placed
  const waiting = new Set<unknown>(saved)
  for (let before = -1; before < placed.length && waiting.size > 0; ) {
    before = placed.length
    for (const id of waiting) {
      // Some builds let a bag's blocks go on in any order.
      const piece = bagRemainder(model, placed).find((one) => one.id === id)
      if (!piece || !isSupported(piece, placedPieces(model, placed))) continue
      placed.push(piece.id)
      waiting.delete(id)
    }
  }
  return placed
}
