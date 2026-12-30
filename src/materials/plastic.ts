import { Color, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import { PALETTE, type ColorName } from './palette'

/** One shared material per colour, made on first use. */
function perColor(make: (color: ColorName) => MeshStandardMaterial) {
  const materials = new Map<ColorName, MeshStandardMaterial>()
  return (color: ColorName) => {
    let material = materials.get(color)
    if (!material) {
      material = make(color)
      materials.set(color, material)
    }
    return material
  }
}

/** The light in an eye. */
export const GLINT = new MeshBasicMaterial({ color: '#ffffff', toneMapped: false })

/** Glossy moulded plastic. */
export const plastic = perColor(
  (color) => new MeshStandardMaterial({ color: PALETTE[color], roughness: 0.16, metalness: 0 }),
)

/** Matt, for the drawings in the book. */
export const printed = perColor(
  (color) => new MeshStandardMaterial({ color: PALETTE[color], roughness: 0.72, metalness: 0 }),
)

const PAPER = new Color('#ffffff')

/** Washed out, for blocks the book shows as already built. */
export const faded = perColor(
  (color) =>
    new MeshStandardMaterial({ color: new Color(PALETTE[color]).lerp(PAPER, 0.72), roughness: 0.6 }),
)

/** See-through, for a spot waiting to be filled. */
export const ghost = perColor(
  (color) =>
    new MeshStandardMaterial({
      color: new Color(PALETTE[color]).lerp(new Color('white'), 0.35),
      emissive: PALETTE[color],
      emissiveIntensity: 0.35,
      roughness: 0.4,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
)
