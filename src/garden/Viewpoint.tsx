import { CameraControls, CameraControlsImpl } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Vector3, type PerspectiveCamera } from 'three'
import { FLOWERS } from '../models'
import type { FlowerModel } from '../models/types'
import { reducedMotion } from '../motion'
import { useGardenStore } from '../state/gardenStore'
import { ground, pathX } from './land'
import { bedOf, heightOf, PLANTING_TIMES } from './Planting'
import { tick } from './tick'

const { ACTION } = CameraControlsImpl

/** Where to stand and what to look at. */
type View = readonly [eye: Vector3, target: Vector3]

const HOME: View = [new Vector3(0.5, 2.35, 12.4), new Vector3(0.15, 1.25, -2.5)]
/** Closer in and looking a little down, so flowers and not sky fill a tall screen. */
const HOME_TALL: View = [new Vector3(0.7, 3.1, 10.6), new Vector3(0.1, 0.75, -1.5)]

/** Stands on the path side of a flower, `away` metres off and `up` above its foot. */
function facing(flower: FlowerModel, away: number, up: number, at: number): View {
  const { x, z } = bedOf(flower)
  const foot = ground(x, z)
  const side = Math.sign(pathX(z) - x) * 0.55
  const length = Math.hypot(side, 1)
  const eye = new Vector3(x + (side / length) * away, 0, z + (1 / length) * away)
  eye.y = Math.max(foot + up, ground(eye.x, eye.z) + 0.45)
  return [eye, new Vector3(x, foot + heightOf(flower) * at, z)]
}

/** Slow enough to feel like a held breath; quick again as soon as a hand is on it. */
const GLIDE = 1.5
const TOUCH = 0.28

export function Viewpoint() {
  const controls = useRef<CameraControls>(null)
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const { width, height } = useThree((state) => state.size)
  const arriving = useGardenStore((state) => state.arriving)
  const closeUp = useGardenStore((state) => state.closeUp)
  const time = useRef(0)
  const touched = useRef(-100)
  const pulledBack = useRef(arriving === null)
  const flowerOf = (id: string | null) => FLOWERS.find((flower) => flower.id === id)

  // A tall phone screen sees less from side to side, so it gets a wider lens.
  const tall = width / height < 0.8
  useEffect(() => {
    camera.fov = tall ? 58 : 42
    camera.updateProjectionMatrix()
  }, [camera, tall])

  const home = tall ? HOME_TALL : HOME
  const go = ([eye, target]: View, glide: number) => {
    const rig = controls.current
    if (!rig) return
    rig.smoothTime = glide || TOUCH
    void rig.setLookAt(eye.x, eye.y, eye.z, target.x, target.y, target.z, glide > 0 && !reducedMotion.matches)
  }

  useEffect(() => {
    const flower = flowerOf(arriving)
    if (flower) go(facing(flower, tall ? 4.1 : 4.4, 0.7, 0.9), 0)
    else go([home[0].clone().add(new Vector3(0, 1.1, 2.4)), home[1]], 0)
    if (!flower) go(home, 2.4)
  }, [])

  const seen = useRef<string | null>(null)
  useEffect(() => {
    if (closeUp === seen.current) return
    seen.current = closeUp
    const flower = flowerOf(closeUp)
    go(flower ? facing(flower, tall ? 3.6 : 3.2, 1.25, 0.62) : home, flower ? 0.8 : 1.1)
  }, [closeUp])

  useFrame((_, sinceLast) => {
    const delta = tick(sinceLast)
    time.current += delta
    const t = time.current
    if (!pulledBack.current && t > PLANTING_TIMES.LAND + 0.5) {
      pulledBack.current = true
      const flower = flowerOf(arriving)
      if (flower) go(facing(flower, tall ? 5.4 : 5.2, 2.35, 0.36), GLIDE)
    }
    // The view breathes a little while nobody is steering.
    if (t - touched.current > 5 && !reducedMotion.matches) {
      void controls.current?.rotate(Math.cos(t * 0.17) * 0.0135 * delta, Math.sin(t * 0.23) * 0.002 * delta, false)
    }
  })

  return (
    <CameraControls
      ref={controls}
      makeDefault
      draggingSmoothTime={0.18}
      minPolarAngle={0.95}
      maxPolarAngle={1.53}
      minAzimuthAngle={-1.2}
      maxAzimuthAngle={1.2}
      minDistance={1.6}
      maxDistance={16.5}
      dollySpeed={0.5}
      azimuthRotateSpeed={0.55}
      polarRotateSpeed={0.45}
      onControlStart={() => {
        touched.current = time.current
        if (controls.current) controls.current.smoothTime = TOUCH
      }}
      onControl={() => {
        touched.current = time.current
      }}
      mouseButtons={{ left: ACTION.ROTATE, right: ACTION.ROTATE, middle: ACTION.DOLLY, wheel: ACTION.DOLLY }}
      touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY, three: ACTION.NONE }}
    />
  )
}
