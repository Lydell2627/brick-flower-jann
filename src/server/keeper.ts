import { merge, printOf, tidyGarden, type Garden } from '../save/garden'
import { quick, type Quick } from './quick'
import { Overtaken, saves, type Saves } from './saves'

/*
 * Looks after the one garden everybody shares.
 *
 * Vercel's free plan allows about 2,000 lasting writes a month, and shuts the store for 30
 * days after that. Two people building would get through them in an evening. So what goes
 * back and forth goes through the quick store, and the lasting one is written now and then,
 * less often the more it has been used. If the quick store forgets, or two copies of the
 * server disagree, the players' own copies put it right on their next call.
 */

export interface Visitor {
  id: string
  name: string
  /** What they are busy with: `build:…`, `puzzle:…`, or just looking. */
  doing: string
}

export interface Call {
  /** The print of the caller's copy of the garden. */
  print: string
  /** That copy, if it has changed since the last answer. */
  garden?: Garden | undefined
  visitor?: Visitor | undefined
  leaving?: boolean | undefined
}

export interface Answer {
  print: string
  /** Only when it differs from what the caller has. */
  garden?: Garden
  /** Everyone else in the garden right now. */
  here: Visitor[]
}

/** What is known without reading the whole garden. */
interface Head {
  print: string
  here: Record<string, Visitor & { at: number }>
  kept: Lasting
}

/** How the lasting copy stands. */
interface Lasting {
  print: string
  tag: string | null
  at: number
  month: string
  writes: number
}

const SECOND = 1000
const MINUTE = 60 * SECOND
/** Someone who hasn't called for this long has gone. Quiet devices call every 9 seconds. */
const GONE = 25 * SECOND
/** How often to note that someone is still here. */
const STILL_HERE = 8 * SECOND

/** The least time between lasting writes, by how many there have been this month. */
export function restBetween(writes: number): number {
  if (writes < 600) return MINUTE
  if (writes < 800) return 5 * MINUTE
  if (writes < 900) return 30 * MINUTE
  return 6 * 60 * MINUTE
}

const monthOf = (now: number) => new Date(now).toISOString().slice(0, 7)

export function createKeeper(quick: Quick, saves: Saves, clock = Date.now) {
  /** This copy of the server's own memory, good for as long as it lives. */
  let mind: { garden: Garden; head: Head; looked: number } | null = null
  let queue: Promise<unknown> = Promise.resolve()

  async function fromSaves(now: number) {
    const found = await saves.load()
    const { garden, month, writes } = (found?.file ?? {}) as { garden?: unknown; month?: string; writes?: number }
    const kept = tidyGarden(garden)
    const lasting: Lasting = {
      print: found ? printOf(kept) : '',
      tag: found?.tag ?? null,
      at: mind?.head.kept.at ?? 0,
      month: month ?? monthOf(now),
      writes: writes ?? 0,
    }
    return { kept, lasting }
  }

  async function recall(now: number) {
    const head = (await quick.get('head')) as Head | null
    if (head) {
      if (mind?.head.print === head.print) return void (mind = { ...mind, head })
      const garden = await quick.get('garden')
      // The two are written one after the other, so the garden may be a moment ahead.
      if (garden) {
        const tidied = tidyGarden(garden)
        return void (mind = { garden: tidied, head: { ...head, print: printOf(tidied) }, looked: now })
      }
    }
    // Reading the lasting copy is limited too, so it is not asked again and again.
    if (mind && now - mind.looked < MINUTE) return
    let found
    try {
      found = await fromSaves(now)
    } catch (error) {
      // With nothing to go on it is better to say so than to show an empty garden.
      if (!mind) throw error
      console.error(error)
      mind.looked = now
      return
    }
    const { kept, lasting } = found
    const garden = mind ? merge(mind.garden, kept) : kept
    mind = { garden, head: { print: printOf(garden), here: head?.here ?? mind?.head.here ?? {}, kept: lasting }, looked: now }
  }

  async function keep(now: number) {
    const { garden, head } = mind!
    const month = monthOf(now)
    const writes = (head.kept.month === month ? head.kept.writes : 0) + 1
    // Counted, and the clock started, even if it fails: a store in trouble is left in peace.
    head.kept = { ...head.kept, at: now, month, writes }
    try {
      const tag = await saves.store({ garden, month, writes }, head.kept.tag)
      head.kept = { ...head.kept, print: head.print, tag }
    } catch (error) {
      if (!(error instanceof Overtaken)) return console.error(error)
      const found = await fromSaves(now).catch(() => null)
      if (!found) return
      const { kept, lasting } = found
      const both = merge(garden, kept)
      mind = { garden: both, looked: now, head: { ...head, print: printOf(both), kept: { ...lasting, at: now, writes: Math.max(writes, lasting.writes) } } }
    }
  }

  async function answer({ print, garden, visitor, leaving }: Call): Promise<Answer> {
    const now = clock()
    await recall(now)
    const before = mind!.head.print
    let news = false

    if (garden) {
      const both = merge(mind!.garden, garden)
      const after = printOf(both)
      if (after !== before) mind = { ...mind!, garden: both, head: { ...mind!.head, print: after } }
    }
    const { head } = mind!
    head.here = Object.fromEntries(Object.entries(head.here).filter(([, { at }]) => now - at < GONE))
    if (visitor) {
      const known = head.here[visitor.id]
      if (leaving) {
        delete head.here[visitor.id]
        news = !!known
      } else if (!known || known.doing !== visitor.doing || now - known.at > STILL_HERE) {
        head.here[visitor.id] = { ...visitor, at: now }
        news = true
      }
    }

    const rested = now - head.kept.at
    const rest = restBetween(head.kept.month === monthOf(now) ? head.kept.writes : 0)
    // Someone leaving is a good moment, if it isn't far off anyway.
    if (head.print !== head.kept.print && rested >= (leaving && rest === MINUTE ? 15 * SECOND : rest)) {
      await keep(now)
      news = true
    }

    if (mind!.head.print !== before) await quick.set('garden', mind!.garden)
    if (mind!.head.print !== before || news) await quick.set('head', mind!.head)
    return {
      print: mind!.head.print,
      ...(mind!.head.print !== print && { garden: mind!.garden }),
      here: Object.values(mind!.head.here)
        .filter(({ id }) => id !== visitor?.id)
        .map(({ id, name, doing }) => ({ id, name, doing })),
    }
  }

  /** One at a time, so that no call overwrites what another is in the middle of. */
  function call(what: Call): Promise<Answer> {
    const turn = queue.then(() => answer(what))
    queue = turn.catch(() => {})
    return turn
  }

  /** For whoever is setting it up. */
  async function check() {
    const quickly = (await quick.get('head')) !== null
    await call({ print: '' })
    const { kept } = mind!.head
    return { quickly, lasting: kept.tag !== null, writesThisMonth: kept.month === monthOf(clock()) ? kept.writes : 0 }
  }

  return { call, check }
}

const shared = globalThis as { gardenKeeper?: ReturnType<typeof createKeeper> }
export const keeper = () => (shared.gardenKeeper ??= createKeeper(quick(), saves()))
