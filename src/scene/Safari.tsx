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

/** How often to make sure the picture is still moving, in ms. */
const CHECK = 1200
/** How many frames to wait for the normal drawing before taking over. */
const LISTEN = 10

/** What a 3D view needs to behave in Safari, on a Mac and on an iPhone. */
export function Safari() {
  const element = useThree((state) => state.gl.domElement)
  const controls = useThree((state) => state.controls) as CameraControls | null
  const invalidate = useThree((state) => state.invalidate)
  const get = useThree((state) => state.get)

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

  // Looks now and then whether what was asked for has been drawn. If the drawing has come to a
  // stop, as it can on a phone that was busy elsewhere, it is taken over from here.
  useEffect(() => {
    let seen = -1
    let still = 0
    let rescue = 0
    let listening = 0
    const drawn = () => get().gl.info.render.frame
    const draw = () => {
      rescue = requestAnimationFrame(draw)
      // Keeps quiet for a moment first. If something is drawn all the same, it was only slow.
      if (listening-- > 0) {
        if (drawn() === seen) return
        cancelAnimationFrame(rescue)
        rescue = 0
      } else get().advance(performance.now())
    }
    const check = () => {
      if (document.hidden || get().frameloop === 'never') return
      still = drawn() === seen ? still + 1 : 0
      seen = drawn()
      invalidate()
      if (still < 2) return
      // Started again each time, in case this frame gets lost as well.
      cancelAnimationFrame(rescue)
      listening = LISTEN
      draw()
    }
    const timer = setInterval(check, CHECK)
    window.addEventListener('pageshow', check)
    return () => {
      clearInterval(timer)
      cancelAnimationFrame(rescue)
      window.removeEventListener('pageshow', check)
    }
  }, [get, invalidate])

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
