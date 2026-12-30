import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, pinwheel, quad, rim, ring, stack } from '../layout'
import { defineFlower } from '../types'

const level = stack()

// Planter
const tray = level(PLATE)
const wallLow = level(BRICK)
const wallHigh = level(BRICK)
const soil = level(PLATE)
const jumper = level(PLATE)

// Stem, with leaf collars stacked into it
const ROD = BRICK * 2
const rodLow = level(ROD)
const leafA = level(PLATE)
const leafB = level(PLATE)
const rodMid = level(ROD)
const leafC = level(PLATE)
const leafD = level(PLATE)
const rodHigh = level(ROD)

// Flower head
const calyx = level(BRICK)
const hubLow = level(BRICK)
const hubHigh = level(BRICK)
const seedDisc = level(PLATE)
const seeds = level(PLATE)

const PETALS = 10
/** Ball joints sit half sunk in the wall of the 4x4 hub. */
const PETAL_RADIUS = 2.1
const outerPetals = all(
  { partType: 'petalLarge', color: 'coral' },
  ring({ count: PETALS, radius: PETAL_RADIUS, y: hubLow + BRICK / 2, tilt: -0.06 }),
)
const innerPetals = all(
  { partType: 'petalSmall', color: 'blush' },
  // Half a step round, so each inner petal covers a gap in the outer ring.
  ring({ count: PETALS, radius: PETAL_RADIUS, y: hubHigh + BRICK / 2, stagger: 0.5, tilt: 0.3 }),
)

const seedPieces = all({ partType: 'roundPlate1x1', color: 'sunshine' }, rim(seeds))

const green = { partType: 'stemRod', color: 'stem' } as const
const leaf = { partType: 'leaf', color: 'leaf' } as const

export default defineFlower({ id: 'coral-bloom', name: 'Coral bloom', level: 13 }, [
  { title: 'Base', bag: 'Planter', pieces: all({ partType: 'plate4x4', color: 'sand' }, quad(tray, 4)) },
  {
    title: 'Planter wall',
    pieces: [
      { partType: 'round2x2', color: 'soil', ...at(wallLow) },
      ...all({ partType: 'brick2x4', color: 'teal' }, pinwheel(wallLow)),
    ],
  },
  {
    title: 'Second layer',
    pieces: [
      { partType: 'round2x2', color: 'soil', ...at(wallHigh) },
      ...all({ partType: 'brick2x4', color: 'teal' }, pinwheel(wallHigh, true)),
    ],
  },
  {
    title: 'Soil',
    pieces: [
      { partType: 'plate4x4', color: 'soil', ...at(soil) },
      { partType: 'jumper2x2', color: 'stem', ...at(jumper) },
    ],
  },
  {
    title: 'Lower stem',
    bag: 'Stem',
    pieces: [
      { ...green, ...at(rodLow) },
      { ...leaf, ...at(leafA, degrees(-20)) },
      { ...leaf, ...at(leafB, degrees(160)) },
    ],
  },
  {
    title: 'Upper stem',
    pieces: [
      { ...green, ...at(rodMid) },
      { ...leaf, ...at(leafC, degrees(-110)) },
      { ...leaf, ...at(leafD, degrees(70)) },
    ],
  },
  {
    title: 'Flower base',
    pieces: [
      { ...green, ...at(rodHigh) },
      { partType: 'round2x2', color: 'leaf', ...at(calyx) },
      { partType: 'round4x4', color: 'leaf', ...at(hubLow) },
    ],
  },
  { title: 'Outer petals', bag: 'Outer petals', pieces: outerPetals.slice(0, 5) },
  { title: 'More outer petals', pieces: outerPetals.slice(5) },
  {
    title: 'Inner petals',
    bag: 'Inner petals',
    pieces: [{ partType: 'round4x4', color: 'coral', ...at(hubHigh) }, ...innerPetals.slice(0, 5)],
  },
  { title: 'More inner petals', pieces: innerPetals.slice(5) },
  {
    title: 'Seed disc',
    bag: 'Flower centre',
    pieces: [{ partType: 'roundPlate4x4', color: 'soil', ...at(seedDisc) }, ...seedPieces.slice(0, 4)],
  },
  {
    title: 'Flower centre',
    pieces: [...seedPieces.slice(4), { partType: 'dome2x2', color: 'sunshine', ...at(seeds) }],
  },
])
