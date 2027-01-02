import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { MathUtils, type Group, type LOD, type Mesh } from 'three'
import { play } from '../audio/sounds'
import { FLOWERS } from '../models'
import type { FlowerModel } from '../models/types'
import { reducedMotion } from '../motion'
import { useGardenStore } from '../state/gardenStore'
import { inTurn } from '../ui/inTurn'
import { air } from './air'
import { brickFlower, STUD } from './brickFlower'
import type { Butterflies } from './butterflies'
import { beds, footOf, ground, isSpot, SPOT_NAMES, SPOTS, type Bed } from './land'
import { bedPlot, spotPlot, uGone } from './growth'
import { tick } from './tick'
import { beam } from './effects'
import { GROW_TIME, GROWN, patch, type Patch } from './wild'

export const BEDS = beds(FLOWERS.length)

/** Wild flowers in the whole garden, shared out between the beds, so that more kinds never means more work. */
const MEADOW = 4400

/** Where something built stands. */
interface Place {
  x: number
  z: number
  turn: number
  /** How high off the ground its lowest blocks are. */
  foot: number
  /** Metres to a stud. */
  stud: number
  /** The patch of grass that makes way for it. */
  plot: number
  /** Only flowers have a bed to spread over. */
  bed?: Bed
}

export function placeOf({ id }: FlowerModel): Place {
  if (isSpot(id)) return { ...SPOTS[id], foot: footOf(id, SPOTS[id].x, SPOTS[id].z), plot: spotPlot(SPOT_NAMES.indexOf(id)) }
  const i = FLOWERS.findIndex((flower) => flower.id === id)
  const bed = BEDS[i]!
  return { x: bed.x, z: bed.z, foot: ground(bed.x, bed.z), turn: 0, stud: STUD, plot: bedPlot(i), bed }
}

interface Plot {
  flower: FlowerModel
  place: Place
  model: LOD
  patch: Patch | null
}

/* The planting of a new flower, in seconds from arriving in the garden. */
const FALL_FROM = 1.0
const FALL_FOR = 3.0
const LAND = FALL_FROM + FALL_FOR
/** The camera has pulled back and the meadow is mostly out. */
const SETTLED = LAND + GROW_TIME

/** Every planted flower with its meadow, and the arrival of a new one. */
export function Planting({ flowers, lush, flock }: { flowers: readonly FlowerModel[]; lush: number; flock: Butterflies }) {
  const arriving = useGardenStore((state) => state.arriving)
  const [plots, setPlots] = useState<readonly Plot[]>([])

  // Grown one at a time, the new flower first, so the page never freezes.
  useEffect(() => {
    const order = [...flowers].sort((a, b) => Number(b.id === arriving) - Number(a.id === arriving))
    const jobs = order.map((flower, i) =>
      inTurn(() => {
        const place = placeOf(flower)
        const grown = place.bed ? patch(flower, place.bed, Math.round((MEADOW / FLOWERS.length) * lush)) : null
        // Visitors see the garden open up around them; a new flower's meadow waits for it.
        if (grown) grown.age.value = flower.id === arriving ? -1 : 0.6 - i * 0.14
        if (flower.id !== arriving) uGone.value[place.plot] = 1
        setPlots((before) => [
          ...before,
          { flower, place, model: brickFlower(flower, Math.round(260 * lush), place.stud), patch: grown },
        ])
      }),
    )
    return () => {
      jobs.forEach((callOff) => callOff())
      setPlots((before) => {
        before.forEach(({ model, patch: grown }) => {
          model.traverse((object) => (object as Mesh).geometry?.dispose())
          for (const { geometry, material } of grown?.meshes ?? []) {
            geometry.dispose()
            ;[material].flat().forEach((one) => one.dispose())
          }
        })
        return []
      })
    }
  }, [])

  useEffect(() => {
    const open = plots.filter(({ flower }) => flower.id !== arriving)
    flock.settleOn(open.flatMap(({ patch: grown }) => grown?.heads ?? []))
  }, [plots, flock, arriving])

  useFrame((_, delta) => {
    for (const { flower, patch: grown } of plots) {
      if (grown && flower.id !== arriving && grown.age.value < GROWN) grown.age.value += tick(delta)
    }
  })

  return plots.map((plot) =>
    plot.flower.id === arriving ? (
      <Arrival key={plot.flower.id} plot={plot} flock={flock} />
    ) : (
      <Standing key={plot.flower.id} plot={plot} />
    ),
  )
}

const level = ({ foot }: Place) => foot - 0.02

function Standing({ plot }: { plot: Plot }) {
  const { place, patch: grown } = plot
  return (
    <>
      <group position={[place.x, level(place), place.z]} rotation-y={place.turn}>
        <Brick plot={plot} />
      </group>
      {grown?.meshes.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
    </>
  )
}

/** How far a finger may slide and still have tapped. */
const TAP = 8

function Brick({ plot: { flower, model } }: { plot: Plot }) {
  const look = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > TAP) return
    event.stopPropagation()
    useGardenStore.getState().lookAt(flower.id)
  }
  return <primitive object={model} onClick={look} />
}

function Arrival({ plot, flock }: { plot: Plot; flock: Butterflies }) {
  const { place, patch: grown } = plot
  const group = useRef<Group>(null)
  const time = useRef(reducedMotion.matches ? LAND : 0)
  const said = useRef(new Set<string>())
  const light = useMemo(beam, [])
  const ready = useThree((state) => state.internal.active)

  const once = (name: string, happen: () => void) => {
    if (said.current.has(name)) return
    said.current.add(name)
    happen()
  }

  useEffect(() => {
    light.uBeam.value.set(place.x, level(place), place.z)
    return () => {
      air.uRipple.value.w = 0
      air.uGlow.value = 0
      light.mesh.geometry.dispose()
    }
  }, [light, place])

  useFrame((_, delta) => {
    if (!group.current || !ready) return
    // A slow first frame must not skip the landing.
    time.current += tick(delta)
    const t = time.current
    const down = level(place)

    if (t < LAND) {
      once('descend', () => play('descend', 0.3))
      const fall = MathUtils.clamp((t - FALL_FROM) / FALL_FOR, 0, 1)
      // Drifts down like something light, slowing as it nears the grass.
      const left = (1 - fall) ** 2.2
      group.current.visible = t > 0.35
      group.current.position.set(place.x + Math.sin(t * 1.3) * 0.16 * left, down + left * 8.5 + Math.sin(t * 2.1) * 0.05 * left, place.z)
      group.current.rotation.set(Math.sin(t * 1.1) * 0.05 * left, place.turn - left * 3.4, Math.cos(t * 0.9) * 0.05 * left)
      light.uPower.value = MathUtils.smoothstep(t, 0.1, 1.4)
      return
    }

    once('land', () => {
      play('plant')
      play('blossom', 0.55)
      useGardenStore.getState().land()
    })
    const since = t - LAND
    group.current.visible = true
    group.current.position.set(place.x, down, place.z)
    group.current.rotation.set(0, place.turn, 0)
    uGone.value[place.plot] = MathUtils.smoothstep(since, 0, 0.7)
    // Gives a little as it touches down.
    const give = 0.075 * Math.exp(-since * 5.5) * Math.cos(since * 19)
    group.current.scale.set(1 + give * 0.6, 1 - give, 1 + give * 0.6)

    if (grown) grown.age.value = since - 0.15
    air.uRipple.value.set(place.x, place.z, 0.2 + since * 3.3, 1.25 * Math.exp(-since * 0.85))
    air.uGlow.value = 1.3 * MathUtils.smoothstep(since, 0, 0.5) * Math.exp(-since * 0.42)
    light.uPower.value = Math.exp(-since * 0.7)

    if (since > 2.2) once('butterflies', () => flock.gather(group.current!.position.clone().setY(down + 1.1), 0.7))
    if (since > 4) once('perches', () => grown && flock.settleOn(grown.heads))
    if (t > SETTLED) once('settled', () => useGardenStore.getState().settle())
  })

  return (
    <>
      <group ref={group} visible={false}>
        <Brick plot={plot} />
      </group>
      {grown?.meshes.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
      <primitive object={light.mesh} />
    </>
  )
}

/** How tall something stands in the garden. */
export const heightOf = (model: FlowerModel) =>
  Math.max(...model.pieces.map(({ position }) => position[1])) * placeOf(model).stud + 0.2

export const PLANTING_TIMES = { FALL_FROM, LAND, SETTLED }
