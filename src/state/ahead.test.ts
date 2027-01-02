import { beforeAll, expect, it, vi } from 'vitest'
import { MODELS } from '../models'

vi.mock('../audio/sounds', () => ({ play: () => {}, playNote: () => {}, playTune: () => {}, hushTune: () => {} }))

const kept = new Map<string, string>()
const model = (id: string) => MODELS.find((one) => one.id === id)!
const pieces = (id: string) => model(id).pieces.map((piece) => piece.id)

let ahead: typeof import('./ahead')
let build: typeof import('./buildStore')
let story: typeof import('./storyStore')

beforeAll(async () => {
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
    removeItem: (key: string) => kept.delete(key),
  })
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {} }))
  vi.stubGlobal('location', { search: '', hash: '', pathname: '/' })
  vi.stubGlobal('window', globalThis)
  // The real garden: the sundial half built, by the first ten blocks.
  kept.set('brick-flower', JSON.stringify({ state: { current: 'sundial', builds: { sundial: { placed: pieces('sundial').slice(0, 10), slips: 3 } } }, version: 0 }))
  kept.set('brick-flower:story', JSON.stringify({ state: { life: 0, done: { 'scene:wake': 3, 'build:pink-daisy': 1 }, seen: [], work: {} }, version: 0 }))
  // And what was made behind a look-ahead link.
  kept.set(
    'brick-flower:checking',
    JSON.stringify({
      state: {
        current: 'hive',
        builds: {
          sundial: { placed: pieces('sundial'), slips: 0 },
          hive: { placed: pieces('hive'), slips: 0 },
          aster: { placed: pieces('aster').slice(0, 7), slips: 1 },
        },
      },
      version: 0,
    }),
  )
  kept.set(
    'brick-flower:story:checking',
    JSON.stringify({ state: { life: 0, done: { 'puzzle:path': 3, 'puzzle:jars': 3, 'scene:family': 3 }, seen: [], work: { jars: { work: 1, asked: 0 } } }, version: 0 }),
  )
  build = await import('./buildStore')
  story = await import('./storyStore')
  ahead = await import('./ahead')
})

it('brings what was made behind a look-ahead link into the real garden', () => {
  ahead.bringAlong()
  const { done } = story.useStoryStore.getState()
  expect(done['build:hive']).toBe(3)
  expect(done['build:sundial']).toBeGreaterThan(0)
  expect(done['build:pink-daisy']).toBe(1)
  // Solved there, with work to show for it. The path was only skipped by the link.
  expect(done['puzzle:jars']).toBe(1)
  expect(done['puzzle:path']).toBeUndefined()
  // Scenes are for each to hear for themselves.
  expect(done['scene:family']).toBeUndefined()

  const builds = build.allBuilds()
  expect(builds.sundial!.placed.length).toBe(model('sundial').pieces.length)
  // Slips never go down, or it would count as having been taken apart.
  expect(builds.sundial!.slips).toBe(3)
  expect(builds.aster!.placed).toEqual(pieces('aster').slice(0, 7))
  expect(done['build:aster']).toBeUndefined()
})

it('asks only once, and throws nothing away', () => {
  expect(kept.has('brick-flower:checking')).toBe(false)
  expect(JSON.parse(kept.get('brick-flower:checking:dealt-with')!).state.current).toBe('hive')
})
