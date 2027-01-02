import { gardenKey, readCopy, readMe, writeCopy, writeLocal, writeMe } from '../save/device'
import { absorb, BARE, exactly, merge, printOf, tidyGarden, viewOf, type Garden, type Local, type Me } from '../save/garden'
import { KEY_HEADER, type Company, type Knock, type Welcome } from '../save/visit'
import { EVERYTHING, partInStory } from '../models'
import { JUMP } from '../story/jump'
import { cameIn } from '../story/pipSays'
import { allBuilds, takeInBuild, useBuildStore } from './buildStore'
import { useGardenStore } from './gardenStore'
import { useStoryStore, type Hearts } from './storyStore'
import { useTogetherStore } from './together'
import { useViewStore } from './viewStore'

/*
 * Keeps this device and the shared garden in step. The game saves to the device as it
 * always has. Every few seconds this writes down what has changed, trades copies with the
 * server, and shows whatever the other person has done.
 */

/** Between calls, in ms: alone, with company, and when the server can't be reached. */
const ALONE = 9000
const TOGETHER = 2000
const LOST = 10_000
/** How soon after doing something the others hear of it. */
const SOON_ALONE = 2500
const SOON_TOGETHER = 300
const BREATH = 900
/** An answer that takes longer than this isn't coming: a phone that slept in the middle may wait for ever. */
const PATIENCE = 12_000
/** Failed calls before anybody is told. One is nothing: a lift, a tunnel. */
const WORTH_SAYING = 2

let me: Me
/** The whole garden, as this device knows it. */
let garden: Garden = BARE
let serverPrint = ''
let busy = false
let over = false
/** The call on its way, so that one that will never come back can be given up. */
let calling: AbortController | null = null
/** Calls in a row that came to nothing. */
let failed = 0
let timer: ReturnType<typeof setTimeout> | undefined
let due = Infinity
let last = 0

const tell = useTogetherStore.setState

/** What the game holds right now. */
function shown(): Local {
  const { life, done, seen, work } = useStoryStore.getState()
  const builds: Local['builds'] = {}
  for (const [id, { placed, slips }] of Object.entries(allBuilds())) builds[id] = { placed: [...placed], slips }
  return { life, done: { ...done }, seen: [...seen], work: { ...work }, builds }
}

/** Shows what has come in, touching only what is different. */
function show(next: Local) {
  const now = shown()
  for (const model of EVERYTHING) {
    const build = next.builds[model.id] ?? { placed: [], slips: 0 }
    const old = now.builds[model.id] ?? { placed: [], slips: 0 }
    const same = old.slips === build.slips && old.placed.length === build.placed.length && old.placed.every((id) => build.placed.includes(id))
    if (!same) takeInBuild(model, build)
  }
  const changed = (['done', 'work'] as const).filter((part) => exactly(now[part]) !== exactly(next[part]))
  if (changed.length === 0 && next.seen.every((one) => now.seen.includes(one))) return
  const { done } = next
  useStoryStore.setState({ done: done as Record<string, Hearts>, work: next.work, seen: [...new Set([...now.seen, ...next.seen])] })
}

function writeDown() {
  const next = absorb(garden, me, shown())
  if (printOf(next) === printOf(garden)) return
  garden = next
  writeCopy(garden)
}

const introduce = () =>
  tell({ hands: garden.hands, names: Object.fromEntries(Object.entries(garden.people).map(([id, { name }]) => [id, name])) })

function doing(): string {
  const { open } = useStoryStore.getState()
  if (open) return `puzzle:${open}`
  return useViewStore.getState().screen === 'build' ? `build:${partInStory(useBuildStore.getState().flower.id)}` : 'garden'
}

function knock(leaving: boolean): Promise<Response> {
  const print = printOf(garden)
  const body: Knock = {
    print,
    visitor: { ...me, doing: doing() },
    ...(print !== serverPrint && { garden }),
    ...(leaving && { leaving }),
  }
  return fetch('/api/garden', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', [KEY_HEADER]: gardenKey() },
    body: JSON.stringify(body),
    keepalive: leaving,
    ...(!leaving && calling && { signal: calling.signal }),
  })
}

/** Says hello for someone who has just turned up, if Pip has nothing better to do. */
function greet(here: readonly Company[]) {
  const before = useTogetherStore.getState().here
  const fresh = here.find(({ id }) => !before.some((one) => one.id === id))
  const { settled, talking, note, scene } = useGardenStore.getState()
  if (!fresh || last === 0 || !settled || talking || note !== null || scene || doing() !== 'garden') return
  useGardenStore.getState().say(cameIn(fresh.name))
}

async function beat() {
  if (busy || over) return
  busy = true
  const call = (calling = new AbortController())
  const patience = setTimeout(() => call.abort(), PATIENCE)
  try {
    writeDown()
    if (printOf(garden) !== serverPrint) tell({ status: 'saving' })
    const response = await knock(false)
    if (!response.ok) throw new Error(String(response.status))
    const reply = (await response.json()) as Welcome
    if (reply.alone) throw new Error('alone')
    if (reply.garden) {
      const theirs = tidyGarden(reply.garden)
      // Whatever was done while the answer was on its way counts too.
      writeDown()
      if (theirs.life > garden.life) return startAfresh(theirs)
      garden = merge(garden, theirs)
      show(viewOf(garden, me))
      writeCopy(garden)
    }
    serverPrint = reply.print
    introduce()
    greet(reply.here)
    last = Date.now()
    failed = 0
    tell({ cut: false, here: reply.here, status: printOf(garden) === serverPrint ? 'saved' : 'saving' })
  } catch {
    failed++
    tell({ here: [], status: 'away', cut: failed >= WORTH_SAYING })
  } finally {
    clearTimeout(patience)
    busy = false
    due = Infinity
    const { status, here } = useTogetherStore.getState()
    plan(status === 'away' ? (call.signal.aborted ? BREATH : LOST) : status === 'saving' ? SOON_TOGETHER : here.length > 0 ? TOGETHER : ALONE)
  }
}

/** Calls again after this long, or sooner if that was planned already. */
function plan(wait: number) {
  const at = Math.max(Date.now() + wait, last + BREATH)
  if (over || document.hidden || at >= due) return
  due = at
  clearTimeout(timer)
  timer = setTimeout(() => void beat(), at - Date.now())
}

/** Somebody has started the story again, so this game starts again with them. */
function startAfresh(theirs: Garden) {
  over = true
  writeCopy(theirs)
  writeLocal(viewOf(theirs, me))
  window.location.reload()
}

/** Starts sharing, if there is anyone to be and anywhere to share. Returns a way to stop. */
export function startSync(): () => void {
  const known = readMe()
  const copy = readCopy()
  if (JUMP > 0 || !known || !copy) return () => {}
  me = known
  garden = copy
  over = false
  tell({ me: me.id, status: 'saving' })
  introduce()
  void beat()

  const changed = () => {
    // While a call is on its way this is done when it comes back.
    if (busy) return
    writeDown()
    plan(useTogetherStore.getState().here.length > 0 ? SOON_TOGETHER : SOON_ALONE)
  }
  const stops = [
    useStoryStore.subscribe((now, old) => {
      if (now.done !== old.done || now.seen !== old.seen || now.work !== old.work || now.life !== old.life || now.open !== old.open) changed()
    }),
    useBuildStore.subscribe((now, old) => {
      if (now.placed !== old.placed || now.slips !== old.slips) changed()
    }),
    useViewStore.subscribe((now, old) => {
      if (now.screen !== old.screen) changed()
    }),
  ]
  const turn = () => {
    if (over) return
    if (document.hidden) {
      // The last moment a phone gives a page before putting it away.
      clearTimeout(timer)
      due = Infinity
      writeDown()
      void knock(true).catch(() => {})
    } else {
      due = Infinity
      // Whatever was on its way when the phone was put down is given up, and sent again.
      if (busy) calling?.abort()
      else void beat()
    }
  }
  // Back on the network: no need to wait for the next try.
  const back = () => {
    if (!document.hidden) plan(0)
  }
  window.addEventListener('online', back)
  document.addEventListener('visibilitychange', turn)
  return () => {
    window.removeEventListener('online', back)
    over = true
    clearTimeout(timer)
    due = Infinity
    document.removeEventListener('visibilitychange', turn)
    stops.forEach((stop) => stop())
  }
}

/** Lets somebody else take this device: the garden stays, and it asks who they are. */
export async function changePerson() {
  writeDown()
  over = true
  await knock(true).catch(() => {})
  writeMe(null)
  window.location.reload()
}
