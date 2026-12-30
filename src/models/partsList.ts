import type { ColorName } from '../materials/palette'
import type { PartType } from '../parts/catalog'
import type { Bag, FlowerModel, PieceData } from './types'

/** One kind of block: a shape in a colour, with the number the book calls it by. */
export interface Block {
  number: number
  partType: PartType
  color: ColorName
  count: number
}

const lists = new WeakMap<FlowerModel, readonly Block[]>()

/** Every kind of block in the set, numbered in the order the book first uses it. */
export function blocksOf(model: FlowerModel): readonly Block[] {
  let list = lists.get(model)
  if (!list) {
    const blocks: Block[] = []
    for (const piece of model.pieces) {
      const known = blocks.find((block) => isBlock(piece, block))
      if (known) known.count++
      else blocks.push({ number: blocks.length + 1, partType: piece.partType, color: piece.color, count: 1 })
    }
    list = blocks
    lists.set(model, list)
  }
  return list
}

export const isBlock = (piece: PieceData, block: Pick<Block, 'partType' | 'color'>) =>
  piece.partType === block.partType && piece.color === block.color

export const blockOf = (model: FlowerModel, piece: PieceData): Block =>
  blocksOf(model).find((block) => isBlock(piece, block))!

/** The blocks one step uses; `count` is how many that step needs. */
export const stepBlocks = (model: FlowerModel, step: number) => blocksBetween(model, step, step)

/** The blocks in one bag; `count` is how many it holds. */
export const bagBlocks = (model: FlowerModel, { first, last }: Bag) => blocksBetween(model, first, last)

function blocksBetween(model: FlowerModel, first: number, last: number): Block[] {
  const pieces = model.pieces.filter(({ step }) => step >= first && step <= last)
  return blocksOf(model)
    .map((block) => ({ ...block, count: pieces.filter((piece) => isBlock(piece, block)).length }))
    .filter((block) => block.count > 0)
}
