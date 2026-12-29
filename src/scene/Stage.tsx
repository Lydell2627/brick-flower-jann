import { Canvas } from '@react-three/fiber'
import type { ReactNode } from 'react'
import { NeutralToneMapping } from 'three'
import { CameraRig } from './CameraRig'
import type { Framing } from './framing'
import { Lighting } from './Lighting'

/** Canvas, light, camera and tabletop. Knows nothing about what stands on it. */
export function Stage({ framing, children }: { framing: Framing; children: ReactNode }) {
  return (
    <Canvas
      className="stage"
      // Draw only when something changes, which keeps phones cool.
      frameloop="demand"
      dpr={[1, 2]}
      shadows="percentage"
      camera={{ fov: 30, near: 1, far: 250 }}
      gl={{ alpha: true, toneMapping: NeutralToneMapping }}
      fallback={<p className="no-webgl">This game needs WebGL, which this browser has turned off.</p>}
    >
      <Lighting framing={framing} />
      <CameraRig framing={framing} />
      {/* Shows only the shadow, so the page's own backdrop is the table. */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <shadowMaterial color="#7a3416" opacity={0.3} />
      </mesh>
      {children}
    </Canvas>
  )
}
