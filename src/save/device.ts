import type { Personal } from '../story/personal'
import { tidyGarden, tidyLocal, type Garden, type Local, type Me } from './garden'

/* This device's own copy, exactly where the game itself keeps it. */

const STORY = 'brick-flower:story'
const BUILDS = 'brick-flower'
/** The whole shared garden, as this device last knew it. */
const GARDEN = 'brick-flower:garden-copy'
const ME = 'brick-flower:me'
const KEY = 'brick-flower:key'
const WORDS = 'brick-flower:words'
/** A garden begun on this device before it joined the shared one, if it was left behind. */
const BEFORE = 'brick-flower:before'

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage can be full or switched off. The server still has it.
  }
}

const stateOf = (key: string) => (read(key) as { state?: Record<string, unknown> } | null)?.state

/** What the game last saved here. */
export const readLocal = (): Local => tidyLocal({ ...stateOf(STORY), builds: stateOf(BUILDS)?.builds })

/** Only safe before the game has loaded, or right before it is loaded again. */
export function writeLocal({ builds, ...story }: Local) {
  write(STORY, { state: story, version: 0 })
  write(BUILDS, { state: { current: stateOf(BUILDS)?.current, builds }, version: 0 })
}

export const setAside = (local: Local) => write(BEFORE, local)

export const readCopy = (): Garden | null => {
  const copy = read(GARDEN)
  return copy ? tidyGarden(copy) : null
}
export const writeCopy = (garden: Garden) => write(GARDEN, garden)

export const readMe = () => read(ME) as Me | null
export const writeMe = (me: Me | null) => write(ME, me)

/** The words written for the story, so the garden opens without a connection too. */
export const readWords = () => (read(WORDS) ?? {}) as Partial<Personal>
export const writeWords = (words: Partial<Personal>) => write(WORDS, words)

/**
 * The key to the garden: whatever follows the # in its link. It stays in the address, so a
 * bookmark or a home screen icon keeps it too, and is never sent to the server as part of it.
 */
export function gardenKey(): string {
  const here = decodeURIComponent(window.location.hash.slice(1))
  if (here) write(KEY, here)
  return here || String(read(KEY) ?? '')
}

/** Takes the key out of a pasted link, or a key on its own. */
export function keepKeyFrom(text: string): boolean {
  const key = text.trim().split('#').at(-1)!.trim()
  if (!key || /[\s/]/.test(key)) return false
  write(KEY, decodeURIComponent(key))
  // The address speaks first, so it has to agree.
  window.history.replaceState(null, '', `#${key}`)
  return true
}

export const gardenLink = () => `${window.location.origin}/#${gardenKey()}`
