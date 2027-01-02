import { Color, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, type Material } from 'three'
import { PALETTE, type ColorName } from './palette'

const made: Material[] = []
/** Gives back what the materials so far have taken up on the graphics card. They set themselves up again when needed. */
export const releasePlastic = () => made.forEach((material) => material.dispose())

/** One shared material per colour, made on first use. */
function perColor(make: (color: ColorName) => MeshStandardMaterial) {
  const materials = new Map<ColorName, MeshStandardMaterial>()
  return (color: ColorName) => {
    let material = materials.get(color)
    if (!material) {
      material = make(color)
      materials.set(color, material)
      made.push(material)
    }
    return material
  }
}

/** The light in an eye. */
export const GLINT = new MeshBasicMaterial({ color: '#ffffff', toneMapped: false })
/** The same, on a block in the hand, which is drawn last. */
export const GLINT_IN_HAND = new MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true })

/**
 * Glossy moulded plastic: a soft body with a hard, clear skin over it. The body keeps the
 * colour deep, and the skin is what the lamps are seen in.
 */
export const plastic = perColor(
  (color) => new MeshPhysicalMaterial({ color: PALETTE[color], vertexColors: true, roughness: 0.5, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.08, envMapIntensity: 0.9 }),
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

/** The same plastic, drawn after everything else: for a block in the hand, which is in front of the build. */
export const inHand = perColor((color) => {
  const material = plastic(color).clone()
  // Nothing shows through it. This only puts it last in line.
  material.transparent = true
  return material
})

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
