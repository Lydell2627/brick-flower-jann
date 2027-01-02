import { CHAPTERS } from './chapters'

/** `?story=all` or `?chapter=3` in the address jumps ahead, for checking. */
const search = new URLSearchParams(window.location.search)

/** How many chapters to count as told already. Zero when nobody is jumping. */
export const JUMP = search.get('story') === 'all' ? CHAPTERS.length : Number(search.get('chapter') ?? 0) || 0

/** Where a look ahead is kept. It never touches a real save, and nobody else ever sees it. */
export const aheadKey = (key: string) => `${key}:checking`
export const keyFor = (key: string) => (JUMP > 0 ? aheadKey(key) : key)
