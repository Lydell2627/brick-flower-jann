import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, pinwheel, quad, rim, ring, stack } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const base = level(PLATE)
const walls = [level(BRICK), level(BRICK), level(BRICK)] as const
const soil = level(PLATE)
const jumper = level(PLATE)
const rodLow = level(BRICK * 2)
const leafA = level(PLATE)
const leafB = level(PLATE)
const rodMid = level(BRICK * 2)
const leafC = level(PLATE)
const leafD = level(PLATE)
const rodHigh = level(BRICK * 2)
const calyx = level(BRICK)
const hubs = [level(BRICK), level(BRICK), level(BRICK)] as const
const disc = level(PLATE)
const seeds = level(PLATE)

const green = { partType: 'stemRod', color: 'stem' } as const
const leaf = { partType: 'leaf', color: 'leaf' } as const

/** Three rings, each raised higher than the one below and turned to cover its gaps. */
const PETALS = { count: 10, radius: 2.1 }
const outer = all(
  { partType: 'petalLarge', color: 'plum' },
  ring({ ...PETALS, y: hubs[0] + BRICK / 2, tilt: -0.16 }),
)
const middle = all(
  { partType: 'petalLarge', color: 'violet' },
  ring({ ...PETALS, y: hubs[1] + BRICK / 2, stagger: 0.5, tilt: 0.06 }),
)
const inner = all(
  { partType: 'petalSmall', color: 'lilac' },
  ring({ ...PETALS, y: hubs[2] + BRICK / 2, tilt: 0.32 }),
)
const seedPieces = all({ partType: 'roundPlate1x1', color: 'sunshine' }, rim(seeds))

const wall = (y: number, color: 'violet' | 'lilac', mirrored = false) => [
  { partType: 'round2x2', color: 'soil', ...at(y) } as const,
  ...all({ partType: 'brick2x4', color }, pinwheel(y, mirrored)),
]

export default defineFlower({ id: 'grand-dahlia', name: 'Grand dahlia', level: 14 }, [
  { title: 'Base', bag: 'Planter', pieces: all({ partType: 'plate4x4', color: 'sand' }, quad(base, 4)) },
  { title: 'Planter wall', pieces: wall(walls[0], 'violet') },
  { title: 'Second layer', pieces: wall(walls[1], 'lilac', true) },
  { title: 'Third layer', bag: 'Rim and soil', pieces: wall(walls[2], 'violet') },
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
      { partType: 'round4x4', color: 'leaf', ...at(hubs[0]) },
    ],
  },
  { title: 'Outer petals', bag: 'Outer petals', pieces: outer.slice(0, 5) },
  { title: 'More outer petals', pieces: outer.slice(5) },
  {
    title: 'Middle petals',
    bag: 'Middle petals',
    pieces: [{ partType: 'round4x4', color: 'plum', ...at(hubs[1]) }, ...middle.slice(0, 5)],
  },
  { title: 'More middle petals', pieces: middle.slice(5) },
  {
    title: 'Inner petals',
    bag: 'Inner petals',
    pieces: [{ partType: 'round4x4', color: 'violet', ...at(hubs[2]) }, ...inner.slice(0, 5)],
  },
  { title: 'More inner petals', pieces: inner.slice(5) },
  {
    title: 'Seed disc',
    bag: 'Flower centre',
    pieces: [{ partType: 'roundPlate4x4', color: 'soil', ...at(disc) }, ...seedPieces.slice(0, 4)],
  },
  {
    title: 'Flower centre',
    pieces: [...seedPieces.slice(4), { partType: 'dome2x2', color: 'sunshine', ...at(seeds) }],
  },
])
