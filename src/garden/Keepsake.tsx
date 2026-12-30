import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { useGardenStore } from '../state/gardenStore'

const WIDTH = 720
const HEIGHT = 300

/** Set while the garden is on screen. */
let take: (() => void) | null = null

/** Keeps a small picture of the garden as it looks now, for the level menu. */
export const keepPicture = () => take?.()

export function Keepsake() {
  const get = useThree((state) => state.get)
  useEffect(() => {
    take = () => {
      const { gl, scene, camera } = get()
      // The canvas is only readable straight after drawing.
      gl.render(scene, camera)
      const { width, height } = gl.domElement
      const picture = document.createElement('canvas')
      picture.width = WIDTH
      picture.height = HEIGHT
      // The middle band of the view, where the flowers are.
      const wide = Math.min(width, height * (WIDTH / HEIGHT))
      const tall = wide * (HEIGHT / WIDTH)
      picture
        .getContext('2d')!
        .drawImage(gl.domElement, (width - wide) / 2, (height - tall) * 0.52, wide, tall, 0, 0, WIDTH, HEIGHT)
      useGardenStore.getState().keepPicture(picture.toDataURL('image/jpeg', 0.72))
    }
    return () => {
      take = null
    }
  }, [get])
  return null
}
