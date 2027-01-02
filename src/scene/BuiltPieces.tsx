import { useFrame, useThree } from '@react-three/fiber'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { MathUtils, type Group, type Mesh } from 'three'
import { bloomRotation, BLOOM_TIME, isPetal } from '../models/bloom'
import { approach } from '../models/bounds'
import { placedPieces } from '../models/progress'
import type { PieceData } from '../models/types'
import { reducedMotion } from '../motion'
import { LANDING, travelTime, useBuildStore, useFlower } from '../state/buildStore'
import { Piece } from './Piece'

/** Everything that is already on the build. */
export function BuiltPieces() {
  const flower = useFlower()
  const placed = useBuildStore((state) => state.placed)
  const pieces = useMemo(() => placedPieces(flower, placed), [flower, placed])
  return (
    <Settling>
      {pieces.map((piece) => (
        <BuiltPiece key={`${flower.id} ${piece.id}`} piece={piece} />
      ))}
    </Settling>
  )
}

/** Seconds the whole build gives under a block that has just been pressed on, and how far. */
const GIVE = 0.26
const DEPTH = 0.016

/** The build sinks a hair as a block is pressed home, and comes back up. */
function Settling({ children }: { children: ReactNode }) {
  const group = useRef<Group>(null)
  const since = useRef(Infinity)
  const invalidate = useThree((state) => state.invalidate)
  const arrival = useBuildStore((state) => state.arrival)
  useEffect(() => {
    if (!arrival || reducedMotion.matches) return
    since.current = -travelTime(arrival.from) * LANDING
    invalidate()
  }, [arrival])
  useFrame((_, delta) => {
    if (since.current > GIVE) return
    since.current += Math.min(delta, 1 / 30)
    const t = MathUtils.clamp(since.current / GIVE, 0, 1)
    const give = Math.sin(t * Math.PI) * (1 - t) * 1.6 * DEPTH
    group.current?.scale.set(1 + give * 0.45, 1 - give, 1 + give * 0.45)
    invalidate()
  })
  return <group ref={group}>{children}</group>
}

/** Lets the last block land before the petals move. */
const BLOOM_DELAY = 0.45

/** Slides in along the way it fits, with a small bounce as it clicks home. */
const BuiltPiece = memo(function BuiltPiece({ piece }: { piece: PieceData }) {
  const mesh = useRef<Mesh>(null)
  const travel = useRef<{ from: number; time: number } | null>(null)
  const bloom = useRef<number | null>(null)
  const invalidate = useThree((state) => state.invalidate)
  const direction = useMemo(() => approach(piece), [piece])
  const celebration = useBuildStore((state) => (isPetal(piece) ? state.celebration : 0))

  const moveOut = (distance: number) =>
    mesh.current?.position.set(...piece.position).addScaledVector(direction, distance)

  useLayoutEffect(() => {
    const { arrival } = useBuildStore.getState()
    if (arrival?.id !== piece.id || reducedMotion.matches) return
    travel.current = { from: arrival.from, time: 0 }
    moveOut(arrival.from)
    invalidate()
  }, [])

  useLayoutEffect(() => {
    bloom.current = celebration > 0 && !reducedMotion.matches ? -BLOOM_DELAY : null
    mesh.current?.rotation.set(...piece.rotation)
    invalidate()
  }, [celebration])

  useFrame((_, sinceLast) => {
    // The first frame after a rest reports the whole rest as its delta.
    const delta = Math.min(sinceLast, 1 / 30)
    const move = travel.current
    if (move) {
      move.time += delta
      const t = Math.min(move.time / travelTime(move.from), 1)
      moveOut(move.from * (1 - bounceOut(t)))
      if (t === 1) travel.current = null
      invalidate()
    }
    if (bloom.current !== null) {
      bloom.current += delta
      mesh.current?.rotation.set(...bloomRotation(piece, bloom.current))
      if (bloom.current >= BLOOM_TIME) bloom.current = null
      invalidate()
    }
  })

  return (
    <Piece
      ref={mesh}
      partType={piece.partType}
      color={piece.color}
      position={[...piece.position]}
      rotation={[...piece.rotation]}
    />
  )
})

/** Falls, touches down, then makes one low hop. Never overshoots. */
function bounceOut(t: number): number {
  if (t < LANDING) return (t / LANDING) ** 2
  const hop = MathUtils.mapLinear(t, LANDING, 1, -1, 1)
  return 1 - 0.07 * (1 - hop * hop)
}
