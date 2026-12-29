import { MeshStandardMaterial } from 'three'
import { PALETTE, type ColorName } from './palette'

const materials = new Map<ColorName, MeshStandardMaterial>()

/** Glossy moulded plastic. One shared material per colour. */
export function plastic(color: ColorName): MeshStandardMaterial {
  let material = materials.get(color)
  if (!material) {
    material = new MeshStandardMaterial({ color: PALETTE[color], roughness: 0.16, metalness: 0 })
    materials.set(color, material)
  }
  return material
}
