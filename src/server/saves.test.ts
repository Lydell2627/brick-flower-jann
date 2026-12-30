import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** A stand-in for the Blob store, with the rules the real one documents. */
const files = new Map<string, { text: string; etag: string }>()
let writes = 0

vi.mock('@vercel/blob', () => {
  class BlobError extends Error {}
  class BlobPreconditionFailedError extends BlobError {}
  return {
    BlobError,
    BlobPreconditionFailedError,
    get: async (path: string, options: { access: string; useCache?: boolean }) => {
      expect(options).toMatchObject({ access: 'private', useCache: false })
      const file = files.get(path)
      return file ? { statusCode: 200, stream: new Response(file.text).body, blob: { etag: file.etag } } : null
    },
    put: async (path: string, text: string, options: { access: string; allowOverwrite: boolean; ifMatch?: string }) => {
      expect(options.access).toBe('private')
      const file = files.get(path)
      if (options.ifMatch && file?.etag !== options.ifMatch) throw new BlobPreconditionFailedError()
      if (file && !options.allowOverwrite) throw new BlobError('exists')
      const etag = `"${++writes}"`
      files.set(path, { text, etag })
      return { etag }
    },
  }
})

const { load, Overtaken, store } = await import('./saves')

describe('keeping saves on Vercel', () => {
  beforeEach(() => {
    vi.stubEnv('VERCEL', '1')
    files.clear()
  })
  afterEach(() => vi.unstubAllEnvs())

  it('gives back what it was given', async () => {
    expect(await load('her')).toBeNull()
    const tag = await store('her', { a: 1 }, null)
    expect(await load('her')).toEqual({ save: { a: 1 }, tag })
    const next = await store('her', { a: 2 }, tag)
    expect(await load('her')).toEqual({ save: { a: 2 }, tag: next })
  })

  it('refuses to write over something newer', async () => {
    const tag = await store('her', { a: 1 }, null)
    await store('her', { a: 2 }, tag)
    await expect(store('her', { a: 3 }, tag)).rejects.toBeInstanceOf(Overtaken)
    await expect(store('her', { a: 3 }, null)).rejects.toBeInstanceOf(Overtaken)
    expect((await load('her'))?.save).toEqual({ a: 2 })
  })

  it('keeps people apart, and their accounts out of file names', async () => {
    await store('1001', { a: 1 }, null)
    expect(await load('1002')).toBeNull()
    expect([...files.keys()].join()).not.toContain('1001')
  })
})
