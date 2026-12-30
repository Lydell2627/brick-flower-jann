import { describe, expect, it } from 'vitest'
import { absorb, BARE, exactly, merge, pageFrom, personCalled, printOf, squaresOf, tidyGarden, viewOf, type Garden, type Local } from './garden'

const HER = { id: 'rose', name: 'Rose' }
const HIM = { id: 'sam', name: 'Sam' }
const local = (more: Partial<Local> = {}): Local => ({ life: 0, done: {}, seen: [], work: {}, builds: {}, ...more })
const build = (...placed: string[]) => ({ violet: { placed, slips: 0 } })
const onTable = (garden: Garden, who = HER) => viewOf(garden, who).builds.violet?.placed ?? []

/** The same numbers every run. */
function dice(seed: number) {
  let n = seed
  return (sides: number) => {
    n = (Math.imul(n, 1103515245) + 12345) & 0x7fffffff
    return (n >> 8) % sides
  }
}

/** Something either of them might do next. */
function play(garden: Garden, who: typeof HER, roll: (sides: number) => number): Garden {
  const now = viewOf(garden, who)
  const placed = now.builds.violet?.placed ?? []
  const slips = now.builds.violet?.slips ?? 0
  const piece = `${1 + roll(4)}-${1 + roll(4)}`
  const next: Partial<Local>[] = [
    { builds: { violet: { placed: [...new Set([...placed, piece])], slips } } },
    { builds: { violet: { placed: placed.filter((id) => id !== piece), slips: slips + roll(2) } } },
    { builds: { violet: { placed: [], slips: 0 } } },
    { done: { ...now.done, [`puzzle:${roll(3)}`]: 1 + roll(3) } },
    { done: { ...now.done, [`scene:${roll(5)}`]: 3 }, seen: [...now.seen, `note:${roll(4)}`] },
    { work: { ...now.work, path: { work: [roll(3), roll(3), roll(3)], asked: roll(3) } } },
  ]
  return absorb(garden, who, { ...now, ...next[roll(next.length)] })
}

describe('putting copies together', () => {
  const some = (seed: number) => {
    const roll = dice(seed)
    let garden = BARE
    for (let i = 0; i < 12; i++) garden = play(garden, roll(2) ? HER : HIM, roll)
    return garden
  }

  it('comes out the same in any order, any number of times', () => {
    for (let seed = 1; seed < 120; seed++) {
      const [a, b, c] = [some(seed), some(seed * 31), some(seed * 77)]
      expect(printOf(merge(a, b))).toBe(printOf(merge(b, a)))
      expect(printOf(merge(merge(a, b), c))).toBe(printOf(merge(a, merge(b, c))))
      expect(printOf(merge(merge(a, b), b))).toBe(printOf(merge(a, b)))
      expect(printOf(merge(a, a))).toBe(printOf(a))
    }
  })

  it('survives being sent as text', () => {
    for (let seed = 1; seed < 40; seed++) {
      const garden = some(seed)
      expect(printOf(tidyGarden(JSON.parse(JSON.stringify(garden))))).toBe(printOf(garden))
      expect(printOf(tidyGarden(JSON.parse(exactly(garden))))).toBe(printOf(garden))
    }
  })

  it('makes something of any nonsense', () => {
    for (const raw of [null, 7, [], { life: -1, done: { a: 9 }, builds: { x: 3 }, people: { y: {} }, hands: { z: 1 }, work: [] }]) {
      expect(tidyGarden(raw)).toEqual({ ...BARE, hands: expect.anything() })
    }
  })
})

describe('building together', () => {
  it('keeps the blocks both of them put on at the same moment', () => {
    const start = absorb(BARE, HER, local({ builds: build('1-1') }))
    const hers = absorb(start, HER, local({ builds: build('1-1', '1-2') }))
    const his = absorb(start, HIM, local({ builds: build('1-1', '2-1') }))
    const both = merge(hers, his)
    expect(onTable(both)).toEqual(['1-1', '1-2', '2-1'])
    expect(both.hands['build:violet']).toEqual(['rose', 'sam'])
  })

  it('lets either of them take a block off again, and put it back', () => {
    const on = absorb(BARE, HER, local({ builds: build('1-1', '1-2') }))
    const off = absorb(on, HIM, local({ builds: build('1-1') }))
    expect(onTable(merge(on, off))).toEqual(['1-1'])
    const back = absorb(off, HER, local({ builds: build('1-1', '1-2') }))
    expect(onTable(merge(back, merge(on, off)))).toEqual(['1-1', '1-2'])
  })

  it('takes a build apart for both, slips and all', () => {
    const slipped = absorb(BARE, HER, local({ builds: { violet: { placed: ['1-1', '1-2'], slips: 4 } } }))
    const apart = absorb(slipped, HIM, local({ builds: { violet: { placed: [], slips: 0 } } }))
    expect(viewOf(merge(slipped, apart), HER).builds.violet).toEqual({ placed: [], slips: 0 })
  })

  it('puts blocks back in the order the steps go', () => {
    expect(onTable(absorb(BARE, HER, local({ builds: build('10-1', '2-1', '1-10', '1-2') })))).toEqual(['1-2', '1-10', '2-1', '10-1'])
  })
})

describe('the story', () => {
  it('shares what is built and solved, but lets each of them read for themselves', () => {
    const hers = absorb(BARE, HER, local({ done: { 'scene:wake': 3, 'puzzle:path': 2 }, seen: ['note:0'] }))
    expect(viewOf(hers, HIM).done).toEqual({ 'puzzle:path': 2 })
    expect(viewOf(hers, HIM).seen).toEqual([])
    expect(viewOf(hers, HER).done).toEqual({ 'scene:wake': 3, 'puzzle:path': 2 })
  })

  it('starts again for both, and remembers their names', () => {
    const old = merge(
      absorb(BARE, HER, local({ done: { 'scene:wake': 3, 'build:pip': 3 } })),
      absorb(BARE, HIM, local({ builds: build('1-1') })),
    )
    const fresh = absorb(old, HER, local({ life: 1 }))
    const both = merge(old, fresh)
    expect(viewOf(both, HIM)).toEqual(local({ life: 1 }))
    expect(Object.values(both.people).map(({ name }) => name)).toEqual(['Rose', 'Sam'])
  })
})

describe('working on one page together', () => {
  const page = (value: unknown) => local({ work: { page: { work: value, asked: 0 } } })
  const onPage = (garden: Garden) => (viewOf(garden, HER).work.page as { work: unknown }).work
  /** What is left when both change the same page at the same moment. */
  const both = (start: unknown, hers: unknown, his: unknown) => {
    const agreed = absorb(BARE, HER, page(start))
    return onPage(merge(absorb(agreed, HER, page(hers)), absorb(agreed, HIM, page(his))))
  }

  it('puts any page back as it was', () => {
    for (const work of [
      [0, 1, 2],
      {},
      { '3': 'A', '12': 'B' },
      { trees: [0, 4], notes: [[], [1, 3]] },
      { weighings: [{ left: [1, 2], right: [3, 4], tilt: 0 }], marks: ['', 'light'], found: null },
      { weighings: [], marks: [''], found: { jar: 10, heavy: false } },
      { angle: 137.5, marked: [2, 10, 31], one: 13, other: 0 },
      { touched: [0, 1, 0], shown: null },
    ]) {
      expect(pageFrom(squaresOf({ work, asked: 2 }))).toEqual({ work, asked: 2 })
      expect(onPage(absorb(BARE, HER, page(work)))).toEqual(work)
    }
  })

  it('keeps what each of them marked', () => {
    expect(both([0, 0, 0, 0], [1, 0, 0, 0], [0, 0, 2, 0])).toEqual([1, 0, 2, 0])
    expect(both({ '3': 'A' }, { '3': 'A', '5': 'B' }, {})).toEqual({ '5': 'B' })
    expect(both({ marked: [1, 2] }, { marked: [2, 1, 30] }, { marked: [2, 7] })).toEqual({ marked: [2, 7, 30] })
    expect(both({ trees: [0, 0], notes: [[], [1]] }, { trees: [4, 0], notes: [[], [1]] }, { trees: [0, 0], notes: [[2], []] })).toEqual({
      trees: [4, 0],
      notes: [[2], []],
    })
  })

  it('never loses a square, however fast one of them is and however late the other hears', () => {
    const start = Array.from({ length: 30 }, () => 0)
    for (let seed = 1; seed < 60; seed++) {
      const roll = dice(seed)
      let server = absorb(BARE, HER, page(start))
      const copies = [server, server]
      const marked = new Set<number>()
      for (let i = 0; i < 80; i++) {
        const who = roll(2)
        if (roll(3)) {
          const square = roll(15) * 2 + who
          marked.add(square)
          const now = onPage(copies[who]!) as number[]
          copies[who] = absorb(copies[who]!, who ? HIM : HER, page(now.with(square, 1)))
        } else {
          server = merge(server, copies[who]!)
          if (roll(4)) copies[who] = merge(copies[who]!, server)
        }
      }
      for (let i = 0; i < 2; i++) for (const copy of copies) server = merge(server, copy)
      expect((onPage(server) as number[]).flatMap((n, i) => (n ? [i] : []))).toEqual([...marked].sort((a, b) => a - b))
    }
  })
})

describe('names', () => {
  it('knows the same person on another device', () => {
    expect(personCalled('  Rose  ')).toEqual(HER)
    expect(personCalled('ROSE')?.id).toBe('rose')
    expect(personCalled('अनन्या')?.name).toBe('अनन्या')
    expect(personCalled(' \n ')).toBeNull()
    expect(personCalled('{, name}')?.name).toBe(', name')
    expect(personCalled('x'.repeat(90))?.name.length).toBe(20)
  })
})
