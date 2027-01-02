import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import type { Mesh, Object3D, PerspectiveCamera, Points, ShaderMaterial } from 'three'
import { useIsDone } from '../state/storyStore'
import { growth } from './growth'
import { climber, grass, hills, land, paperBag, sky, stonework, trees } from './nature'
import { bees, birds, fireflies, lanterns } from './effects'
import { bear, pads, pond, rushes } from './water'

/**
 * The land itself. Only the grass, the stones, the hills and the sky are there to begin
 * with. The rest is planted here but stays underground until the story brings it back.
 */
export function Scenery({ lush, beds }: { lush: number; beds: number }) {
  const fine = lush > 0.7
  const found = useIsDone('build:pip')
  const parts = useMemo(() => {
    const dense = 0.45 + lush * 0.55
    return {
      always: [sky(), hills(), land(), grass(fine ? 95000 : 41500, beds, fine ? 0.0165 : 0.024, fine), ...stonework(beds)],
      later: [
        [growth.orchard, trees(dense, false)],
        [growth.oak, [...trees(dense, true), birds(9, growth.oak)]],
        [growth.hive, [bees(Math.round(10 + lush * 10), growth.hive)]],
        [growth.lamps, [...lanterns(growth.lamps), fireflies(Math.round(60 + lush * 70))]],
        [growth.arch, [climber(0.5 + lush * 0.5)]],
        [growth.pond, [pond(), pads(26), rushes(Math.round(16 + lush * 22))]],
        [growth.stars, bear()],
      ] as const,
    }
  }, [lush, beds, fine])
  const bag = useMemo(paperBag, [])

  const everything: Object3D[] = [bag, ...parts.always, ...parts.later.flatMap(([, objects]) => objects as Object3D[])]
  useEffect(
    () => () =>
      everything.forEach((object) => {
        const { geometry, material } = object as Mesh
        geometry.dispose()
        for (const one of [material].flat()) one.dispose()
      }),
    [parts],
  )

  const height = useThree((state) => state.size.height * state.viewport.dpr)
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  useFrame(() => {
    // Points are sized in metres, so they need to know how many pixels that is.
    const scale = height / 2 / Math.tan((camera.fov * Math.PI) / 360)
    for (const [grown, objects] of parts.later) {
      for (const object of objects) {
        object.visible = grown.value > 0
        const uniforms = ((object as Points).material as ShaderMaterial).uniforms
        if (uniforms?.uScale) uniforms.uScale.value = scale
      }
    }
  })
  bag.visible = !found
  return everything.map((object) => <primitive key={object.uuid} object={object} />)
}
