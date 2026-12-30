import { useEffect, useMemo } from 'react'
import type { InstancedBufferGeometry, Mesh } from 'three'
import { archway, grass, hills, land, sky, stonework, trees } from './scenery'

/** The garden before any flowers: sky, hills, turf, trees and old stones. */
export function Scenery({ lush, beds }: { lush: number; beds: number }) {
  const fine = lush > 0.7
  const parts = useMemo<Mesh[]>(
    () => [
      sky(),
      hills(),
      land(),
      grass(fine ? 92000 : 40000, beds, fine ? 0.0165 : 0.024, fine),
      ...trees(0.45 + lush * 0.55),
      ...stonework(beds),
      ...archway(0.5 + lush * 0.5),
    ],
    [lush, beds],
  )
  useEffect(
    () => () =>
      parts.forEach(({ geometry, material }) => {
        ;(geometry as InstancedBufferGeometry).dispose()
        for (const one of [material].flat()) one.dispose()
      }),
    [parts],
  )
  return parts.map((part) => <primitive key={part.uuid} object={part} />)
}
