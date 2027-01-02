import { ContactShadows } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useEffect, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { LinearToneMapping } from 'three'
import { releasePlastic } from '../materials/plastic'
import { releaseParts } from '../parts/catalog'
import { Safari } from './Safari'
import { CameraRig } from './CameraRig'
import type { Framing } from './framing'
import { Studio, Sun } from './Lighting'

interface StageProps {
  /** The build lifts out of view, on its way to the garden. */
  away: boolean
  /** Changes when a different model goes on the table: light and camera start afresh. */
  subject: string
  spin: boolean
  /** What the camera looks at now. */
  framing: Framing
  /** The whole model, which the light and the zoom range must cover. */
  limits: Framing
  children: ReactNode
  onPointerDown?: (event: PointerEvent) => void
  onPointerMove?: (event: PointerEvent) => void
  onClick?: (event: MouseEvent) => void
}

/** Canvas, light, camera and tabletop. Knows nothing about what stands on it. */
export function Stage({ away, subject, framing, limits, spin, children, ...events }: StageProps) {
  // The next table needs these again; the graphics memory they took up with this one is given back.
  useEffect(
    () => () => {
      releaseParts()
      releasePlastic()
    },
    [],
  )
  return (
    <Canvas
      {...events}
      className="stage"
      data-away={away}
      // Draw only when something changes, which keeps phones cool. `Safari` makes sure that it does.
      frameloop="demand"
      dpr={[1, 2]}
      shadows="percentage"
      camera={{ fov: 30, near: 1, far: 250 }}
      // Linear keeps bright plastic pure. Filmic curves fade sunlit yellows and oranges towards white.
      gl={{ alpha: true, toneMapping: LinearToneMapping, toneMappingExposure: 0.9 }}
      fallback={<p className="notice">This game needs WebGL, which this browser has turned off.</p>}
    >
      <Safari />
      <Studio />
      <Sun key={`sun ${subject}`} framing={limits} />
      <CameraRig key={`camera ${subject}`} spin={spin} framing={framing} limits={limits} />
      {/* Shows only the shadow, so the page's own backdrop is the table. */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <shadowMaterial color="#6a4256" opacity={0.2} />
      </mesh>
      {/* The soft dark right under something that stands on a table, which the lamp alone never makes. */}
      <ContactShadows position-y={0.004} scale={limits.width * 1.6} far={2.6} blur={2.1} opacity={0.42} resolution={256} color="#4a3340" />
      {children}
    </Canvas>
  )
}
