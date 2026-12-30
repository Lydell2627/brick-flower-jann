import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, ring, stack } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const base = level(PLATE)
/** Lifts the round pot clear of the studs around it. */
const foot = level(PLATE)
const pot = level(BRICK)
const soil = level(PLATE)
const jumper = level(PLATE)
const leafA = level(PLATE)
const leafB = level(PLATE)
const rods = [level(BRICK * 2), level(BRICK * 2), level(BRICK * 2)] as const
const hub = level(BRICK)
const lipBase = level(PLATE)
const lip = level(PLATE)

const green = { partType: 'stemRod', color: 'stem' } as const
/** An orchid's leaves all grow at the foot of a bare stem. */
const leaf = { partType: 'leaf', color: 'leaf' } as const
/**
 * The face, all on one hub: three narrow petals behind two broad wings and a small tongue.
 * Turned so the tongue points at the camera's starting side.
 */
const FACE = 295
const around = (angle: number, tilt: number) =>
  ring({ count: 1, radius: 1.1, y: hub + BRICK / 2, stagger: ((FACE + angle) % 360) / 360, tilt })
const back = [60, 180, 300].flatMap((angle) => around(angle, -0.12))
const wings = [120, 240].flatMap((angle) => around(angle, 0.06))
const tongue = around(0, 0.1)

export default defineFlower({ id: 'moth-orchid', name: 'Moth orchid', level: 2 }, [
  {
    title: 'Pot',
    bag: 'Pot',
    pieces: [
      { partType: 'plate4x4', color: 'charcoal', ...at(base) },
      { partType: 'jumper2x2', color: 'charcoal', ...at(foot) },
      { partType: 'round4x4', color: 'sand', ...at(pot) },
    ],
  },
  {
    title: 'Soil',
    pieces: [
      { partType: 'roundPlate4x4', color: 'soil', ...at(soil) },
      { partType: 'jumper2x2', color: 'stem', ...at(jumper) },
    ],
  },
  {
    title: 'Leaves',
    bag: 'Leaves and stem',
    pieces: [
      { ...leaf, ...at(leafA, degrees(-25)) },
      { ...leaf, ...at(leafB, degrees(155)) },
    ],
  },
  { title: 'Tall stem', pieces: all(green, rods.map((y) => at(y))) },
  {
    title: 'Back petals',
    bag: 'Flower',
    pieces: [
      { partType: 'round2x2', color: 'magenta', ...at(hub) },
      ...all({ partType: 'petalPointed', color: 'blush' }, back),
    ],
  },
  {
    title: 'Wings',
    pieces: [
      ...all({ partType: 'petalWing', color: 'magenta' }, wings),
      ...all({ partType: 'petalNotched', color: 'plum' }, tongue),
    ],
  },
  {
    title: 'Flower centre',
    pieces: [
      { partType: 'jumper2x2', color: 'blossom', ...at(lipBase) },
      { partType: 'roundPlate1x1', color: 'sunshine', ...at(lip) },
    ],
  },
])
