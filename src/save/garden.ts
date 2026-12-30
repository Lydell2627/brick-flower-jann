/*
 * The garden two people share, and how copies of it are put together. Every device keeps a
 * whole copy and so does the server. Copies can be put together in any order, any number of
 * times, and always come out the same, so nobody has to be asked who was right.
 *
 * Nothing in here knows how the game works inside, only the shape of what it saves.
 */

/** What is each person's own: the scenes they have read, and what they have seen and found. */
export interface Person {
  name: string
  done: string[]
  seen: string[]
}

/** A build as a tally, so that taking a block off counts for as much as putting one on. */
export interface Tally {
  /** Goes up when the build is taken apart. The highest round is the one that counts. */
  round: number
  /** How often each piece has gone on or come off. Odd means it is on. */
  marks: Record<string, number>
  slips: number
}

/**
 * A half-finished puzzle, taken apart into its squares, so that two people can fill in one
 * page at once. Each has how often it has changed, and what it says now; or only the
 * first, once it has been taken away.
 */
export type Page = Record<string, [turn: number, value?: unknown]>

export interface Garden {
  /** Goes up by one each time the story is started again. */
  life: number
  /** Hearts for each finished puzzle and build. */
  done: Record<string, number>
  /** Who had a hand in each. */
  hands: Record<string, string[]>
  work: Record<string, Page>
  builds: Record<string, Tally>
  people: Record<string, Person>
}

/** The same things as one person's game keeps them. */
export interface Local {
  life: number
  done: Record<string, number>
  seen: string[]
  work: Record<string, unknown>
  builds: Record<string, { placed: string[]; slips: number }>
}

export interface Me {
  id: string
  name: string
}

export const BARE: Garden = { life: 0, done: {}, hands: {}, work: {}, builds: {}, people: {} }

/** Everyone reads the story for themselves; puzzles and builds are done once, for both. */
const isOwn = (task: string) => task.startsWith('scene:')

const LONGEST_NAME = 20

/** Who somebody is, from what they call themselves. The same name is the same person on any device. */
export function personCalled(name: string): Me | null {
  const neat = name.normalize('NFKC').replace(/[\p{C}{}]/gu, '').replace(/\s+/g, ' ').trim()
  const short = [...neat].slice(0, LONGEST_NAME).join('').trim()
  return short ? { id: short.toLowerCase(), name: short } : null
}

/* Reading what came from elsewhere, trusting none of it */

type Loose = Record<string, unknown>
const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value)
const count = (value: unknown) => (Number.isSafeInteger(value) && (value as number) > 0 ? (value as number) : 0)
const strings = (value: unknown) =>
  Array.isArray(value) ? [...new Set(value.filter((one): one is string => typeof one === 'string'))] : []
const each = <T>(value: unknown, read: (one: unknown) => T | null): Record<string, T> =>
  Object.fromEntries(
    Object.entries(isObject(value) ? value : {}).flatMap(([key, one]) => {
      const made = read(one)
      return made === null ? [] : [[key, made]]
    }),
  )
const hearts = (value: unknown) => (value === 1 || value === 2 || value === 3 ? value : null)

export function tidyGarden(raw: unknown): Garden {
  const { life, done, hands, work, builds, people } = isObject(raw) ? raw : {}
  return {
    life: count(life),
    done: each(done, hearts),
    hands: each(hands, (ids) => strings(ids).sort()),
    work: each(work, (page) =>
      isObject(page)
        ? each(page, (square) => (Array.isArray(square) && count(square[0]) ? (square.slice(0, 2) as Page[string]) : null))
        : null,
    ),
    builds: each(builds, (tally) =>
      isObject(tally)
        ? { round: count(tally.round), marks: each(tally.marks, (n) => count(n) || null), slips: count(tally.slips) }
        : null,
    ),
    people: each(people, (person) =>
      isObject(person) && typeof person.name === 'string'
        ? { name: person.name.slice(0, LONGEST_NAME * 2), done: strings(person.done).sort(), seen: strings(person.seen).sort() }
        : null,
    ),
  }
}

export function tidyLocal(raw: unknown): Local {
  const { life, done, seen, work, builds } = isObject(raw) ? raw : {}
  return {
    life: count(life),
    done: each(done, hearts),
    seen: strings(seen),
    work: isObject(work) ? work : {},
    builds: each(builds, (build) => (isObject(build) ? { placed: strings(build.placed), slips: count(build.slips) } : null)),
  }
}

/* Telling copies apart */

/** The same text for the same thing, whatever order its parts were written in. */
export function exactly(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(exactly).join()}]`
  if (!isObject(value)) return JSON.stringify(value) ?? 'null'
  return `{${Object.keys(value)
    .filter((key) => value[key] !== undefined)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${exactly(value[key])}`)
    .join()}}`
}
const same = (a: unknown, b: unknown) => a === b || exactly(a) === exactly(b)

/** A short name for exactly this state of the garden (cyrb53). */
export function printOf(garden: Garden): string {
  const text = exactly(garden)
  let [a, b] = [0xdeadbeef, 0x41c6ce57]
  for (let i = 0; i < text.length; i++) {
    const letter = text.charCodeAt(i)
    a = Math.imul(a ^ letter, 2654435761)
    b = Math.imul(b ^ letter, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}

/* Putting copies together */

function pair<T>(a: Record<string, T>, b: Record<string, T>, join: (x: T, y: T) => T): Record<string, T> {
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])]
  return Object.fromEntries(
    keys.map((key) => {
      if (!Object.hasOwn(a, key)) return [key, b[key]!]
      return [key, Object.hasOwn(b, key) ? join(a[key]!, b[key]!) : a[key]!]
    }),
  )
}
const all = (a: readonly string[], b: readonly string[]) => [...new Set([...a, ...b])].sort()
const first = (a: string, b: string) => (a < b ? a : b)

const joinTallies = (a: Tally, b: Tally): Tally => {
  if (a.round !== b.round) return a.round > b.round ? a : b
  return { round: a.round, marks: pair(a.marks, b.marks, Math.max), slips: Math.max(a.slips, b.slips) }
}
const joinPages = (a: Page, b: Page): Page =>
  pair(a, b, (x, y) => {
    if (x[0] !== y[0]) return x[0] > y[0] ? x : y
    return exactly(x) > exactly(y) ? x : y
  })

/** Puts two copies together. Nothing earned, built or read in either is lost. */
export function merge(a: Garden, b: Garden): Garden {
  // Starting again on one device means starting again for everybody.
  if (a.life !== b.life) return a.life > b.life ? a : b
  return {
    life: a.life,
    done: pair(a.done, b.done, Math.max),
    hands: pair(a.hands, b.hands, all),
    work: pair(a.work, b.work, joinPages),
    builds: pair(a.builds, b.builds, joinTallies),
    people: pair(a.people, b.people, (x, y) => ({
      name: first(x.name, y.name),
      done: all(x.done, y.done),
      seen: all(x.seen, y.seen),
    })),
  }
}

/* Taking a page apart and putting it back */

/** Lists of numbers whose order means nothing: seeds marked, and heights pencilled in. */
const isSet = (path: string) => /\{marked$|\{notes\[\d+$/.test(path)
/** What only makes sense as a whole. */
const isWhole = (path: string) => /\{(weighings|found)$/.test(path)

/**
 * Every square of a page by its path: `{work[5` is the sixth square of `work`, and `{work#5`
 * says that 5 is in it. A path that ends in a bracket says what kind of thing is there.
 */
export function squaresOf(value: unknown, path = '', out: Record<string, unknown> = {}): Record<string, unknown> {
  if (Array.isArray(value) && isSet(path)) {
    out[`${path}#`] = 1
    for (const one of value) out[`${path}#${one}`] = 1
  } else if (Array.isArray(value) && !isWhole(path)) {
    out[`${path}[`] = 1
    value.forEach((one, i) => squaresOf(one, `${path}[${i}`, out))
  } else if (isObject(value) && !isWhole(path)) {
    out[`${path}{`] = 1
    for (const [key, one] of Object.entries(value)) if (one !== undefined) squaresOf(one, `${path}{${key}`, out)
  } else {
    out[path] = value
  }
  return out
}

export function pageFrom(squares: Record<string, unknown>): unknown {
  const root: Loose = {}
  // Whatever holds other things has the shorter path, so it is always there first.
  for (const [path, value] of Object.entries(squares).sort(([a], [b]) => a.length - b.length)) {
    const steps = [...path.matchAll(/([[{#])([^[{#]*)/g)].map(([, kind, key]) => ({ kind: kind!, key: key! }))
    const last = steps.at(-1)
    const makes = last?.key === '' ? steps.pop()!.kind : null
    let place: Loose = root
    let key = 'page'
    for (const step of steps) {
      const next = place[key]
      if (step.kind === '#') {
        if (Array.isArray(next)) next.push(Number(step.key))
        break
      }
      if (typeof next !== 'object' || next === null) break
      place = next as Loose
      key = step.key
    }
    if (last?.kind === '#' && !makes) continue
    place[key] = makes === null ? value : makes === '{' ? {} : []
  }
  return tidySets(root.page)
}

/** Sets come back in the order of the numbers in them. */
function tidySets(value: unknown, path = ''): unknown {
  if (Array.isArray(value)) {
    if (isSet(path)) return value.sort((a: number, b: number) => a - b)
    value.forEach((one, i) => tidySets(one, `${path}[${i}`))
  } else if (isObject(value) && !isWhole(path)) {
    for (const [key, one] of Object.entries(value)) tidySets(one, `${path}{${key}`)
  }
  return value
}

/** Writes on a page only what has changed. Gives back the very same page if nothing has. */
function writeOn(page: Page, value: unknown): Page {
  const squares = squaresOf(value)
  const changed: Page = {}
  for (const [path, now] of Object.entries(squares)) {
    const before = page[path]
    if (!before || before.length < 2 || !same(before[1], now)) changed[path] = [(before?.[0] ?? 0) + 1, now]
  }
  for (const [path, before] of Object.entries(page)) {
    if (before.length === 2 && !Object.hasOwn(squares, path)) changed[path] = [before[0] + 1]
  }
  return Object.keys(changed).length > 0 ? { ...page, ...changed } : page
}

const readPage = (page: Page) =>
  pageFrom(Object.fromEntries(Object.entries(page).flatMap(([path, square]) => (square.length === 2 ? [[path, square[1]]] : []))))

/* To and from one person's game */

/** Past this, a tally is started afresh rather than counted higher. */
const MOST_MARKS = 1000

function tally(before: Tally | undefined, { placed, slips }: { placed: string[]; slips: number }): Tally | undefined {
  if (!before && placed.length === 0 && slips === 0) return undefined
  const now = before ?? { round: 0, marks: {}, slips: 0 }
  const on = new Set(placed)
  // Only taking a build apart forgets the slips made on it.
  const apart = slips < now.slips || Object.values(now.marks).some((n) => n > MOST_MARKS)
  if (apart) return { round: now.round + 1, marks: Object.fromEntries(placed.map((id) => [id, 1])), slips }
  const marks = { ...now.marks }
  for (const id of new Set([...Object.keys(marks), ...placed])) {
    const n = marks[id] ?? 0
    if ((n % 2 === 1) !== on.has(id)) marks[id] = n + 1
  }
  return { round: now.round, marks, slips }
}

const isOn = ({ marks }: Tally, id: string) => (marks[id] ?? 0) % 2 === 1

/** Writes down whatever this person has done since the garden was last shown to them. */
export function absorb(garden: Garden, me: Me, local: Local): Garden {
  let { life, done, hands, work, builds, people } = garden
  if (local.life > life) {
    life = local.life
    people = Object.fromEntries(Object.entries(people).map(([id, { name }]) => [id, { name, done: [], seen: [] }]))
    ;[done, hands, work, builds] = [{}, {}, {}, {}]
  }
  const helped = (task: string) => {
    if (!hands[task]?.includes(me.id)) hands = { ...hands, [task]: all(hands[task] ?? [], [me.id]) }
  }

  const tasks = Object.entries(local.done)
  done = pair(done, Object.fromEntries(tasks.filter(([task]) => !isOwn(task))), Math.max)
  for (const [name, value] of Object.entries(local.work)) {
    const page = writeOn(work[name] ?? {}, value)
    if (page === work[name]) continue
    work = { ...work, [name]: page }
    helped(`puzzle:${name}`)
  }
  for (const [id, build] of Object.entries(local.builds)) {
    const before = builds[id]
    const now = tally(before, build)
    if (!now) continue
    if (build.placed.some((piece) => !before || !isOn(before, piece))) helped(`build:${id}`)
    builds = { ...builds, [id]: now }
  }
  const person = people[me.id]
  return {
    life,
    done,
    hands,
    work,
    builds,
    people: {
      ...people,
      [me.id]: {
        name: person ? first(person.name, me.name) : me.name,
        done: all(person?.done ?? [], tasks.map(([task]) => task).filter(isOwn)),
        seen: all(person?.seen ?? [], local.seen),
      },
    },
  }
}

const byStep = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true })

/** The garden as one person's game should have it. */
export function viewOf(garden: Garden, me: Me): Local {
  const person = garden.people[me.id]
  return {
    life: garden.life,
    done: { ...garden.done, ...Object.fromEntries((person?.done ?? []).map((task) => [task, 3])) },
    seen: person?.seen ?? [],
    work: Object.fromEntries(Object.entries(garden.work).map(([name, page]) => [name, readPage(page)])),
    builds: Object.fromEntries(
      Object.entries(garden.builds).map(([id, build]) => [
        id,
        { placed: Object.keys(build.marks).filter((piece) => isOn(build, piece)).sort(byStep), slips: build.slips },
      ]),
    ),
  }
}
