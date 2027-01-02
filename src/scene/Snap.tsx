import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Color, MathUtils, Object3D, Vector3, type Group, type InstancedMesh, type Mesh, type MeshBasicMaterial } from 'three'
import { PALETTE } from '../materials/palette'
import { approach, pieceBounds } from '../models/bounds'
import { reducedMotion } from '../motion'
import { atDetail } from '../parts/detail'
import { heartGeometry } from '../parts/geometry'
import { LANDING, travelTime, useBuildStore } from '../state/buildStore'

/*
 * What a block does to the air as it clicks home: a ring of light running out from under it,
 * and a few small bits of its own colour thrown up. Gone in half a second.
 */

const LASTS = 0.72
const BITS = 16
const scratch = new Object3D()
const white = new Color('#ffffff')

export function Snap() {
  const ring = useRef<Mesh>(null)
  const bits = useRef<InstancedMesh>(null)
  const group = useRef<Group>(null)
  const since = useRef(Infinity)
  const arrival = useBuildStore((state) => state.arrival)
  const heart = useMemo(() => atDetail(0.4, () => heartGeometry(0.3, 0.1)), [])
  useEffect(() => () => heart.dispose(), [heart])
  const flights = useRef(Array.from({ length: BITS }, () => ({ out: new Vector3(), up: 0, spin: 0, size: 0 })))
  const reach = useRef(1)

  useLayoutEffect(() => {
    if (!arrival || reducedMotion.matches || !group.current || !bits.current || !ring.current) return
    const piece = useBuildStore.getState().flower.pieces.find(({ id }) => id === arrival.id)
    if (!piece) return
    since.current = -travelTime(arrival.from) * LANDING
    const box = pieceBounds(piece)
    const size = box.getSize(new Vector3())
    // Where it grips: under a brick, or at the joint of a petal.
    const way = approach(piece)
    const upright = way.y > 0.9
    group.current.position.set(...piece.position)
    group.current.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way)
    reach.current = upright ? Math.max(size.x, size.z) / 2 : 0.55
    const color = new Color(PALETTE[piece.color])
    ;(ring.current.material as MeshBasicMaterial).color.copy(color).lerp(white, 0.35)
    flights.current.forEach((flight, i) => {
      const angle = ((i + Math.random() * 0.7) / BITS) * Math.PI * 2
      flight.out.set(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(2 + Math.random() * 2.6)
      flight.up = 2.4 + Math.random() * 3.4
      flight.spin = (Math.random() - 0.5) * 14
      flight.size = 0.8 + Math.random() * 0.9
      bits.current!.setColorAt(i, i % 3 === 0 ? new Color(PALETTE.sunshine) : i % 3 === 1 ? color : new Color(PALETTE.pink))
    })
    if (bits.current.instanceColor) bits.current.instanceColor.needsUpdate = true
  }, [arrival])

  useFrame(({ invalidate }, delta) => {
    if (!group.current || !ring.current || !bits.current) return
    const going = since.current < LASTS
    group.current.visible = going && since.current > 0
    if (!going) return
    since.current += Math.min(delta, 1 / 30)
    invalidate()
    const t = MathUtils.clamp(since.current / LASTS, 0, 1)
    const open = 1 - (1 - t) ** 3
    ring.current.scale.setScalar(reach.current * 0.95 + open * 1.15)
    ;(ring.current.material as MeshBasicMaterial).opacity = 0.9 * (1 - t) ** 1.5
    flights.current.forEach(({ out, up, spin, size }, i) => {
      scratch.position.copy(out).multiplyScalar(open * 0.42).addScaledVector(out, reach.current / 2.6)
      scratch.position.y = up * t - 4.2 * t * t
      scratch.rotation.set(spin * t, i, spin * t * 0.7)
      scratch.scale.setScalar(size * Math.sin(Math.min(1, t * 1.15) * Math.PI))
      scratch.updateMatrix()
      bits.current!.setMatrixAt(i, scratch.matrix)
    })
    bits.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group ref={group} visible={false}>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.05}>
        <ringGeometry args={[0.8, 1, 56]} />
        <meshBasicMaterial transparent depthWrite={false} toneMapped={false} side={2} />
      </mesh>
      <instancedMesh ref={bits} args={[heart, undefined, BITS]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.4} />
      </instancedMesh>
    </group>
  )
}
