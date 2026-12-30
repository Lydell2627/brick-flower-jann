import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import type { PerspectiveCamera, Points, ShaderMaterial } from 'three'
import { loosePetals, mist, pollen, rays, sparkles } from './weather'

/** Sun rays, mist, dew, pollen and loose petals. */
export function Weather({ lush, colors }: { lush: number; colors: readonly string[] }) {
  const height = useThree((state) => state.size.height * state.viewport.dpr)
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const still = useMemo(
    () => ({ rays: rays(Math.round(14 + lush * 14)), mist: mist(Math.round(4 + lush * 6)) }),
    [lush],
  )
  const specks = useMemo<Points[]>(() => [sparkles(Math.round(900 * lush)), pollen(Math.round(200 * lush))], [lush])
  const petals = useMemo(
    () => (colors.length > 0 ? loosePetals(Math.round(46 * lush), colors) : null),
    [lush, colors.join()],
  )

  // Specks are sized in metres, so they need to know how many pixels that is.
  useFrame(() => {
    const scale = height / 2 / Math.tan((camera.fov * Math.PI) / 360)
    for (const { material } of specks) (material as ShaderMaterial).uniforms.uScale!.value = scale
  })

  const all = [still.rays, still.mist, ...specks, ...(petals ? [petals] : [])]
  useEffect(
    () => () =>
      all.forEach(({ geometry, material }) => {
        geometry.dispose()
        ;[material].flat().forEach((one) => one.dispose())
      }),
    [still, specks, petals],
  )
  return all.map((one) => <primitive key={one.uuid} object={one} />)
}
