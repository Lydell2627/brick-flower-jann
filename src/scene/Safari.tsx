import type { CameraControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useState } from 'react'

/** Safari's own event for a pinch on a trackpad. Every other browser sends a wheel instead. */
interface PinchEvent extends UIEvent {
  scale: number
}

/** Phones send it too, but there the camera already follows the fingers themselves. */
const TOUCH = navigator.maxTouchPoints > 0
/** How long a lost picture may take to come back by itself, in ms. */
const PATIENCE = 4000

/**
 * Counts how often the graphics have been lost and given back. Reflections are drawn only
 * once, so whatever makes them takes this as its key and draws them again.
 */
export function useRestored(): number {
  const element = useThree((state) => state.gl.domElement)
  const [times, setTimes] = useState(0)
  useEffect(() => {
    // After the renderer itself has got everything back.
    const again = () => setTimeout(() => setTimes((n) => n + 1))
    element.addEventListener('webglcontextrestored', again)
    return () => element.removeEventListener('webglcontextrestored', again)
  }, [element])
  return times
}

/** What a 3D view needs to behave in Safari, on a Mac and on an iPhone. */
export function Safari() {
  const element = useThree((state) => state.gl.domElement)
  const controls = useThree((state) => state.controls) as CameraControls | null
  const invalidate = useThree((state) => state.invalidate)

  // Pinching the trackpad moves the camera, not the page.
  useEffect(() => {
    if (TOUCH || !controls) return
    let last = 1
    const start = () => {
      last = 1
    }
    const change = (event: Event) => {
      const { scale } = event as PinchEvent
      if (!(scale > 0)) return
      void controls.dollyTo((controls.distance * last) / scale, false)
      last = scale
      invalidate()
    }
    element.addEventListener('gesturestart', start)
    element.addEventListener('gesturechange', change)
    return () => {
      element.removeEventListener('gesturestart', start)
      element.removeEventListener('gesturechange', change)
    }
  }, [element, controls, invalidate])

  // An iPhone short of memory throws pictures away while another app is open.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let lost = false
    const wait = () => {
      clearTimeout(timer)
      // Everything is saved, so starting over from the envelope costs nothing.
      if (lost && !document.hidden) timer = setTimeout(() => window.location.reload(), PATIENCE)
    }
    const lose = () => {
      lost = true
      wait()
    }
    const restore = () => {
      lost = false
      clearTimeout(timer)
      invalidate()
    }
    element.addEventListener('webglcontextlost', lose)
    element.addEventListener('webglcontextrestored', restore)
    document.addEventListener('visibilitychange', wait)
    return () => {
      clearTimeout(timer)
      element.removeEventListener('webglcontextlost', lose)
      element.removeEventListener('webglcontextrestored', restore)
      document.removeEventListener('visibilitychange', wait)
    }
  }, [element, invalidate])

  return null
}
