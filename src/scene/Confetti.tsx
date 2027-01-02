import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Color, Object3D, type InstancedMesh } from 'three'
import { PALETTE } from '../materials/palette'
import { isPetal } from '../models/bloom'
import { modelBounds } from '../models/bounds'
import { reducedMotion } from '../motion'
import { atDetail } from '../parts/detail'
import { heartGeometry } from '../parts/geometry'
import { useBuildStore, useFlower } from '../state/buildStore'

/** Plays once for each time the flower is finished. */
export function Confetti() {
  const celebration = useBuildStore((state) => state.celebration)
  if (celebration === 0 || reducedMotion.matches) return null
  return <Burst key={celebration} />
}

const COUNT = 132
const DURATION = 5
const DELAY = 1.1
const GRAVITY = 7
/** Flat pieces flutter down at a steady speed rather than speeding up. */
const FALL_SPEED = 4.5

const COLORS = ['pink', 'blush', 'blossom', 'scarlet', 'sunshine', 'lavender'] as const
const scratch = new Object3D()

function Burst() {
  const mesh = useRef<InstancedMesh>(null)
  const time = useRef(-DELAY)
  const [over, setOver] = useState(false)
  const flower = useFlower()
  const top = modelBounds(flower).max.y
  const heart = useMemo(() => atDetail(0.5, () => heartGeometry(0.46, 0.13)), [])
  useEffect(() => () => heart.dispose(), [heart])

  const scraps = useMemo(
    () =>
      Array.from({ length: COUNT }, () => {
        const angle = Math.random() * Math.PI * 2
        const speed = 1.5 + Math.random() * 5
        return {
          x: Math.cos(angle) * speed,
          z: Math.sin(angle) * speed,
          up: 6 + Math.random() * 7,
          spin: 2 + Math.random() * 6,
          phase: Math.random() * Math.PI * 2,
          size: 0.7 + Math.random() * 0.6,
        }
      }),
    [],
  )

  useLayoutEffect(() => {
    const color = new Color()
    // Half of it in the colours of whatever was just finished.
    const own = [...new Set(flower.pieces.filter(isPetal).map((piece) => piece.color))]
    const colors = own.length > 0 ? COLORS.flatMap((one, i) => [one, own[i % own.length]!]) : COLORS
    for (let i = 0; i < COUNT; i++) mesh.current!.setColorAt(i, color.set(PALETTE[colors[i % colors.length]!]))
  }, [])

  useFrame(({ invalidate }, delta) => {
    if (!mesh.current || over) return
    time.current += Math.min(delta, 1 / 30)
    const t = Math.max(time.current, 0)
    scraps.forEach((scrap, i) => {
      // Rise and turn over under gravity, then drift down at a steady speed.
      const falling = (scrap.up + FALL_SPEED) / GRAVITY
      const y =
        t < falling
          ? scrap.up * t - (GRAVITY * t * t) / 2
          : scrap.up * falling - (GRAVITY * falling * falling) / 2 - FALL_SPEED * (t - falling)
      const drift = (1 - Math.exp(-1.4 * t)) / 1.4
      scratch.position.set(
        scrap.x * drift * 1.6 + Math.sin(t * 3 + scrap.phase) * 0.3,
        top + y,
        scrap.z * drift * 1.6,
      )
      scratch.rotation.set(t * scrap.spin + scrap.phase, scrap.phase, t * scrap.spin * 0.6)
      const landed = scratch.position.y < 0.05 || time.current <= 0
      scratch.scale.setScalar(landed ? 0 : scrap.size * Math.min(1, t * 4, (DURATION - t) * 2))
      scratch.updateMatrix()
      mesh.current!.setMatrixAt(i, scratch.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.visible = time.current > 0
    if (time.current >= DURATION) setOver(true)
    invalidate()
  })

  if (over) return null
  return (
    <instancedMesh ref={mesh} args={[heart, undefined, COUNT]} frustumCulled={false} visible={false}>
      <meshStandardMaterial roughness={0.35} />
    </instancedMesh>
  )
}
