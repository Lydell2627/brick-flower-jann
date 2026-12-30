import { tidy, type Save, type Step } from './save'

/* This device's own copy, exactly where the game itself keeps it. */

export const KEYS = { story: 'brick-flower:story', builds: 'brick-flower' } as const
const STEP = 'brick-flower:step'
const WORDS = 'brick-flower:words'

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

export const readSave = (): Save => tidy({ story: stateOf(KEYS.story), builds: stateOf(KEYS.builds)?.builds })

/** Only safe before the game has loaded: after that it keeps its own copy in mind. */
export function writeSave({ story, builds }: Save) {
  write(KEYS.story, { state: story, version: 0 })
  write(KEYS.builds, { state: { current: stateOf(KEYS.builds)?.current, builds }, version: 0 })
}

export const readStep = () => read(STEP) as Step | null
export const writeStep = (step: Step | null) => write(STEP, step)

/** The words written for her, so the garden opens without a connection too. */
export const readWords = () => read(WORDS)
export const writeWords = (words: unknown) => write(WORDS, words)

/** Leaves nothing of one person's behind for the next. */
export function forgetEveryone() {
  for (const key of [KEYS.story, KEYS.builds, STEP, WORDS]) write(key, null)
}
