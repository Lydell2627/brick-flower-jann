import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Euler, Plane, Quaternion, Raycaster, Vector2, Vector3, type Mesh, type PerspectiveCamera } from 'three'
import { play } from '../audio/sounds'
import { ghost } from '../materials/plastic'
import { approach, stepBounds } from '../models/bounds'
import { blocksOf, isBlock } from '../models/partsList'
import { partGeometry } from '../parts/catalog'
import { useBuildStore, useFlower, useOpenSpots, useStep } from '../state/buildStore'
import { aim, spotAt } from './aim'
import { Piece } from './Piece'

/** How far off its studs a block hovers while it is lined up but not yet let go. */
export const HOVER = 0.7

/** The block in hand, and the spots where it can go. */
export function HeldBlock() {
  const held = useBuildStore((state) => state.held)
  const following = useBuildStore((state) => state.pointer !== null)
  const spots = useOpenSpots()
  const get = useThree((state) => state.get)

  useEffect(() => {
    aim.spotAt = (point) => {
      const { camera, size } = get()
      return spotAt(point, spots, camera as PerspectiveCamera, size)
    }
  }, [get, spots])

  if (held === null) return null
  return (
    <>
      <Spots />
      {following && <Follower key={held} number={held} />}
    </>
  )
}

function Spots() {
  const spots = useOpenSpots()
  const invalidate = useThree((state) => state.invalidate)
  const color = spots[0]?.color
  useFrame(({ clock }) => {
    if (!color) return
    ghost(color).opacity = 0.45 + 0.17 * Math.sin(clock.elapsedTime * 5)
    invalidate()
  })
  return spots.map((piece) => (
    <mesh
      key={piece.id}
      geometry={partGeometry(piece.partType)}
      material={ghost(piece.color)}
      position={[...piece.position]}
      rotation={[...piece.rotation]}
    />
  ))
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
  const flower = useFlower()
  const spots = useOpenSpots()
  const step = useStep()
  const block = blocksOf(flower)[number - 1]!
  // With nowhere to go it still needs a sensible way up: borrow one from the finished model.
  const resting = spots[0] ?? flower.pieces.find((piece) => isBlock(piece, block))!
  const focus = useMemo(() => stepBounds(flower, step).getCenter(new Vector3()), [flower, step])
  const middle = useMemo(() => {
    const geometry = partGeometry(block.partType)
    geometry.computeBoundingBox()
    return geometry.boundingBox!.getCenter(new Vector3())
  }, [block])

  useFrame(({ camera, size, invalidate }, delta) => {
    const { pointer } = useBuildStore.getState()
    if (!mesh.current || !pointer) return
    const target = spotAt(pointer, spots, camera as PerspectiveCamera, size)
    turn.setFromEuler(euler.set(...(target ?? resting).rotation))

    if ((target?.id ?? null) !== lastTarget.current) {
      lastTarget.current = target?.id ?? null
      if (target) play('tick')
    }

    if (target) {
      goal.set(...target.position).addScaledVector(approach(target), HOVER)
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
    invalidate()
  })

  return <Piece ref={mesh} visible={false} partType={block.partType} color={block.color} />
}
