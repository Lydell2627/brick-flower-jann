import { BRICK_HEIGHT as BRICK, PLATE_HEIGHT as PLATE } from '../../parts/units'
import { all, at, degrees, quad, ring, stack, standing } from '../layout'
import { defineFlower } from '../types'

const level = stack()
const base = level(PLATE)
const foot = level(PLATE)
const stand = level(PLATE)
const rings = [level(BRICK), level(BRICK), level(BRICK)] as const
const cap = level(BRICK)

const outside = (angle: number, radius: number, y: number, tilt = 0) =>
  ring({ count: 1, radius, y, stagger: angle / 360, tilt })[0]!

export default defineFlower({ id: 'hive', name: 'The hive' }, [
  { title: 'Clover', bag: 'A place to stand', pieces: all({ partType: 'plate4x4', color: 'leaf' }, quad(base, 4)) },
  {
    title: 'Stand',
    pieces: [
      { partType: 'jumper2x2', color: 'soil', ...at(foot) },
      { partType: 'roundPlate6x6', color: 'soil', ...at(stand) },
    ],
  },
  {
    title: 'Straw, wound tight',
    bag: 'Straw',
    pieces: [
      { partType: 'coilLarge', color: 'sand', ...at(rings[0]) },
      { partType: 'doorway', color: 'charcoal', ...outside(295, 3.1, rings[0] + BRICK / 2) },
      { partType: 'coilMiddle', color: 'sand', ...at(rings[1]) },
      { partType: 'coilSmall', color: 'sand', ...at(rings[2]) },
      { partType: 'dome2x2', color: 'gold', ...at(cap) },
    ],
  },
  {
    title: 'Residents',
    bag: 'Bees and honey',
    pieces: all({ partType: 'wireBee', color: 'sunshine' }, [
      outside(350, 3.1, rings[0] + BRICK / 2, 0.1),
      outside(238, 3.1, rings[0] + BRICK / 2, 0.35),
      outside(120, 3.1, rings[0] + BRICK / 2, 0.2),
    ]),
  },
  {
    title: 'Three jars, honestly labelled',
    pieces: all({ partType: 'jar', color: 'gold' }, [
      standing(3.5, 3.5, foot, degrees(10)),
      standing(2.5, 3.5, foot),
      standing(3.5, 2.5, foot),
    ]),
  },
])
