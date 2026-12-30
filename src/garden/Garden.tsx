import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { ACESFilmicToneMapping, type InstancedBufferGeometry, type Mesh } from 'three'
import { startAmbience } from '../audio/ambience'
import { PALETTE } from '../materials/palette'
import { FLOWERS } from '../models'
import { isPetal } from '../models/bloom'
import { useBuildStore } from '../state/buildStore'
import { plantedFlowers, useGardenStore } from '../state/gardenStore'
import { GardenControls } from '../ui/GardenControls'
import { air } from './air'
import { Butterflies } from './butterflies'
import { Keepsake } from './Keepsake'
import { SUN } from './land'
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
  const finished = useBuildStore((state) => state.finished)
  const arriving = useGardenStore((state) => state.arriving)
  const flowers = useMemo(() => plantedFlowers(finished), [finished])
  const flock = useMemo(() => new Butterflies(flowers.length === 0 ? 4 : SMALL ? 12 : 21), [])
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

  useEffect(() => startAmbience(), [])

  return (
    <main className="garden">
      <Canvas
        dpr={[1, SHARPEST]}
        camera={{ fov: 42, near: 0.08, far: 400 }}
        gl={{ toneMapping: ACESFilmicToneMapping, toneMappingExposure: 0.95, antialias: true }}
        onPointerMissed={() => useGardenStore.getState().lookAt(null)}
      >
        <Clock />
        <Pace />
        <Viewpoint />
        <Scenery lush={LUSH} beds={FLOWERS.length} />
        <Weather lush={LUSH} colors={colors} />
        <Planting flowers={flowers} lush={LUSH} flock={flock} />
        <Flight flock={flock} />
        {/* Sun and sky for the shiny bricks; everything else brings its own light. */}
        <directionalLight position={[SUN[0] * 20, SUN[1] * 20 + 5, SUN[2] * 20]} intensity={2.4} color="#ffd9a3" />
        <directionalLight position={[-3, 5, 8]} intensity={0.75} color="#dfe9ee" />
        <Environment resolution={64} frames={1}>
          <color attach="background" args={['#8d9a86']} />
          <Lightformer form="rect" intensity={1.5} color="#cfe0ea" position={[0, 9, 2]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} />
          <Lightformer form="rect" intensity={9} color="#ffd08a" position={[4, 3.2, -9]} target={[0, 0, 0]} scale={[4, 3, 1]} />
          <Lightformer form="rect" intensity={1.1} color="#f4efe0" position={[-2, 3, 9]} target={[0, 0, 0]} scale={[9, 4, 1]} />
        </Environment>
        <Keepsake />
      </Canvas>
      <div className="garden-veil" />
      <GardenControls />
    </main>
  )
}

function Clock() {
  useFrame((_, delta) => {
    air.uTime.value += tick(delta)
  })
  return null
}

function Flight({ flock }: { flock: Butterflies }) {
  useEffect(() => () => flock.dispose(), [flock])
  useFrame((_, delta) => flock.fly(air.uTime.value, tick(delta)))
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
