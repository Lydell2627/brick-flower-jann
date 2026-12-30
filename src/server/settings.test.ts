import { afterEach, describe, expect, it, vi } from 'vitest'
import { isShared, mayEnter } from './settings'

const KEY = 'moss-lantern-velvet-otter'

describe('the way in', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('opens for the right key and nothing else', () => {
    vi.stubEnv('GARDEN_KEY', KEY)
    expect(isShared()).toBe(true)
    expect(mayEnter(KEY)).toBe(true)
    for (const wrong of [null, '', 'undefined', KEY.slice(1), `${KEY} `, KEY.toUpperCase()]) expect(mayEnter(wrong)).toBe(false)
  })

  it('is never open to everyone by accident', () => {
    vi.stubEnv('GARDEN_KEY', '')
    expect(isShared()).toBe(false)
    expect(mayEnter('')).toBe(false)
    vi.stubEnv('GARDEN_KEY', 'short')
    expect(isShared).toThrow()
  })
})
