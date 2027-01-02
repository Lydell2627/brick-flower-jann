import { afterEach, describe, expect, it } from 'vitest'
import { GUIDE, GUIDES, MODELS } from '../models'
import { CHAPTERS, isPast, TASKS, untold } from './chapters'
import { ANIMALS, told, type Kind, type Line } from './line'
import { personal, personalise } from './personal'
import { alreadyHere, cameIn, CHANGED, greeting, pettedLines, whileAway } from './pipSays'
import { everySuspect, FEWEST, tiltFor, weigh, type Suspect } from './puzzles/jars'
import { solveLanterns, touched } from './puzzles/lanterns'
import { cipherOf, encode, isRead } from './puzzles/letter'
import { isOrchard, solveOrchard } from './puzzles/orchard'
import { isPath, solvePath } from './puzzles/path'
import { isCrossed, solvePond } from './puzzles/pond'
import { LANTERNS, ORCHARD, PATH, POND, SHADOWS, SKY, WEAVE } from './puzzles/puzzles'
import { isSky, pairsIn, solveSky } from './puzzles/stars'
import { agreement, solveWeave } from './puzzles/weave'
import { isShadow, solveShadows } from './puzzles/shadows'

const KINDS = Object.keys(ANIMALS) as Kind[]

describe('the story', () => {
  it('builds everything exactly once, and the guide first', () => {
    const built = TASKS.flatMap((task) => (task.kind === 'build' ? [task.model] : []))
    expect([...built].sort()).toEqual([GUIDE, ...MODELS.map(({ id }) => id)].sort())
    expect(built[0]).toBe(GUIDE)
    expect(built.at(-1)).toBe('grand-bouquet')
  })

  it('mixes puzzles and flowers, so that no chapter after the first opens with its puzzle', () => {
    for (const { title, tasks } of CHAPTERS.slice(2)) {
      const played = tasks.filter(({ kind }) => kind !== 'scene').map(({ kind }) => kind)
      expect(played[0], title).toBe('build')
      expect(played.at(-1), title).toBe('build')
    }
  })

  it('never sends anybody back for a few words about something they have built', () => {
    for (const task of TASKS) {
      if (task.kind !== 'scene' || !task.opens) continue
      expect(TASKS[TASKS.indexOf(task) + 1]!.id).toBe(task.opens)
      expect(isPast(task, {})).toBe(false)
      expect(isPast(task, { [task.opens]: 1 })).toBe(true)
    }
  })

  it('never uses a name twice, or leaves anyone with nothing to say', () => {
    expect(new Set(TASKS.map(({ id }) => id)).size).toBe(TASKS.length)
    for (const task of TASKS) if (task.kind === 'scene') expect(task.beats.length, task.id).toBeGreaterThan(0)
    for (const { tasks } of CHAPTERS.slice(1)) expect(tasks.filter(({ kind }) => kind === 'puzzle').length).toBe(1)
  })
})

describe('what the guide says', () => {
  const lines: Line[] = [
    ...TASKS.flatMap((task) =>
      task.kind === 'scene'
        ? task.beats.flatMap((beat) => ('pip' in beat ? [beat.pip] : 'ask' in beat ? beat.ask.map(({ reply }) => reply) : []))
        : [],
    ),
    ...KINDS.flatMap(pettedLines),
    ...[2, 9, 15, 21].map(greeting),
    CHANGED,
    ...['Rose', 'Pip'].flatMap((who) => [cameIn(who), alreadyHere(who), whileAway(who, ['the hive']), whileAway(who, ['a', 'b', 'c'])]),
    ...personal.notes,
  ]
  afterEach(() => personalise({ name: '', guide: 'Pip' }))

  it('fits every animal and every name, and manages without a name', () => {
    for (const name of ['', 'Kit', 'pip']) {
      personalise({ name })
      for (const kind of KINDS) {
        for (const line of lines) {
          const text = told(line, kind)
          expect(text).not.toMatch(/[{}]|, [.,!?]|undefined|object/)
          expect(text.length).toBeGreaterThan(0)
          // Only a bee may speak for the bees, and nobody but its own kind may claim to be one.
          for (const other of KINDS) if (other !== kind) expect(text).not.toContain(`I’m ${ANIMALS[other].one}`)
        }
      }
    }
  })

  it('goes by whatever name the guide was given', () => {
    personalise({ guide: 'Momo', name: 'Rose' })
    const hello = lines.map((line) => told(line, 'panda')).filter((text) => text.includes('Momo'))
    expect(hello[0]).toContain('I’m Momo. I’m a panda')
    expect(lines.map((line) => told(line, 'panda')).join()).not.toMatch(/\bPip\b(?!’| just| built)/)
    personalise({ name: 'momo' })
    expect(told({ any: 'a', self: 'b' }, 'bee')).toBe('b')
  })

  it('has something to say for each of the six', () => {
    expect(GUIDES.map(({ id }) => id).sort()).toEqual([...KINDS].sort())
    for (const kind of KINDS) expect(new Set(pettedLines(kind)).size).toBeGreaterThan(9)
  })

  it('leaves a hidden note for every chapter', () => {
    expect(personal.notes.length).toBe(CHAPTERS.length - 1)
  })
})

describe('the puzzles', () => {
  it('have exactly one path', () => {
    const answers = solvePath(PATH)
    expect(answers.length).toBe(1)
    expect(isPath(PATH, new Set(answers[0]))).toBe(true)
    expect(isPath(PATH, new Set(answers[0]!.slice(1)))).toBe(false)
  })

  it('have exactly one orchard', () => {
    const answers = solveOrchard(ORCHARD)
    expect(answers.length).toBe(1)
    expect(isOrchard(ORCHARD, answers[0]!)).toBe(true)
  })

  it('have exactly one set of towers', () => {
    const answers = solveShadows(SHADOWS)
    expect(answers.length).toBe(1)
    expect(isShadow(SHADOWS, answers[0]!)).toBe(true)
  })

  it('have exactly one way for the frog to go', () => {
    const answers = solvePond(POND)
    expect(answers.length).toBe(1)
    const next = new Array<number | null>(POND.size ** 2).fill(null)
    answers[0]!.forEach((pad, i) => (next[pad] = answers[0]![i + 1] ?? null))
    expect(isCrossed(POND, next)).toBe(true)
    expect(isCrossed(POND, next.map((to, pad) => (pad === POND.first ? null : to)))).toBe(false)
  })

  it('have exactly one way to join the stars', () => {
    const pairs = pairsIn(SKY)
    const answers = solveSky(SKY)
    expect(answers.length).toBe(1)
    expect(isSky(SKY, pairs, answers[0]!)).toBe(true)
    expect(isSky(SKY, pairs, pairs.map(() => 1))).toBe(false)
  })

  it('have exactly one butterfly, and it is the same on both sides', () => {
    const answers = solveWeave(WEAVE)
    expect(answers.length).toBe(1)
    const right = agreement(WEAVE, answers[0]!)
    expect([...right.rows, ...right.columns].every(Boolean)).toBe(true)
    answers[0]!.forEach((dark, i) => expect(dark).toBe(answers[0]![i - (i % 11) + 10 - (i % 11)]))
  })

  it('can light every lantern, but not quickly', () => {
    const answer = solveLanterns(LANTERNS)!
    expect(answer.reduce((lit, cell) => touched(lit, cell), LANTERNS).every(Boolean)).toBe(true)
    expect(answer.length).toBe(12)
  })

  it('can always find the false jar in three weighings, by the known method', () => {
    // Works out the best next weighing by looking ahead, against scales that are never helpful.
    const sorted = (suspects: readonly Suspect[]) => {
      const kinds = Array.from({ length: 12 }, (_, jar) => {
        const heavy = suspects.some((s) => s.jar === jar && s.heavy)
        const light = suspects.some((s) => s.jar === jar && !s.heavy)
        return heavy && light ? 'unknown' : heavy ? 'heavy' : light ? 'light' : 'good'
      })
      return kinds
    }
    const canFind = (suspects: readonly Suspect[], left: number): boolean => {
      if (suspects.length <= 1) return true
      if (left === 0 || suspects.length > 3 ** left) return false
      const kinds = sorted(suspects)
      const of = (kind: string) => kinds.flatMap((k, jar) => (k === kind ? [jar] : []))
      const [unknown, heavy, light, good] = ['unknown', 'heavy', 'light', 'good'].map(of) as [number[], number[], number[], number[]]
      // Try sharing out each kind between the pans, topping up with jars known to be good.
      for (let ul = 0; ul <= Math.min(4, unknown.length); ul++)
        for (let ur = 0; ur <= Math.min(4, unknown.length - ul); ur++)
          for (let hl = 0; hl <= Math.min(4, heavy.length); hl++)
            for (let hr = 0; hr <= Math.min(4, heavy.length - hl); hr++)
              for (let ll = 0; ll <= Math.min(4, light.length); ll++)
                for (let lr = 0; lr <= Math.min(4, light.length - ll); lr++) {
                  const a = [...unknown.slice(0, ul), ...heavy.slice(0, hl), ...light.slice(0, ll)]
                  const b = [...unknown.slice(ul, ul + ur), ...heavy.slice(hl, hl + hr), ...light.slice(ll, ll + lr)]
                  const short = a.length - b.length
                  if (Math.abs(short) > good.length || a.length + b.length === 0) continue
                  if (short > 0) b.push(...good.slice(0, short))
                  else a.push(...good.slice(0, -short))
                  const outcomes = (['left', 'level', 'right'] as const).map((tilt) => suspects.filter((s) => tiltFor(s, a, b) === tilt))
                  if (outcomes.every((rest) => canFind(rest, left - 1))) return true
                }
      return false
    }
    expect(canFind(everySuspect(), FEWEST)).toBe(true)
    // Six against six tells you nothing useful, and the scales make sure of it.
    expect(weigh(everySuspect(), [0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11]).suspects.length).toBe(12)
  })

  it('always get there in the end, however slowly the jars are weighed', () => {
    // One against one, round and round, which is about as slow as it can be done.
    let suspects = everySuspect()
    let times = 0
    while (suspects.length > 1 && times < 40) {
      const a = times % 12
      suspects = weigh(suspects, [a], [(a + 1 + Math.floor(times / 12)) % 12]).suspects
      times++
    }
    expect(suspects.length).toBe(1)
    expect(times).toBeGreaterThan(FEWEST)
  })

  it('turn any secret into flowers and back', () => {
    for (const secret of ['Every garden is a love letter written slowly', 'It’s you. It was always you!', 'pack my box with five dozen liquor jugs']) {
      const cipher = cipherOf(secret)
      expect(new Set(cipher.values()).size).toBe(cipher.size)
      const guesses = Object.fromEntries([...cipher].map(([letter, flower]) => [flower, letter]))
      expect(isRead(secret, guesses)).toBe(true)
      const back = encode(secret).map((word) => word.map((sign) => (typeof sign === 'number' ? guesses[sign] : sign)).join('')).join(' ')
      expect(back).toBe(secret.toUpperCase())
    }
  })
})

describe('somebody who is behind', () => {
  const doneUpTo = (count: number, scenes = count) =>
    Object.fromEntries(TASKS.slice(0, count).filter(({ kind }, i) => kind !== 'scene' || i < scenes).map(({ id }) => [id, 3]))

  it('is told nothing twice while the two are side by side', () => {
    for (let i = 0; i <= TASKS.length; i++) expect(untold(doneUpTo(i))).toEqual([])
  })

  it('can be taken to exactly where the other one is', () => {
    for (let i = 1; i <= TASKS.length; i++) {
      const done = doneUpTo(i, 3)
      const caughtUp = { ...done, ...Object.fromEntries(untold(done).map(({ id }) => [id, 3])) }
      const next = TASKS.findIndex((task) => !isPast(task, caughtUp))
      const last = TASKS.findLastIndex(({ kind, id }) => kind !== 'scene' && done[id])
      // Nothing that is finished is asked for again, and the scene after the newest thing is still told.
      if (next >= 0 && last >= 0) expect(next).toBeGreaterThan(last)
      expect(untold(caughtUp)).toEqual([])
    }
  })

  it('never skips a scene that comes after the newest thing', () => {
    const oak = TASKS.findIndex(({ id }) => id === 'build:old-oak')
    const skipped = untold(doneUpTo(oak + 1, 3))
    expect(skipped.length).toBeGreaterThan(5)
    expect(skipped.every((task) => TASKS.indexOf(task) < oak)).toBe(true)
  })
})
