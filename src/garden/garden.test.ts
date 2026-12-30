import { Vector3, type InstancedBufferGeometry } from 'three'
import { describe, expect, it } from 'vitest'
import { FLOWERS } from '../models'
import { beds, fromPath, ground, shade, TREES } from './land'
import { patch, wildFor } from './wild'

const BEDS = beds(FLOWERS.length)

describe('the beds', () => {
  it('leave the path clear and never sit on one another', () => {
    BEDS.forEach((bed, i) => {
      // The last one is meant to stand at the end of the path.
      if (i < BEDS.length - 1) expect(fromPath(bed.x, bed.z), `bed ${i + 1}`).toBeGreaterThan(1.5)
      for (const other of BEDS.slice(i + 1)) {
        expect(Math.hypot(bed.x - other.x, bed.z - other.z), `beds near ${i + 1}`).toBeGreaterThan(1.9)
      }
    })
  })

  it('are clear of tree trunks', () => {
    for (const bed of BEDS) {
      for (const tree of TREES) expect(Math.hypot(bed.x - tree.x, bed.z - tree.z)).toBeGreaterThan(bed.radius)
    }
  })

  it('still work if there are more flowers one day', () => {
    for (const count of [1, 2, 3, 24]) {
      const more = beds(count)
      expect(more.length).toBe(count)
      expect(more.every(({ x, z }) => Number.isFinite(x + z))).toBe(true)
    }
  })
})

it('has gentle ground wherever flowers grow', () => {
  for (const { x, z } of BEDS) {
    const slope = Math.hypot(ground(x + 0.5, z) - ground(x - 0.5, z), ground(x, z + 0.5) - ground(x, z - 0.5))
    expect(slope).toBeLessThan(0.35)
    expect(shade(x, z)).toBeGreaterThanOrEqual(0)
    expect(shade(x, z)).toBeLessThan(1)
  }
})

describe.each(FLOWERS.map((flower, i) => [flower.name, flower, BEDS[i]!] as const))('the wild flowers round %s', (_, flower, bed) => {
  const { meshes, heads } = patch(flower, bed, 330)
  const shapes = meshes.map((mesh) => mesh.geometry as InstancedBufferGeometry)

  it('come up in their hundreds, close by', () => {
    const count = shapes.reduce((sum, { instanceCount }) => sum + instanceCount, 0)
    expect(count).toBeGreaterThan(250)
    expect(heads.length).toBeGreaterThan(15)
    for (const head of heads) {
      expect(head.distanceTo(new Vector3(bed.x, head.y, bed.z))).toBeLessThan(bed.radius + 0.5)
    }
  })

  it('are well formed, and light enough for a phone', () => {
    for (const shape of shapes) {
      for (const name of ['position', 'aShut', 'normal', 'iPlace', 'iGrow']) {
        expect([...shape.attributes[name]!.array].every(Number.isFinite), name).toBe(true)
      }
      expect(shape.index!.count / 3).toBeLessThan(230)
    }
  })
})

it('gives a flower it has never heard of a wild cousin in its own colours', () => {
  const [kind] = wildFor({ ...FLOWERS[0]!, id: 'something-new' })
  expect(kind!.rings.length).toBeGreaterThan(0)
  expect(kind!.colors[0]).toMatch(/^#/)
})
