import { createHmac } from 'node:crypto'
import type { Personal } from '../story/personal'

/*
 * Everything private about this garden lives in environment variables on the server:
 *
 * GOOGLE_CLIENT_ID   from the Google Cloud console; not secret
 * GARDEN_EMAILS      the Google accounts that may come in, separated by commas
 * SESSION_SECRET     signs the cookie; made from the Blob store's own key if left out
 * STORY_NAME, STORY_FROM, STORY_SECRET, STORY_LETTER, STORY_NOTES (one note to a line)
 */

const read = (name: string) => process.env[name]?.trim() ?? ''

/** A signing key of our own from a key that is already secret, without giving that one away. */
const derived = (key: string) => key && createHmac('sha256', key).update('garden session').digest('hex')

export interface Lock {
  clientId: string
  secret: string
  emails: readonly string[]
}

/** How the garden is locked, or null while signing in is not set up. */
export function lock(): Lock | null {
  const clientId = read('GOOGLE_CLIENT_ID')
  const secret = read('SESSION_SECRET') || derived(read('BLOB_READ_WRITE_TOKEN'))
  const emails = read('GARDEN_EMAILS')
    .toLowerCase()
    .split(/[\s,;]+/)
    .filter(Boolean)
  if (!clientId) return null
  // Half set up must never mean wide open.
  if (secret.length < 32 || emails.length === 0) throw new Error('Set GARDEN_EMAILS as well, and SESSION_SECRET (32 characters or more) if there is no Blob store')
  return { clientId, secret, emails }
}

/** What has been written for the person it is for. Anything missing keeps the story's own words. */
export function personalWords(): Partial<Personal> {
  const words = {
    name: read('STORY_NAME'),
    from: read('STORY_FROM'),
    secret: read('STORY_SECRET'),
    letter: read('STORY_LETTER').replaceAll('\\n', '\n'),
  }
  const notes = read('STORY_NOTES')
    .replaceAll('\\n', '\n')
    .split('\n')
    .map((note) => note.trim())
    .filter(Boolean)
  return {
    ...Object.fromEntries(Object.entries(words).filter(([, text]) => text)),
    ...(notes.length > 0 && { notes }),
  }
}
