import type { ColorName } from '../materials/palette'
import { partLabel, type PartType } from '../parts/catalog'
import { PETAL_BALL_RADIUS } from '../parts/geometry'
import type { Framing } from './CameraRig'
import { Labels, type Label } from './Labels'
import { Piece } from './Piece'

/** Phase 1 only: every part laid out on the table for inspection. */

interface Exhibit {
  partType: PartType
  color: ColorName
  /** Shift that centres the part in its cell. */
  dx?: number
  y?: number
  /** Front edge of the part, where its label goes. */
  front: number
}

const ROWS: Exhibit[][] = [
  [
    { partType: 'stemRod', color: 'stem', front: 0.5 },
    { partType: 'leaf', color: 'leaf', dx: -1.6, front: 0.95 },
    { partType: 'petal', color: 'coral', dx: -1.9, y: PETAL_BALL_RADIUS, front: 1.1 },
  ],
  [
    { partType: 'round4x4', color: 'blush', front: 2 },
    { partType: 'round2x2', color: 'stem', front: 1 },
    { partType: 'dome2x2', color: 'sunshine', front: 1 },
  ],
  [
    { partType: 'brick2x4', color: 'terracotta', front: 1 },
    { partType: 'brick2x2', color: 'terracotta', front: 1 },
  ],
  [
    { partType: 'plate4x4', color: 'sand', front: 2 },
    { partType: 'plate2x4', color: 'soil', front: 1 },
  ],
]

const COLUMN = 5
const ROW_Z = [-8.1, -2.9, 2.5, 7.2]

const PLACED = ROWS.flatMap((row, r) =>
  row.map((exhibit, c) => ({ ...exhibit, x: (c - (row.length - 1) / 2) * COLUMN, z: ROW_Z[r]! })),
)

const LABELS: Label[] = PLACED.map(({ partType, x, z, front }) => ({
  text: partLabel(partType),
  position: [x, 0, z + front + 0.7],
}))

export const PARTS_FRAMING: Framing = { width: 17.5, height: 19.5, centerY: 0, polar: 44, azimuth: 0 }

export function PartsDisplay() {
  return (
    <>
      {PLACED.map(({ partType, color, x, y = 0, z, dx = 0 }) => (
        <Piece key={partType} partType={partType} color={color} position={[x + dx, y, z]} />
      ))}
      <Labels labels={LABELS} />
    </>
  )
}
