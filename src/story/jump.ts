import { CHAPTERS } from './chapters'

/** `?story=all` or `?chapter=3` in the address jumps ahead, for checking. */
const search = new URLSearchParams(window.location.search)

/** How many chapters to count as told already. Zero when nobody is jumping. */
export const JUMP = search.get('story') === 'all' ? CHAPTERS.length : Number(search.get('chapter') ?? 0) || 0

/** Jumping ahead never touches a real save: it keeps its own. */
export const keyFor = (key: string) => (JUMP > 0 ? `${key}:checking` : key)
