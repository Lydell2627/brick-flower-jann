/*
 * What is worth keeping, and what to do when two devices disagree. Nothing in here knows
 * how the game works inside; it only knows the shape of what the game saves.
 */

export interface StorySave {
  /** Goes up by one each time the story is started again. */
  life: number
  /** Marks for each finished task. */
  done: Record<string, number>
  seen: string[]
  work: Record<string, unknown>
}

export interface BuildSave {
  placed: string[]
  cleared: string[] | null
  slips: number
}

export interface Save {
  story: StorySave
  builds: Record<string, BuildSave>
}

export const NOTHING: Save = { story: { life: 0, done: {}, seen: [], work: {} }, builds: {} }

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const strings = (value: unknown) => (Array.isArray(value) ? value.filter((one) => typeof one === 'string') : [])

/** Makes sense of something saved, wherever it came from, dropping whatever makes none. */
export function tidy(raw: unknown): Save {
  const { story, builds } = isObject(raw) ? raw : {}
  const { life, done, seen, work } = isObject(story) ? story : {}
  return {
    story: {
      life: Number.isSafeInteger(life) ? (life as number) : 0,
      done: Object.fromEntries(
        Object.entries(isObject(done) ? done : {}).filter(([, marks]) => marks === 1 || marks === 2 || marks === 3),
      ) as Record<string, number>,
      seen: strings(seen),
      work: isObject(work) ? work : {},
    },
    builds: Object.fromEntries(
      Object.entries(isObject(builds) ? builds : {})
        .filter(([, build]) => isObject(build))
        .map(([id, build]) => {
          const { placed, cleared, slips } = build as Record<string, unknown>
          return [
            id,
            { placed: strings(placed), cleared: Array.isArray(cleared) ? strings(cleared) : null, slips: Number(slips) || 0 },
          ]
        }),
    ),
  }
}

/** Puts two saves together so that nothing earned on either is lost. */
export function merge(mine: Save, theirs: Save): Save {
  // Starting again on one device means starting again on all of them.
  if (mine.story.life !== theirs.story.life) return mine.story.life > theirs.story.life ? mine : theirs
  const done = { ...theirs.story.done }
  for (const [task, marks] of Object.entries(mine.story.done)) done[task] = Math.max(done[task] ?? 0, marks)
  const builds = { ...theirs.builds }
  for (const [id, build] of Object.entries(mine.builds)) {
    const other = builds[id]
    if (!other || build.placed.length >= other.placed.length) builds[id] = build
  }
  return {
    story: {
      life: mine.story.life,
      done,
      seen: [...new Set([...theirs.story.seen, ...mine.story.seen])],
      // Half-solved puzzles can't be put together, so the device in hand wins.
      work: { ...theirs.story.work, ...mine.story.work },
    },
    builds,
  }
}

/** What this device remembers about the last time it was in step with the server. */
export interface Step {
  /** The account this device's save belongs to. */
  owner: string
  tag: string
  /** The save as it was then, to tell whether anything has changed here since. */
  save: string
}

/** Which save to play on with, having signed in. */
export function settle(local: Save, step: Step | null, account: string, kept: { save: Save; tag: string } | null): Save {
  // Somebody else's progress stays theirs.
  if (step && step.owner !== account) return kept?.save ?? NOTHING
  if (!kept) return local
  if (!step) return merge(local, kept.save)
  if (step.tag === kept.tag) return local
  return step.save === JSON.stringify(local) ? kept.save : merge(local, kept.save)
}
