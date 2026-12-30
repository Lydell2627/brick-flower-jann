import { BlobError, BlobPreconditionFailedError, get, put } from '@vercel/blob'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

/*
 * One small private file for each person. On Vercel it is kept in a private Blob store; on
 * a developer's own computer, in a folder that git ignores.
 */

export interface Kept {
  save: unknown
  /** Changes with every write. A write must name the version it is based on. */
  tag: string
}

/** Someone wrote a newer version in the meantime, probably on another device. */
export class Overtaken extends Error {}

const nameOf = (id: string) => `${createHash('sha256').update(`garden ${id}`).digest('hex').slice(0, 32)}.json`

const LOCAL = '.garden-saves'
const onVercel = () => !!process.env.VERCEL

export async function load(id: string): Promise<Kept | null> {
  if (!onVercel()) {
    try {
      const text = await readFile(join(LOCAL, nameOf(id)), 'utf8')
      return { save: JSON.parse(text), tag: tagOf(text) }
    } catch {
      return null
    }
  }
  const found = await get(`saves/${nameOf(id)}`, { access: 'private', useCache: false })
  if (found?.statusCode !== 200) return null
  return { save: await new Response(found.stream).json(), tag: found.blob.etag }
}

/** Writes a save over the version called `tag`, or as the very first if that is null. */
export async function store(id: string, save: unknown, tag: string | null): Promise<string> {
  const text = JSON.stringify(save)
  if (!onVercel()) {
    const now = await load(id)
    if ((now?.tag ?? null) !== tag) throw new Overtaken()
    await mkdir(LOCAL, { recursive: true })
    await writeFile(join(LOCAL, nameOf(id)), text)
    return tagOf(text)
  }
  try {
    const { etag } = await put(`saves/${nameOf(id)}`, text, {
      access: 'private',
      contentType: 'application/json',
      cacheControlMaxAge: 60,
      ...(tag === null ? { allowOverwrite: false } : { allowOverwrite: true, ifMatch: tag }),
    })
    return etag
  } catch (error) {
    // A first write that finds a file already there was overtaken too.
    const taken = error instanceof BlobError && tag === null && (await load(id)) !== null
    if (error instanceof BlobPreconditionFailedError || taken) throw new Overtaken()
    throw error
  }
}

const tagOf = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16)
