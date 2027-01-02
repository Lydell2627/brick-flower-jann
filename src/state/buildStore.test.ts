import { beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { MODELS } from '../models'
import { blockOf } from '../models/partsList'
import { placesFor } from '../models/placing'

vi.mock('../audio/sounds', () => ({ play: () => {}, playNote: () => {}, playTune: () => {}, hushTune: () => {} }))

type Store = typeof import('./buildStore')
let build: Store['useBuildStore']
let helpAfter: number

beforeAll(async () => {
  const kept = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
    removeItem: (key: string) => kept.delete(key),
  })
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {} }))
  vi.stubGlobal('location', { search: '', hash: '', pathname: '/' })
  vi.stubGlobal('window', globalThis)
  ;({ useBuildStore: build, HELP_AFTER: helpAfter } = await import('./buildStore'))
})

const level = (id: string) => MODELS.find((model) => model.id === id)!

beforeEach(() => {
  build.setState({ shelf: {}, placed: [], slips: 0 })
  build.getState().openLevel(level('sunflower'))
})

/** Picks up the next block and puts it somewhere, right or wrong. */
function put(right: boolean) {
  const { flower, placed } = build.getState()
  for (const piece of flower.pieces.filter(({ id }) => !placed.includes(id))) {
    const { number } = blockOf(flower, piece)
    const place = placesFor(flower, placed, number, { loose: true }).find((spot) => spot.right === right)
    if (!place) continue
    build.setState({ held: number })
    build.getState().place(place, 3)
    return
  }
  throw new Error('nowhere to put anything')
}

it('lights up the right place after two wrong ones running, and only then', () => {
  put(true)
  put(false)
  expect(build.getState().misses).toBe(1)
  put(true)
  expect(build.getState().misses).toBe(0)
  put(false)
  put(false)
  expect(build.getState().misses).toBe(helpAfter)
  expect(build.getState().placed.length).toBe(2)
  put(true)
  expect(build.getState().misses).toBe(0)
})

it('starts every level without misses', () => {
  put(true)
  put(false)
  put(false)
  build.getState().openLevel(level('old-oak'))
  expect(build.getState().misses).toBe(0)
  expect(build.getState().placed).toEqual([])
})
