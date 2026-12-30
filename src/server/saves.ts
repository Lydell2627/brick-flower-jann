import { BlobError, BlobPreconditionFailedError, get, put } from '@vercel/blob'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

/*
 * The garden's one file, for good. On Vercel it is kept in a private Blob store; on a
 * developer's own computer, in a folder that git ignores.
 */

export interface Kept {
  file: unknown
  /** Changes with every write. A write must name the version it is based on. */
  tag: string
}

export interface Saves {
  load: () => Promise<Kept | null>
  /** Writes over the version called `tag`, or as the very first if that is null. */
  store: (file: unknown, tag: string | null) => Promise<string>
}

/** Someone wrote a newer version in the meantime. */
export class Overtaken extends Error {}

const tagOf = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16)

const FOLDER = '.garden-saves'
const NAME = 'garden.json'

const onDisk: Saves = {
  async load() {
    try {
      const text = await readFile(join(FOLDER, NAME), 'utf8')
      return { file: JSON.parse(text), tag: tagOf(text) }
    } catch {
      return null
    }
  },
  async store(file, tag) {
    if (((await onDisk.load())?.tag ?? null) !== tag) throw new Overtaken()
    const text = JSON.stringify(file)
    await mkdir(FOLDER, { recursive: true })
    await writeFile(join(FOLDER, NAME), text)
    return tagOf(text)
  },
}

const inBlob: Saves = {
  async load() {
    const found = await get(`garden/${NAME}`, { access: 'private', useCache: false })
    if (found?.statusCode !== 200) return null
    return { file: await new Response(found.stream).json(), tag: found.blob.etag }
  },
  async store(file, tag) {
    try {
      const { etag } = await put(`garden/${NAME}`, JSON.stringify(file), {
        access: 'private',
        contentType: 'application/json',
        cacheControlMaxAge: 60,
        ...(tag === null ? { allowOverwrite: false } : { allowOverwrite: true, ifMatch: tag }),
      })
      return etag
    } catch (error) {
      // A first write that finds a file already there was overtaken too.
      const taken = error instanceof BlobError && tag === null && (await inBlob.load()) !== null
      if (error instanceof BlobPreconditionFailedError || taken) throw new Overtaken()
      throw error
    }
  },
}

export const saves = (): Saves => (process.env.VERCEL ? inBlob : onDisk)
