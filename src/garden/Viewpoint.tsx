import { CameraControls, CameraControlsImpl } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Vector3, type PerspectiveCamera } from 'three'
import { modelOf } from '../models'
import type { FlowerModel } from '../models/types'
import { reducedMotion } from '../motion'
import { JUMP } from '../story/jump'
import { useGardenStore } from '../state/gardenStore'
import type { Sight } from '../state/gardenStore'
import { BANK, footOf, ground, pathX, POND, STONE } from './land'
import { heightOf, placeOf, PLANTING_TIMES } from './Planting'
import { tick } from './tick'

const { ACTION } = CameraControlsImpl

/** Where to stand and what to look at. */
type View = readonly [eye: Vector3, target: Vector3]

const HOME: View = [new Vector3(0.5, 2.35, 12.4), new Vector3(0.15, 1.25, -2.5)]
/** Closer in and looking a little down, so flowers and not sky fill a tall screen. */
const HOME_TALL: View = [new Vector3(0.7, 3.1, 10.6), new Vector3(0.1, 0.75, -1.5)]

/** Stands on the path side of something built. `away` and `up` are for a flower; bigger things get more room. */
function facing(model: FlowerModel, away: number, up: number, at: number): View {
  const { x, z } = placeOf(model)
  const tall = heightOf(model)
  const room = Math.max(1, tall / 1.55)
  const foot = footOf(model.id, x, z)
  const side = Math.abs(pathX(z) - x) < 0.3 ? 0.2 : Math.sign(pathX(z) - x) * 0.55
  const length = Math.hypot(side, 1)
  const eye = new Vector3(x + (side / length) * away * room, 0, z + (1 / length) * away * room)
  eye.y = Math.max(foot + up * Math.sqrt(room), ground(eye.x, eye.z) + 0.45)
  return [eye, new Vector3(x, foot + tall * at, z)]
}

/** Where to stand to see a part of the garden coming back. */
const SIGHTS: Record<Sight, (tall: boolean) => View> = {
  stone: (tall) => {
    const foot = ground(STONE.x, STONE.z)
    const away = tall ? 2.1 : 1.75
    return [new Vector3(STONE.x - 0.75 * away * 0.55, foot + 0.85, STONE.z + away), new Vector3(STONE.x - 0.05, foot + 0.42, STONE.z)]
  },
  path: (tall) => [new Vector3(1.6, tall ? 5.4 : 4.3, 14.2), new Vector3(0.1, 0, 1.5)],
  sun: (tall) => (tall ? HOME_TALL : HOME),
  orchard: (tall) => [new Vector3(0.4, tall ? 3 : 2.6, 9), new Vector3(-1.2, 3, -14)],
  oak: () => [new Vector3(0.4, 2.2, -3), new Vector3(5.4, 4.2, -15)],
  hive: (tall) => (tall ? HOME_TALL : HOME),
  lamps: (tall) => [new Vector3(0.9, tall ? 3.6 : 2.9, 12.9), new Vector3(0.1, 0.4, -1)],
  arch: () => [new Vector3(0.6, 1.9, -7.5), new Vector3(0, 1.4, -15)],
  // Low enough, and far enough round, for the moon to be in it.
  pond: (tall) => [new Vector3(POND[0].x - 0.1, BANK + (tall ? 1.75 : 1.5), POND[0].z + (tall ? 6.3 : 5.4)), new Vector3(POND[0].x + 0.35, BANK + 0.25, POND[0].z - 1)],
  // Low down and looking up, as anybody would.
  stars: () => [new Vector3(0.3, 1.25, 9.4), new Vector3(0.1, 4.3, -3)],
  flutter: (tall) => [new Vector3(0.5, 1.7, 7.4), new Vector3(0, tall ? 1.7 : 1.5, -2)],
}

/** `?look=pond` or `?look=frog` stands in front of something straight away, for checking. */
const LOOK = JUMP > 0 ? new URLSearchParams(window.location.search).get('look') : null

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
  const sight = useGardenStore((state) => state.sight)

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
    if (LOOK) {
      const model = modelOf(LOOK)
      return go(model ? facing(model, tall ? 3.6 : 3.2, 1.25, 0.62) : (SIGHTS[LOOK as Sight]?.(tall) ?? home), 0)
    }
    const flower = arriving === 'pip' ? undefined : modelOf(arriving)
    if (arriving === 'pip') return go(SIGHTS.stone(tall), 0)
    if (flower) go(facing(flower, tall ? 4.1 : 4.4, 0.7, 0.9), 0)
    else go([home[0].clone().add(new Vector3(0, 1.1, 2.4)), home[1]], 0)
    if (!flower) go(home, 2.4)
  }, [])

  // The story can ask everyone to look at something, then lets go of the view again.
  const looked = useRef<Sight | null>(null)
  useEffect(() => {
    if (sight === looked.current) return
    looked.current = sight
    if (sight) go(SIGHTS[sight](tall), 1.5)
    else if (!arriving) go(home, 1.6)
  }, [sight])

  const seen = useRef<string | null>(null)
  useEffect(() => {
    if (closeUp === seen.current) return
    seen.current = closeUp
    const flower = modelOf(closeUp)
    go(flower ? facing(flower, tall ? 3.6 : 3.2, 1.25, 0.62) : home, flower ? 0.8 : 1.1)
  }, [closeUp])

  useFrame((_, sinceLast) => {
    const delta = tick(sinceLast)
    time.current += delta
    const t = time.current
    if (!pulledBack.current && t > PLANTING_TIMES.LAND + 0.5) {
      pulledBack.current = true
      const flower = arriving === 'pip' ? undefined : modelOf(arriving)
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
