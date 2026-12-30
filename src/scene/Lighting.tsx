import { Environment, Lightformer } from '@react-three/drei'
import { useMemo } from 'react'
import { Object3D } from 'three'
import type { Framing } from './framing'
import { useRestored } from './Safari'

const SUN_OFFSET = [12, 16, 5] as const

/** The one light that casts shadows. */
export function Sun({ framing }: { framing: Framing }) {
  // Fit the shadow map to the model: any larger wastes resolution.
  const extent = Math.hypot(framing.width, framing.height) / 2
  const target = useMemo(() => {
    const object = new Object3D()
    object.position.y = framing.centerY
    return object
  }, [framing])

  return (
    <>
      <primitive object={target} />
      <directionalLight
        castShadow
        target={target}
        position={[SUN_OFFSET[0], SUN_OFFSET[1] + framing.centerY, SUN_OFFSET[2]]}
        intensity={1.35}
        color="#fff6ea"
        shadow-mapSize={[2048, 2048]}
        shadow-radius={3.5}
        shadow-bias={-0.0008}
        shadow-normalBias={0.04}
        shadow-camera-left={-extent}
        shadow-camera-right={extent}
        shadow-camera-top={extent}
        shadow-camera-bottom={-extent}
        shadow-camera-near={1}
        shadow-camera-far={50}
      />
    </>
  )
}

/**
 * A small photo studio. The reflections come from light panels rendered once
 * into a cube map, so there is no HDR file to download.
 */
export function Studio() {
  const restored = useRestored()
  return (
    <Environment key={restored} resolution={256} frames={1}>
      <color attach="background" args={['#cbc8c5']} />
      {/* Small, bright panels: crisp highlights without washing the colours out. */}
      <Lightformer form="rect" intensity={9} position={[-1, 9, -1.5]} target={[0, 0, 0]} scale={[9, 1.6, 1]} />
      <Lightformer form="rect" intensity={6} color="#fff0de" position={[8, 4, 3]} target={[0, 0, 0]} scale={[3, 5, 1]} />
      <Lightformer form="rect" intensity={4} color="#e3edff" position={[-8, 3, 2]} target={[0, 0, 0]} scale={[2, 6, 1]} />
      <Lightformer form="rect" intensity={1.6} position={[1, 3, 9]} target={[0, 0, 0]} scale={[8, 2.5, 1]} />
    </Environment>
  )
}
