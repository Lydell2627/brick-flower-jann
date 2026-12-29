import { CameraControls, CameraControlsImpl } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useCallback, useEffect, useRef } from 'react'
import { MathUtils, type PerspectiveCamera } from 'three'
import { useViewStore } from '../state/viewStore'

const { ACTION } = CameraControlsImpl

/** The space the opening view must contain, centred on `centerY`. */
export interface Framing {
  width: number
  height: number
  centerY: number
  /** Camera angle from straight up, in degrees. */
  polar: number
  azimuth: number
}

/** Orbit past any side, stop just short of the pole and of the tabletop. */
const MIN_POLAR = 0.05
const MAX_POLAR = Math.PI / 2 - 0.04

export function CameraRig({ framing }: { framing: Framing }) {
  const controls = useRef<CameraControls>(null)
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const aspect = useThree((state) => state.size.width / state.size.height)
  const resetCount = useViewStore((state) => state.resetCount)

  const halfFov = Math.tan(MathUtils.degToRad(camera.fov / 2))
  const distance = Math.max(framing.height / 2 / halfFov, framing.width / 2 / (halfFov * aspect))

  const frame = useCallback(
    (animate: boolean) => {
      const rig = controls.current
      if (!rig) return
      // Unwind whole turns first, so a reset takes the short way round.
      rig.normalizeRotations()
      void rig.rotateTo(MathUtils.degToRad(framing.azimuth), MathUtils.degToRad(framing.polar), animate)
      void rig.dollyTo(distance, animate)
      void rig.moveTo(0, framing.centerY, 0, animate)
    },
    [distance, framing],
  )

  // Jump on first load and whenever the screen changes shape; glide on request.
  useEffect(() => frame(false), [frame])
  useEffect(() => {
    if (resetCount > 0) frame(true)
    // Only a new request should trigger the glide, not a new `frame`.
  }, [resetCount])

  return (
    <CameraControls
      ref={controls}
      makeDefault
      smoothTime={0.3}
      draggingSmoothTime={0.14}
      minPolarAngle={MIN_POLAR}
      maxPolarAngle={MAX_POLAR}
      minDistance={distance * 0.35}
      maxDistance={distance * 1.5}
      dollySpeed={0.6}
      mouseButtons={{ left: ACTION.ROTATE, right: ACTION.ROTATE, middle: ACTION.DOLLY, wheel: ACTION.DOLLY }}
      touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY, three: ACTION.NONE }}
    />
  )
}
