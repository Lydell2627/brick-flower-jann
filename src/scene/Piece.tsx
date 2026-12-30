import type { ThreeElements } from '@react-three/fiber'
import type { ColorName } from '../materials/palette'
import { GLINT, plastic } from '../materials/plastic'
import { glintGeometry, partDefinition, partGeometry, type PartType } from '../parts/catalog'

type PieceProps = Omit<ThreeElements['mesh'], 'geometry' | 'material' | 'type'> & {
  partType: PartType
  color: ColorName
}

export function Piece({ partType, color, ...mesh }: PieceProps) {
  const { glint } = partDefinition(partType)
  return (
    <mesh castShadow receiveShadow {...mesh} geometry={partGeometry(partType)} material={plastic(color)}>
      {glint && <mesh geometry={glintGeometry()} material={GLINT} position={[...glint.at]} scale={glint.radius} />}
    </mesh>
  )
}
