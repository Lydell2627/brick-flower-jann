import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BoxGeometry, Color, Float32BufferAttribute, Mesh, type BufferGeometry, type Group } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { play } from '../audio/sounds'
import { atDetail } from '../parts/detail'
import { heartGeometry } from '../parts/geometry'
import { useGardenStore } from '../state/gardenStore'
import { useStoryStore } from '../state/storyStore'
import { nextNote } from '../story/notes'
import { burst } from '../ui/burst'
import { natural } from './air'
import { ground, pathX } from './land'

/** How far down the path each note is hidden, and which side of it. */
const PLACES = [
  [4.7, -0.75],
  [3.2, 0.8],
  [1.9, -0.8],
  [4.9, 0.85],
  [2.6, 0.85],
  [3.9, -0.8],
  [0.9, 0.75],
  [5.6, -0.8],
  [-0.2, -0.85],
  [2.2, -0.9],
] as const

function envelope(): Mesh {
  const paint = (geometry: BufferGeometry, hex: string) => {
    const { r, g, b } = new Color(hex)
    const { count } = geometry.attributes.position!
    geometry.deleteAttribute('uv')
    geometry.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3))
    geometry.setAttribute('aShade', new Float32BufferAttribute(new Array(count).fill(0) as number[], 1))
    return geometry
  }
  const shape = mergeGeometries([
    paint(new BoxGeometry(0.34, 0.23, 0.022), '#ffe3ea'),
    paint(atDetail(0.6, () => heartGeometry(0.12, 0.05)).translate(0, 0.005, 0.018), '#f0447e'),
  ])
  return new Mesh(
    shape,
    natural({
      vivid: true,
      head: 'attribute vec3 color;',
      body: 'vPlace = (modelMatrix * vec4(position, 1.0)).xyz; vFacing = normalize(mat3(modelMatrix) * normal); vTone = color; vThrough = 0.35;',
      // Bright enough to be found in any light.
      tone: 'tone *= 1.35;',
    }),
  )
}

/** A small pink envelope bobbing over the grass, while there is one to find. */
export function HiddenNote() {
  const note = useStoryStore((state) => nextNote(state.done, state.seen))
  const settled = useGardenStore((state) => state.settled)
  return note === null || !settled ? null : <Floating key={note} note={note} />
}

function Floating({ note }: { note: number }) {
  const group = useRef<Group>(null)
  const mesh = useMemo(envelope, [])
  useEffect(
    () => () => {
      mesh.geometry.dispose()
      for (const material of [mesh.material].flat()) material.dispose()
    },
    [mesh],
  )
  const [z, side] = PLACES[note % PLACES.length]!
  const x = pathX(z) + side
  const y = ground(x, z)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    group.current?.position.set(x, y + 0.72 + Math.sin(t * 1.8) * 0.05, z)
    group.current?.rotation.set(-0.12, Math.sin(t * 0.9) * 0.45, Math.sin(t * 1.3) * 0.08)
  })
  const open = (event: ThreeEvent<MouseEvent>) => {
    const { talking, chat, read, say } = useGardenStore.getState()
    if (event.delta > 8 || (talking > 0 && !chat)) return
    event.stopPropagation()
    burst(event.nativeEvent.clientX, event.nativeEvent.clientY)
    play('page')
    say(null)
    read(note)
  }
  return (
    <group ref={group} scale={1.3}>
      <primitive object={mesh} />
      {/* A finger needs more to aim at than a small envelope. */}
      <mesh onClick={open}>
        <sphereGeometry args={[0.36, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}
