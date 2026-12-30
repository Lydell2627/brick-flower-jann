import { describe, expect, it } from 'vitest'
import { merge, NOTHING, settle, tidy, type Save } from './save'

const save = (done: Record<string, number>, placed: string[] = [], life = 0): Save => ({
  story: { life, done, seen: Object.keys(done), work: {} },
  builds: { sundial: { placed, cleared: null, slips: 0 } },
})
const step = (from: Save, tag: string, owner = 'her') => ({ owner, tag, save: JSON.stringify(from) })

describe('playing on two devices', () => {
  it('loses nothing earned on either', () => {
    const phone = save({ a: 3, b: 1 }, ['1', '2'])
    const laptop = save({ b: 2, c: 3 }, ['1'])
    const both = merge(phone, laptop)
    expect(both.story.done).toEqual({ a: 3, b: 2, c: 3 })
    expect(both.builds.sundial!.placed).toEqual(['1', '2'])
    expect(merge(laptop, phone).story.done).toEqual(both.story.done)
  })

  it('starts again everywhere once it is started again anywhere', () => {
    const old = save({ a: 3, b: 3 }, ['1'])
    const fresh = save({ a: 1 }, [], 1)
    expect(merge(old, fresh)).toEqual(fresh)
    expect(merge(fresh, old)).toEqual(fresh)
  })
})

describe('signing in', () => {
  const old = save({ a: 3 }, ['1', '2'])
  const newer = save({ a: 3, b: 3 }, ['1'])

  it('keeps what was played before there was an account', () => {
    expect(settle(old, null, 'her', null)).toEqual(old)
    expect(settle(old, null, 'her', { save: save({ c: 2 }), tag: 't' }).story.done).toEqual({ a: 3, c: 2 })
  })

  it('picks up on a new device where the last one stopped', () => {
    expect(settle(NOTHING, null, 'her', { save: newer, tag: 't' }).story.done).toEqual(newer.story.done)
  })

  it('takes this device’s word if nobody else has written since, even with blocks taken off', () => {
    const undone = save({ a: 3 }, [])
    expect(settle(undone, step(old, 't'), 'her', { save: old, tag: 't' })).toEqual(undone)
  })

  it('takes the other device’s word if only that one has changed', () => {
    expect(settle(old, step(old, 't'), 'her', { save: newer, tag: 'u' })).toEqual(newer)
  })

  it('puts them together if both have', () => {
    const played = save({ a: 3, c: 1 }, ['1', '2', '3'])
    const both = settle(played, step(old, 't'), 'her', { save: newer, tag: 'u' })
    expect(both.story.done).toEqual({ a: 3, b: 3, c: 1 })
    expect(both.builds.sundial!.placed.length).toBe(3)
  })

  it('never hands one person’s garden to another', () => {
    expect(settle(old, step(old, 't', 'him'), 'her', null)).toEqual(NOTHING)
    expect(settle(old, step(old, 't', 'him'), 'her', { save: newer, tag: 'u' })).toEqual(newer)
  })
})

it('makes sense of anything it is given', () => {
  for (const odd of [null, 3, 'x', [], { story: 4, builds: [] }, { story: { done: { a: 9, b: 2, c: '3' }, seen: [1, 'ok'] } }]) {
    const clean = tidy(odd)
    expect(tidy(clean)).toEqual(clean)
  }
  expect(tidy({ story: { done: { a: 9, b: 2 }, seen: [1, 'ok'] } }).story).toEqual({ life: 0, done: { b: 2 }, seen: ['ok'], work: {} })
})
