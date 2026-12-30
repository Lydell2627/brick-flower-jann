import { CameraControls, CameraControlsImpl } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { MathUtils, type PerspectiveCamera } from 'three'
import { useViewStore } from '../state/viewStore'
import type { Framing } from './framing'

const { ACTION } = CameraControlsImpl

/** Orbit past any side, stop just short of the pole and of the tabletop. */
const MIN_POLAR = 0.05
const MAX_POLAR = Math.PI / 2 - 0.04

interface CameraRigProps {
  /** What to look at now. */
  framing: Framing
  /** The whole model, which sets how far out the camera may go. */
  limits: Framing
  /** Circles the build slowly until someone takes hold of the view. */
  spin: boolean
}

/** Radians per second. */
const SPIN_SPEED = 0.3

export function CameraRig({ framing, limits, spin }: CameraRigProps) {
  const controls = useRef<CameraControls>(null)
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const invalidate = useThree((state) => state.invalidate)
  const { width, height } = useThree((state) => state.size)
  const insets = useViewStore((state) => state.insets)
  const resetCount = useViewStore((state) => state.resetCount)

  // Keep the build in the middle of the space the controls leave free.
  useLayoutEffect(() => {
    camera.setViewOffset(width, height, -insets.left / 2, (insets.bottom - insets.top) / 2, width, height)
    invalidate()
  }, [camera, invalidate, width, height, insets])

  const halfFov = Math.tan(MathUtils.degToRad(camera.fov / 2))
  const freeWidth = Math.max(width - insets.left, width * 0.3)
  const freeHeight = Math.max(height - insets.top - insets.bottom, height * 0.3)
  const distanceTo = (view: Framing) =>
    Math.max(view.height / freeHeight, view.width / freeWidth) * (height / 2 / halfFov)
  const distance = distanceTo(framing)
  const furthest = distanceTo(limits) * 1.5

  const look = (animate: boolean, turn: boolean) => {
    const rig = controls.current
    if (!rig) return
    if (turn) {
      // Unwind whole turns first, so a reset takes the short way round.
      rig.normalizeRotations()
      void rig.rotateTo(MathUtils.degToRad(framing.azimuth), MathUtils.degToRad(framing.polar), animate)
    }
    void rig.dollyTo(distance, animate)
    void rig.moveTo(0, framing.centerY, 0, animate)
  }

  // Jump on first load. After that, follow the build but keep the angle the player chose.
  const settled = useRef(false)
  useEffect(() => {
    look(settled.current, !settled.current)
    settled.current = true
  }, [distance, framing.centerY])
  useEffect(() => {
    if (resetCount > 0) look(true, true)
  }, [resetCount])

  const spinning = useRef(false)
  useEffect(() => {
    spinning.current = spin
    invalidate()
  }, [spin, invalidate])
  useFrame((_, delta) => {
    if (!spinning.current) return
    void controls.current?.rotate(SPIN_SPEED * Math.min(delta, 1 / 30), 0, false)
    invalidate()
  })

  return (
    <CameraControls
      ref={controls}
      onControlStart={() => {
        spinning.current = false
      }}
      makeDefault
      smoothTime={0.3}
      draggingSmoothTime={0.14}
      minPolarAngle={MIN_POLAR}
      maxPolarAngle={MAX_POLAR}
      minDistance={Math.min(distance * 0.5, 9)}
      maxDistance={furthest}
      dollySpeed={0.6}
      mouseButtons={{ left: ACTION.ROTATE, right: ACTION.ROTATE, middle: ACTION.DOLLY, wheel: ACTION.DOLLY }}
      touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY, three: ACTION.NONE }}
    />
  )
}
