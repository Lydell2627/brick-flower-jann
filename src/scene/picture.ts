import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { useViewStore } from '../state/viewStore'

const BACKDROP = '#ffffff'

/** Draws what is on screen between the controls, on a plain backdrop. Set while the scene runs. */
let draw: (() => HTMLCanvasElement) | null = null

export function PictureTaker() {
  const get = useThree((state) => state.get)
  useEffect(() => {
    draw = () => {
      const { gl, scene, camera, size } = get()
      // The canvas is only readable straight after drawing.
      gl.render(scene, camera)
      const { top, bottom, left } = useViewStore.getState().insets
      const scale = gl.domElement.width / size.width
      const width = Math.round((size.width - left) * scale)
      const height = Math.round((size.height - top - bottom) * scale)
      const picture = document.createElement('canvas')
      picture.width = width
      picture.height = height
      const paint = picture.getContext('2d')!
      paint.fillStyle = BACKDROP
      paint.fillRect(0, 0, width, height)
      paint.drawImage(gl.domElement, left * scale, top * scale, width, height, 0, 0, width, height)
      return picture
    }
    return () => {
      draw = null
    }
  }, [get])
  return null
}

/** Hands over a picture of the build: the share sheet on a phone, a download elsewhere. */
export async function savePicture(name: string) {
  const picture = draw?.()
  if (!picture) return
  const blob = await new Promise<Blob | null>((resolve) => picture.toBlob(resolve, 'image/png'))
  if (!blob) return
  const file = new File([blob], `${name}.png`, { type: 'image/png' })
  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (error) {
      // Closing the share sheet is a choice, not a failure.
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}
