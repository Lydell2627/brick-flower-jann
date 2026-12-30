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

export interface FlowerModel {
  id: string
  /** Place in the run of levels, from 1. */
  level: number
  name: string
  /** Step titles, in build order. */
  steps: readonly string[]
  /** In build order: each piece must attach to the table or to an earlier piece. */
  pieces: readonly PieceData[]
}

/** What a flower file writes for one step. Ids and step numbers are filled in. */
export interface StepSpec {
  title: string
  pieces: readonly (Placement & Pick<PieceData, 'partType' | 'color'>)[]
}

export function defineFlower(
  { id, name, level }: Pick<FlowerModel, 'id' | 'name' | 'level'>,
  steps: readonly StepSpec[],
): FlowerModel {
  const pieces = steps.flatMap((step, stepIndex) =>
    step.pieces.map((piece, i) => ({ ...piece, id: `${stepIndex + 1}-${i + 1}`, step: stepIndex })),
  )
  return { id, name, level, steps: steps.map((step) => step.title), pieces }
}
