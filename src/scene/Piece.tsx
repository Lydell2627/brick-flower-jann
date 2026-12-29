import type { ThreeElements } from '@react-three/fiber'
import type { ColorName } from '../materials/palette'
import { plastic } from '../materials/plastic'
import { partGeometry, type PartType } from '../parts/catalog'

type PieceProps = Omit<ThreeElements['mesh'], 'geometry' | 'material' | 'type'> & {
  partType: PartType
  color: ColorName
}

export function Piece({ partType, color, ...mesh }: PieceProps) {
  return (
    <mesh castShadow receiveShadow {...mesh} geometry={partGeometry(partType)} material={plastic(color)} />
  )
}
