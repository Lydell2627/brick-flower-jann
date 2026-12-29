import { Environment, Lightformer } from '@react-three/drei'

/** How far from the centre the sun's shadow reaches. */
const SHADOW_EXTENT = 13

/**
 * A small photo studio. The reflections come from light panels rendered once
 * into a cube map, so there is no HDR file to download.
 */
export function Lighting() {
  return (
    <>
      <directionalLight
        castShadow
        position={[12, 16, 5]}
        intensity={2.2}
        color="#fff3e2"
        shadow-mapSize={[2048, 2048]}
        shadow-radius={3.5}
        shadow-bias={-0.0008}
        shadow-normalBias={0.04}
        shadow-camera-left={-SHADOW_EXTENT}
        shadow-camera-right={SHADOW_EXTENT}
        shadow-camera-top={SHADOW_EXTENT}
        shadow-camera-bottom={-SHADOW_EXTENT}
        shadow-camera-near={1}
        shadow-camera-far={50}
      />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#b3a08f']} />
        {/* Small, bright panels: crisp highlights without washing the colours out. */}
        <Lightformer form="rect" intensity={9} position={[-1, 9, -1.5]} target={[0, 0, 0]} scale={[9, 1.6, 1]} />
        <Lightformer form="rect" intensity={6} color="#fff0de" position={[8, 4, 3]} target={[0, 0, 0]} scale={[3, 5, 1]} />
        <Lightformer form="rect" intensity={4} color="#e3edff" position={[-8, 3, 2]} target={[0, 0, 0]} scale={[2, 6, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[1, 3, 9]} target={[0, 0, 0]} scale={[8, 2.5, 1]} />
      </Environment>
    </>
  )
}
