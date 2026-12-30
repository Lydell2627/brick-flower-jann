import { beforeEach, describe, expect, it, vi } from 'vitest'
import { absorb, BARE, merge, printOf, viewOf, type Garden, type Local } from '../save/garden'
import { createKeeper, restBetween } from './keeper'
import type { Quick } from './quick'
import { Overtaken, type Saves } from './saves'

const HER = { id: 'rose', name: 'Rose', doing: 'garden' }
const HIM = { id: 'sam', name: 'Sam', doing: 'garden' }
const local = (more: Partial<Local> = {}): Local => ({ life: 0, done: {}, seen: [], work: {}, builds: {}, ...more })
const with1 = (garden: Garden, who: typeof HER, task: string) => {
  const now = viewOf(garden, who)
  return absorb(garden, who, { ...now, done: { ...now.done, [task]: 3 } })
}

let now = 0
let reads = 0
let writes = 0
let file: { text: string; tag: string } | null = null
let cache = new Map<string, string>()
const quick: Quick = {
  get: async (key) => JSON.parse(cache.get(key) ?? 'null'),
  set: async (key, value) => void cache.set(key, JSON.stringify(value)),
}
const saves: Saves = {
  load: async () => {
    reads++
    return file && { file: JSON.parse(file.text), tag: file.tag }
  },
  store: async (next, tag) => {
    writes++
    if ((file?.tag ?? null) !== tag) throw new Overtaken()
    file = { text: JSON.stringify(next), tag: String(writes) }
    return file.tag
  },
}
const server = (fast = quick, lasting = saves) => createKeeper(fast, lasting, () => now)
const inFile = () => (JSON.parse(file!.text) as { garden: Garden }).garden

beforeEach(() => {
  now = Date.UTC(2027, 0, 5)
  reads = writes = 0
  file = null
  cache = new Map()
})

/** A player's side of it, as the game does it. */
function player(me: typeof HER, at: ReturnType<typeof server>) {
  let garden = absorb(BARE, me, local())
  let last = ''
  return {
    at,
    do: (task: string) => (garden = with1(garden, me, task)),
    done: () => Object.keys(viewOf(garden, me).done),
    print: () => printOf(garden),
    async beat(leaving = false) {
      const print = printOf(garden)
      const reply = await this.at.call({ print, garden: print === last ? undefined : garden, visitor: me, leaving })
      if (reply.garden) garden = merge(garden, reply.garden)
      last = reply.print
      return reply
    },
  }
}

describe('one garden for two', () => {
  it('shows each of them what the other does, and that they are there', async () => {
    const at = server()
    const [her, him] = [player(HER, at), player(HIM, at)]
    her.do('build:pip')
    await her.beat()
    expect((await him.beat()).here).toEqual([HER])
    expect(him.done()).toEqual(['build:pip'])
    him.do('puzzle:path')
    await him.beat()
    expect((await her.beat()).here).toEqual([HIM])
    expect(her.done()).toContain('puzzle:path')
    now += 30_000
    expect((await her.beat()).here).toEqual([])
  })

  it('says nothing when there is nothing to say', async () => {
    const her = player(HER, server())
    await her.beat()
    expect((await her.beat()).garden).toBeUndefined()
  })

  it('remembers after everything has gone to sleep', async () => {
    const her = player(HER, server())
    her.do('build:pip')
    await her.beat()
    now += 70_000
    her.do('puzzle:path')
    await her.beat(true)
    cache.clear()
    const him = player(HIM, server())
    await him.beat()
    expect(him.done().sort()).toEqual(['build:pip', 'puzzle:path'])
  })

  it('ends in agreement through two servers that forget at random', async () => {
    for (let seed = 1; seed < 40; seed++) {
      cache = new Map()
      file = null
      let n = seed
      const roll = (sides: number) => ((n = (Math.imul(n, 1103515245) + 12345) & 0x7fffffff) >> 8) % sides
      const servers = [server(), server()]
      const both = [player(HER, servers[0]!), player(HIM, servers[1]!)]
      const did: string[] = []
      for (let i = 0; i < 60; i++) {
        const who = both[roll(2)]!
        if (roll(3) === 0) did.push(`build:${i}`), who.do(`build:${i}`)
        if (roll(6) === 0) who.at = servers[roll(2)]!
        if (roll(15) === 0) cache.clear()
        if (roll(20) === 0) servers[roll(2)] = server()
        now += roll(9) * 1000
        // Both at once, as often as not.
        await Promise.all(both.filter((one) => one === who || roll(2)).map((one) => one.beat()))
      }
      for (let i = 0; i < 5; i++) for (const one of both) await one.beat()
      expect(both[0]!.done().sort()).toEqual(did.sort())
      expect(both[0]!.print()).toBe(both[1]!.print())
    }
  })
})

describe('staying inside the free plan', () => {
  it('writes for good about once a minute, however busy it gets', async () => {
    const at = server()
    const her = player(HER, at)
    for (let i = 0; i < 1800; i++) {
      her.do(`build:${i % 200}-${i}`)
      await her.beat()
      now += 2000
    }
    expect(writes).toBeLessThanOrEqual(61)
    expect(reads).toBeLessThanOrEqual(2)
    expect(Object.keys(inFile().done).length).toBeGreaterThan(1750)
  }, 60_000)

  it('never gets near the limit in a month, even without a pause', () => {
    let [spent, time] = [0, 0]
    while (time < 31 * 24 * 3600_000) time += restBetween(spent++)
    expect(spent).toBeLessThan(1050)
  })

  it('goes easy on the store when nothing else remembers', async () => {
    const forgetful: Quick = { get: async () => null, set: async () => {} }
    const her = player(HER, server(forgetful))
    for (let i = 0; i < 300; i++) {
      her.do(`build:${i}`)
      await her.beat()
      now += 2000
    }
    expect(reads).toBeLessThanOrEqual(12)
    expect(her.done().length).toBe(300)
  })

  it('carries on when the store is shut', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    let open = true
    const blocked = async () => Promise.reject(new Error('blocked'))
    const shaky: Saves = { load: () => (open ? saves.load() : blocked()), store: (...all) => (open ? saves.store(...all) : blocked()) }
    const at = server(quick, shaky)
    const [her, him] = [player(HER, at), player(HIM, at)]
    await her.beat()
    open = false
    for (let i = 0; i < 4; i++) {
      cache.clear()
      her.do(`build:${i}`)
      await her.beat()
      await him.beat()
      now += 70_000
    }
    expect(him.done().length).toBe(4)
    // A server that knows nothing, and can find nothing out, says so.
    cache.clear()
    await expect(player(HIM, server(quick, shaky)).beat()).rejects.toThrow('blocked')
    quiet.mockRestore()
  })
})
