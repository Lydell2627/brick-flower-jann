import type { ColorName } from '../materials/palette'
import type { PartType } from '../parts/catalog'

export type Vec3 = readonly [x: number, y: number, z: number]

export interface Placement {
  position: Vec3
  /** Euler angles in radians, XYZ order: turn about Y, after tilting about the part's own Z. */
  rotation: Vec3
}

export interface PieceData extends Placement {
  id: string
  partType: PartType
  color: ColorName
  /** Index into the model's `steps`. */
  step: number
}

/** A sealed bag holding the blocks for one chunk of the build. */
export interface Bag {
  /** Printed on the bag, from 1. */
  number: number
  /** What its blocks make. */
  name: string
  /** The steps it has the blocks for, first to last. */
  first: number
  last: number
}

export interface FlowerModel {
  id: string
  /** Which garden bed a flower grows in, counting from the gate. Things have places of their own. */
  bed?: number
  name: string
  /** Step titles, in build order. */
  steps: readonly string[]
  /** In build order, covering every step. */
  bags: readonly Bag[]
  /** In build order: each piece must attach to the table or to an earlier piece. */
  pieces: readonly PieceData[]
}

/** What a flower file writes for one step. Ids and step numbers are filled in. */
export interface StepSpec {
  title: string
  /** Starts a new bag with this name. Steps without one share the bag before. */
  bag?: string
  pieces: readonly (Placement & Pick<PieceData, 'partType' | 'color'>)[]
}

export function defineFlower(
  { id, name, bed }: Pick<FlowerModel, 'id' | 'name' | 'bed'>,
  steps: readonly StepSpec[],
): FlowerModel {
  const pieces = steps.flatMap((step, stepIndex) =>
    step.pieces.map((piece, i) => ({ ...piece, id: `${stepIndex + 1}-${i + 1}`, step: stepIndex })),
  )
  const bags: Bag[] = []
  steps.forEach(({ title, bag }, step) => {
    const current = bags.at(-1)
    if (current && !bag) current.last = step
    else bags.push({ number: bags.length + 1, name: bag ?? title, first: step, last: step })
  })
  return { id, name, bed, bags, steps: steps.map((step) => step.title), pieces }
}
