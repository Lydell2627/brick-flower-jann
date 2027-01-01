import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type Ref, type RefObject } from 'react'
import { Euler, Plane, Quaternion, Raycaster, Vector2, Vector3, type Mesh, type PerspectiveCamera, type WebGLRenderer } from 'three'
import { play } from '../audio/sounds'
import type { ColorName } from '../materials/palette'
import { ghost, GLINT_IN_HAND, inHand } from '../materials/plastic'
import { approach, stepBounds } from '../models/bounds'
import { blocksOf, isBlock } from '../models/partsList'
import { canTurn } from '../models/placing'
import { placedPieces } from '../models/progress'
import { clearance } from '../models/space'
import { glintGeometry, partDefinition, partGeometry, type PartType } from '../parts/catalog'
import type { PieceData } from '../models/types'
import { HELP_AFTER, useBuildStore, useFlower, usePlaces, useStep } from '../state/buildStore'
import { rulesFor } from '../story/rules'
import { aim, placeAt } from './aim'
import { Piece } from './Piece'

/** How far off its studs a block hovers while it is lined up but not yet let go. */
export const HOVER = 0.7

/** Where a block waits over its place: as far off as it can be without being inside anything else. */
function hoverOver(piece: PieceData): Vector3 {
  const { flower, placed } = useBuildStore.getState()
  return new Vector3(...piece.position).addScaledVector(approach(piece), clearance(piece, placedPieces(flower, placed), HOVER))
}

interface InHandProps {
  ref: Ref<Mesh>
  partType: PartType
  color: ColorName
  /** Whether it is in front of the build rather than among it. */
  inFront: RefObject<boolean>
}

/** A block in somebody's hand. On its way it is in front of everything, never half inside it. */
function InHand({ inFront, partType, color, ...mesh }: InHandProps) {
  const { glint } = partDefinition(partType)
  const clear = (renderer: WebGLRenderer) => {
    if (inFront.current) renderer.clearDepth()
  }
  return (
    <mesh {...mesh} castShadow visible={false} renderOrder={20} geometry={partGeometry(partType)} material={inHand(color)} onBeforeRender={clear}>
      {glint && <mesh renderOrder={21} geometry={glintGeometry()} material={GLINT_IN_HAND} position={[...glint.at]} scale={glint.radius} />}
    </mesh>
  )
}

/** The block in hand, and whatever shows where it could go. */
export function HeldBlock() {
  const flower = useFlower()
  const held = useBuildStore((state) => state.held)
  const following = useBuildStore((state) => state.pointer !== null)
  const trying = useBuildStore((state) => state.trying)
  const hint = useBuildStore((state) => state.hint)
  const bounced = useBuildStore((state) => state.bounced)
  const misses = useBuildStore((state) => state.misses)
  const places = usePlaces()
  const get = useThree((state) => state.get)

  // Whatever changes on the table is drawn, and drawn again once it has surely been taken in.
  useEffect(() => {
    let later: ReturnType<typeof setTimeout> | undefined
    const stop = useBuildStore.subscribe(() => {
      get().invalidate()
      clearTimeout(later)
      later = setTimeout(() => get().invalidate(), 160)
    })
    return () => {
      stop()
      clearTimeout(later)
    }
  }, [get])

  useEffect(() => {
    aim.placeAt = (point) => {
      const { camera, size } = get()
      return placeAt(point, places, camera as PerspectiveCamera, size)
    }
  }, [get, places])

  const lit = rulesFor(flower).guided || misses >= HELP_AFTER
  const glowing = [
    ...(lit ? places.filter(({ right }) => right).map(({ piece }) => piece) : []),
    ...(trying ? [trying.piece] : []),
    ...(hint ? [hint] : []),
  ]
  return (
    <>
      <Ghosts pieces={glowing} />
      {trying && <Poised key={trying.piece.id} piece={trying.piece} />}
      {held !== null && following && <Follower key={held} number={held} />}
      {bounced && <Bounced key={bounced.key} piece={bounced.piece} />}
    </>
  )
}

/** See-through blocks, breathing gently. */
function Ghosts({ pieces }: { pieces: readonly PieceData[] }) {
  const invalidate = useThree((state) => state.invalidate)
  const colors = [...new Set(pieces.map(({ color }) => color))]
  useFrame(({ clock }) => {
    if (colors.length === 0) return
    for (const color of colors) ghost(color).opacity = 0.45 + 0.17 * Math.sin(clock.elapsedTime * 5)
    invalidate()
  })
  return pieces.map((piece) => (
    <mesh
      key={piece.id}
      geometry={partGeometry(piece.partType)}
      material={ghost(piece.color)}
      position={[...piece.position]}
      rotation={[...piece.rotation]}
    />
  ))
}

/** A block held just off a place that was tapped, until a second tap. */
function Poised({ piece }: { piece: PieceData }) {
  const position = useMemo(() => hoverOver(piece), [piece])
  return <Piece partType={piece.partType} color={piece.color} position={position} rotation={[...piece.rotation]} />
}

/** Seconds a wrong block sits there looking pleased with itself, and then takes to leave. */
const SIT = 0.42
const LEAVE = 0.55

function Bounced({ piece }: { piece: PieceData }) {
  const mesh = useRef<Mesh>(null)
  const inFront = useRef(false)
  const time = useRef(0)
  const home = useMemo(() => new Vector3(...piece.position), [piece])
  const away = useMemo(() => approach(piece), [piece])
  useFrame(({ invalidate }, delta) => {
    if (!mesh.current) return
    time.current += Math.min(delta, 1 / 30)
    const t = time.current
    if (t > SIT + LEAVE) {
      mesh.current.visible = false
      return
    }
    const gone = Math.max(0, (t - SIT) / LEAVE)
    const shiver = t < SIT ? Math.sin(t * 55) * 0.05 * (t / SIT) : 0
    mesh.current.position.copy(home).addScaledVector(away, gone * 3.4 - gone * gone * 1.6)
    mesh.current.position.x += shiver
    mesh.current.rotation.set(piece.rotation[0] + gone * 2.4, piece.rotation[1], piece.rotation[2] + gone * 1.7)
    mesh.current.scale.setScalar(1 - gone ** 3)
    mesh.current.visible = true
    inFront.current = gone > 0
    invalidate()
  })
  return <InHand ref={mesh} inFront={inFront} partType={piece.partType} color={piece.color} />
}

const raycaster = new Raycaster()
const plane = new Plane()
const goal = new Vector3()
const facing = new Vector3()
const turn = new Quaternion()
const euler = new Euler()
const lean = new Quaternion()

/** Most a block tips over as it is swept sideways, in radians. */
const MAX_LEAN = 0.35

/** Follows the pointer, and jumps to a spot when it comes near one. */
function Follower({ number }: { number: number }) {
  const mesh = useRef<Mesh>(null)
  const started = useRef(false)
  const lastTarget = useRef<string | null>(null)
  const lastGoal = useRef({ id: '', at: new Vector3() })
  const inFront = useRef(true)
  const flower = useFlower()
  const places = usePlaces()
  const turned = useBuildStore((state) => state.turned)
  const step = useStep()
  const block = blocksOf(flower)[number - 1]!
  // With nowhere to go it still needs a sensible way up: borrow one from the finished model.
  const resting = useMemo(() => {
    if (places[0]) return places[0].piece
    const like = flower.pieces.find((piece) => isBlock(piece, block))!
    return canTurn(flower, number) ? { ...like, rotation: [0, turned ? Math.PI / 2 : 0, 0] as const } : like
  }, [places, flower, block, number, turned])
  const focus = useMemo(() => stepBounds(flower, step).getCenter(new Vector3()), [flower, step])
  const middle = useMemo(() => {
    const geometry = partGeometry(block.partType)
    geometry.computeBoundingBox()
    return geometry.boundingBox!.getCenter(new Vector3())
  }, [block])

  useFrame(({ camera, size, invalidate }, delta) => {
    const { pointer } = useBuildStore.getState()
    if (!mesh.current || !pointer) return
    const target = placeAt(pointer, places, camera as PerspectiveCamera, size)?.piece
    turn.setFromEuler(euler.set(...(target ?? resting).rotation))

    if ((target?.id ?? null) !== lastTarget.current) {
      lastTarget.current = target?.id ?? null
      if (target) play('tick')
    }

    if (target) {
      if (lastGoal.current.id !== target.id) lastGoal.current = { id: target.id, at: hoverOver(target) }
      goal.copy(lastGoal.current.at)
    } else {
      raycaster.setFromCamera(
        new Vector2((pointer.x / size.width) * 2 - 1, 1 - (pointer.y / size.height) * 2),
        camera,
      )
      // Slide across an upright pane through the build, or along the table below it.
      plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(facing), focus)
      if (!raycaster.ray.intersectPlane(plane, goal) || goal.y < 0.8) {
        plane.set(facing.set(0, 1, 0), -0.8)
        raycaster.ray.intersectPlane(plane, goal)
      }
      goal.sub(facing.copy(middle).applyQuaternion(turn))
      if (started.current) {
        // Swing behind the movement, like something held from above.
        facing.setFromMatrixColumn(camera.matrixWorld, 0)
        const sweep = goal.clone().sub(mesh.current.position).dot(facing)
        const angle = Math.max(-MAX_LEAN, Math.min(MAX_LEAN, sweep * 0.22))
        turn.premultiply(lean.setFromAxisAngle(camera.getWorldDirection(facing), angle))
      }
    }

    // Trail the pointer slightly, which gives the block some weight.
    const follow = started.current ? 1 - Math.exp(-22 * Math.min(delta, 1 / 30)) : 1
    started.current = true
    mesh.current.position.lerp(goal, follow)
    mesh.current.quaternion.slerp(turn, follow)
    mesh.current.visible = true
    // Only once it hovers over its place does it belong among the other blocks.
    inFront.current = !target || mesh.current.position.distanceTo(goal) > 0.3
    invalidate()
  })

  return <InHand ref={mesh} inFront={inFront} partType={block.partType} color={block.color} />
}
