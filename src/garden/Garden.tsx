import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ACESFilmicToneMapping, Vector3, type DirectionalLight, type InstancedBufferGeometry, type Mesh } from 'three'
import { startAmbience } from '../audio/ambience'
import { PALETTE } from '../materials/palette'
import { FLOWERS } from '../models'
import { isPetal } from '../models/bloom'
import { Safari, useRestored } from '../scene/Safari'
import { plantedModels, useGardenStore } from '../state/gardenStore'
import { hourOf } from '../state/hour'
import { useIsDone, useStoryStore } from '../state/storyStore'
import { GardenHeader } from '../ui/GardenHeader'
import { Story } from '../ui/Story'
import { air } from './air'
import { Butterflies } from './butterflies'
import { SUN } from './land'
import { HiddenNote } from './HiddenNote'
import { Memory } from './Memory'
import { growth } from './growth'
import { Pip } from './Pip'
import { Planting } from './Planting'
import { Scenery } from './Scenery'
import { tick } from './tick'
import { Viewpoint } from './Viewpoint'
import { Weather } from './Weather'

/** Phones get about half as many of everything, which at their size looks as full. */
const SMALL = window.matchMedia('(pointer: coarse), (max-width: 700px)').matches
const LUSH = SMALL ? 0.5 : 1
const SHARPEST = SMALL ? 1.6 : 1.75

export default function Garden() {
  // What is planted is settled on the way in: anything new comes with a visit of its own.
  const [flowers] = useState(() => plantedModels(useStoryStore.getState().done))
  useLayoutEffect(() => useGardenStore.setState({ standing: flowers.map(({ id }) => id) }), [flowers])
  const sunny = useIsDone('build:sundial')
  const many = useIsDone('puzzle:butterflies')
  const covered = useStoryStore((state) => state.open !== null)
  const arriving = useGardenStore((state) => state.arriving)
  const flock = useMemo(() => new Butterflies(SMALL ? 12 : 21), [])
  // The flower on its way has nothing to shed yet.
  const colors = useMemo(
    () => [
      ...new Set(
        flowers
          .filter(({ id }) => id !== arriving)
          .flatMap(({ pieces }) => pieces.filter(isPetal).map(({ color }) => PALETTE[color])),
      ),
    ],
    [flowers, arriving],
  )

  useEffect(() => startAmbience(() => ({ hour: hourOf(useStoryStore.getState().done), trees: growth.oak.value > 0, pond: growth.pond.value > 0.5 })), [])

  return (
    <main className="garden">
      <Canvas
        // Nobody can see it behind a puzzle, so it rests, and the phone stays cool.
        frameloop={covered ? 'never' : 'always'}
        dpr={[1, SHARPEST]}
        camera={{ fov: 42, near: 0.08, far: 400 }}
        gl={{ toneMapping: ACESFilmicToneMapping, toneMappingExposure: 0.95, antialias: true }}
        onPointerMissed={() => useGardenStore.getState().lookAt(null)}
      >
        <Safari />
        <Memory />
        <Clock />
        <Pace />
        <Viewpoint />
        <Scenery lush={LUSH} beds={FLOWERS.length} />
        <Weather lush={LUSH} colors={colors} />
        <Planting flowers={flowers} lush={LUSH} flock={flock} />
        {/* Butterflies need warmth, so they come with the sun. */}
        {sunny && <Flight flock={flock} />}
        {many && <Kaleidoscope />}
        <Pip />
        <HiddenNote />
        <BrickLight />
        <Reflections />
      </Canvas>
      <div className="garden-veil" />
      <GardenHeader />
      <Story />
    </main>
  )
}

/** What the shiny bricks mirror. */
function Reflections() {
  const restored = useRestored()
  return (
    <Environment key={restored} resolution={64} frames={1}>
      <color attach="background" args={['#8d9a86']} />
      <Lightformer form="rect" intensity={1.5} color="#cfe0ea" position={[0, 9, 2]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} />
      <Lightformer form="rect" intensity={9} color="#ffd08a" position={[4, 3.2, -9]} target={[0, 0, 0]} scale={[4, 3, 1]} />
      <Lightformer form="rect" intensity={1.1} color="#f4efe0" position={[-2, 3, 9]} target={[0, 0, 0]} scale={[9, 4, 1]} />
    </Environment>
  )
}

function Clock() {
  useFrame((_, delta) => {
    air.uTime.value += tick(delta)
  })
  return null
}

/** Sun and sky for the shiny bricks, following the mood. Everything else brings its own light. */
function BrickLight() {
  const sun = useRef<DirectionalLight>(null)
  const sky = useRef<DirectionalLight>(null)
  const scene = useThree((state) => state.scene)
  useFrame(() => {
    const { uSunny, uDark, uSunColor, uSkyColor } = air
    if (!sun.current || !sky.current) return
    sun.current.color.copy(uSunColor.value).multiplyScalar(0.36)
    sun.current.intensity = 1.1 + uSunny.value * 1.3
    sky.current.color.copy(uSkyColor.value)
    sky.current.intensity = 1.25 - uSunny.value * 0.45 - uDark.value * 0.5
    scene.environmentIntensity = 0.55 + uSunny.value * 0.45 - uDark.value * 0.3
  })
  return (
    <>
      <directionalLight ref={sun} position={[SUN[0] * 20, SUN[1] * 20 + 5, SUN[2] * 20]} />
      <directionalLight ref={sky} position={[-3, 5, 8]} />
    </>
  )
}

function Flight({ flock }: { flock: Butterflies }) {
  useEffect(() => () => flock.dispose(), [flock])
  useFrame((_, delta) => flock.fly(air.uTime.value, tick(delta)))
  return <primitive object={flock} />
}

/** A lot of butterflies all together. They come up out of the grass in one cloud, and then go where they like. */
function Kaleidoscope() {
  const flock = useMemo(() => new Butterflies(SMALL ? 20 : 39), [])
  useEffect(() => {
    flock.gather(new Vector3(0.2, 1.5, 1.6), 1)
    return () => flock.dispose()
  }, [flock])
  useFrame((_, delta) => {
    flock.visible = growth.flutter.value > 0
    if (flock.visible) flock.fly(air.uTime.value, tick(delta))
  })
  return <primitive object={flock} />
}

/** Frames measured together, and the slowest average that still looks smooth, in seconds. */
const SAMPLE = 50
const SMOOTH = 1 / 46

/** Watches how fast frames come, and trades sharpness and grass for smoothness if they are slow. */
function Pace() {
  const setDpr = useThree((state) => state.setDpr)
  const scene = useThree((state) => state.scene)
  const spent = useRef({ frames: 0, time: 0, step: 0 })
  useFrame((_, delta) => {
    const now = spent.current
    // Long gaps are the page loading or hidden, not the garden being slow.
    if (delta > 0.2) return
    now.frames++
    now.time += delta
    if (now.frames < SAMPLE) return
    const average = now.time / now.frames
    now.frames = now.time = 0
    if (average < SMOOTH || now.step >= 4) return
    now.step++
    setDpr(Math.max(0.85, Math.min(window.devicePixelRatio, SHARPEST) * 0.82 ** now.step))
    scene.traverse((object) => {
      const { geometry } = object as Mesh
      if (object.name === 'grass') (geometry as InstancedBufferGeometry).instanceCount *= 0.78
      // Every other step also thins the wild flowers a little.
      if (object.name === 'wild' && now.step % 2 === 0) (geometry as InstancedBufferGeometry).instanceCount *= 0.82
    })
  })
  return null
}
