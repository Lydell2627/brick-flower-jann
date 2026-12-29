import type { FlowerModel } from '../models/types'
import { Piece } from './Piece'

export function Flower({ model }: { model: FlowerModel }) {
  return model.pieces.map(({ id, partType, color, position, rotation }) => (
    <Piece key={id} partType={partType} color={color} position={[...position]} rotation={[...rotation]} />
  ))
}
