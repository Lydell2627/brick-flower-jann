import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { MathUtils, Vector3, type Group, type Mesh, type PerspectiveCamera } from 'three'
import { play } from '../audio/sounds'
import { reducedMotion } from '../motion'
import { useGardenStore } from '../state/gardenStore'
import { kindOf, say as inVoice, useGuide } from '../state/guide'
import { useIsDone } from '../state/storyStore'
import { pettedLines } from '../story/pipSays'
import { burst } from '../ui/burst'
import { whole } from './brickFlower'
import { ground, STONE } from './land'
import { tick } from './tick'

const STUD_SIZE = 0.054
/** Studs from Pip's feet to the middle. */
const MIDDLE = 3.3

/* Waking up, in seconds from being carried out into the garden. */
const SHIVER = 1.5
const LOOK = 2.6
const RISE = 3.6
const AWAKE = 5

const right = new Vector3()
const up = new Vector3()
const ahead = new Vector3()
const goal = new Vector3()

/** Where Pip was found, and wakes up. */
export const perch = () => new Vector3(STONE.x, ground(STONE.x, STONE.z) + STONE.top, STONE.z)

/** The guide, once built: talks from close by, and otherwise potters about in front of you. */
export function Pip() {
  return useIsDone('build:pip') ? <Guide /> : null
}

function Guide() {
  const guide = useGuide()
  const body = useRef<Group>(null)
  const wings = useRef<(Mesh | null)[]>([])
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const waking = useGardenStore((state) => state.arriving === 'pip')
  const time = useRef(0)
  const hop = useRef(10)
  const said = useRef(0)
  const speed = useRef(new Vector3())
  const heard = useRef(false)
  // Somewhere different each visit, then one after another, so nothing repeats too soon.
  const pets = useRef(Math.floor(Math.random() * 100))

  const parts = useMemo(() => {
    const { pieces } = guide
    const isWing = ({ partType }: (typeof pieces)[number]) => partType.startsWith('wing')
    return {
      body: whole(pieces.filter((piece) => !isWing(piece)), 0.62, STUD_SIZE),
      wings: pieces.filter(isWing).map((piece) => ({
        mesh: whole([{ ...piece, position: [0, 0, 0], rotation: [0, 0, 0] }], 0.5, STUD_SIZE),
        // A bee's wings lie flat and beat up and down; a butterfly's stand up and beat to and fro.
        upright: piece.partType !== 'wing',
        side: Math.sign(piece.position[0]),
        position: piece.position.map((n) => n * STUD_SIZE) as [number, number, number],
        rotation: piece.rotation,
      })),
    }
  }, [guide])
  useEffect(() => () => [parts.body, ...parts.wings.map(({ mesh }) => mesh)].forEach(({ geometry }) => geometry.dispose()), [parts])

  useFrame((_, sinceLast) => {
    if (!body.current) return
    const delta = tick(sinceLast)
    const first = time.current === 0
    time.current += delta
    hop.current += delta
    const t = time.current
    const { talking, settled, closeUp, land, settle } = useGardenStore.getState()
    if (talking !== said.current) {
      said.current = talking
      if (talking > 0) hop.current = 0
    }

    const place = body.current.position
    const asleep = waking && t < RISE
    const calm = reducedMotion.matches

    if (asleep) {
      place.copy(perch())
      place.y += MIDDLE * STUD_SIZE
      // A shiver, then a look left and right.
      const shiver = MathUtils.smoothstep(t, SHIVER, SHIVER + 0.3) * (1 - MathUtils.smoothstep(t, SHIVER + 0.6, SHIVER + 0.9))
      const look = MathUtils.smoothstep(t, LOOK, LOOK + 0.2) * (1 - MathUtils.smoothstep(t, RISE - 0.2, RISE))
      const toCamera = Math.atan2(camera.position.x - place.x, camera.position.z - place.z)
      body.current.rotation.set(0, toCamera + Math.sin(t * 48) * 0.07 * shiver + Math.sin((t - LOOK) * 6.2) * 0.75 * look, 0)
    } else {
      if (waking && !heard.current) {
        heard.current = true
        play('pip')
        hop.current = 0
        land()
      }
      camera.matrixWorld.extractBasis(right, up, ahead)
      const wide = Math.min(1.5, camera.aspect)
      const reach = Math.tan(MathUtils.degToRad(camera.fov / 2))
      const speaking = talking > 0 || (waking && t < AWAKE + 1)
      const far = speaking ? 1.9 : closeUp ? 2.7 : 3.6
      // Measured in shares of the view, so Pip is in the picture on any screen.
      const [across, high] = speaking
        ? [-0.36, -0.12]
        : settled
          ? [0.5 * Math.sin(t * 0.19), 0.1 + 0.22 * Math.sin(t * 0.31)]
          : [-0.62, 0.3]
      goal
        .copy(camera.position)
        .addScaledVector(ahead, -far)
        .addScaledVector(right, across * reach * wide * far)
        .addScaledVector(up, high * reach * far)
      goal.y = Math.max(goal.y, ground(goal.x, goal.z) + 0.55)
      goal.y += calm ? 0 : Math.sin(t * 2.6) * 0.022 + 0.1 * Math.exp(-hop.current * 4.5) * Math.abs(Math.sin(hop.current * 11))
      goal.x += calm ? 0 : Math.sin(t * 1.7) * 0.018

      const before = goal.clone().copy(place)
      if (first) place.copy(goal)
      else place.lerp(goal, 1 - Math.exp(-(speaking ? 4.2 : 1.7) * delta))
      speed.current.lerp(before.subVectors(place, before).divideScalar(Math.max(delta, 0.001)), 1 - Math.exp(-6 * delta))

      // Faces you when talking; otherwise goes nose first.
      const drift = Math.hypot(speed.current.x, speed.current.z)
      const toCamera = Math.atan2(camera.position.x - place.x, camera.position.z - place.z)
      const heading = speaking || drift < 0.12 ? toCamera : Math.atan2(speed.current.x, speed.current.z)
      const { rotation } = body.current
      const turn = Math.atan2(Math.sin(heading - rotation.y), Math.cos(heading - rotation.y))
      rotation.y += turn * (1 - Math.exp(-6 * delta))
      rotation.x += (MathUtils.clamp(drift * 0.25, 0, 0.4) - rotation.x) * (1 - Math.exp(-5 * delta))
      rotation.z = calm ? 0 : Math.sin(t * 2.1) * 0.05
      if (waking && t > AWAKE && !settled) settle()
    }

    const buzz = asleep ? 0 : calm ? 0.1 : Math.sin(t * 42) * 0.55
    const flutter = asleep ? 0.9 : calm ? 0.1 : 0.32 + Math.sin(t * 11) * 0.52
    parts.wings.forEach(({ rotation: [x, y, z], upright, side }, i) => {
      if (upright) wings.current[i]?.rotation.set(x, y + side * flutter, z)
      else wings.current[i]?.rotation.set(x, y, z + buzz)
    })
  })

  const [bodyX, bodyY, bodyZ] = [0, -MIDDLE * STUD_SIZE, 0]
  const pet = (event: ThreeEvent<MouseEvent>) => {
    const { chat, talking, settled, say } = useGardenStore.getState()
    if (event.delta > 8 || !settled || (talking > 0 && !chat)) return
    event.stopPropagation()
    burst(event.nativeEvent.clientX, event.nativeEvent.clientY)
    play('giggle')
    const lines = pettedLines(kindOf(guide))
    say(inVoice(lines[++pets.current % lines.length]!))
  }

  return (
    <group ref={body} onClick={pet}>
      <group position={[bodyX, bodyY, bodyZ]}>
        <primitive object={parts.body} />
        {parts.wings.map(({ mesh, position, rotation }, i) => (
          <primitive
            key={mesh.uuid}
            object={mesh}
            ref={(wing: Mesh | null) => {
              wings.current[i] = wing
            }}
            position={position}
            rotation={rotation}
          />
        ))}
      </group>
    </group>
  )
}
