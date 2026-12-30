import { useState } from 'react'
import { play } from '../../audio/sounds'
import { everySuspect, JARS, tiltFor, weigh, WEIGHINGS, type Suspect, type Tilt } from '../../story/puzzles/jars'
import type { BoardProps, PuzzleKind } from './kind'

interface Weighing {
  left: readonly number[]
  right: readonly number[]
  tilt: Tilt
}

interface Work {
  weighings: readonly Weighing[]
  /** What she thinks of each jar. */
  marks: readonly Mark[]
  /** Set once the false jar is named. */
  found: Suspect | null
}

const MARKS = ['', 'honest', 'heavy?', 'light?'] as const
type Mark = (typeof MARKS)[number]

const jars = Array.from({ length: JARS }, (_, i) => i)
const suspectsAfter = (weighings: readonly Weighing[]) =>
  weighings.reduce(
    (left, weighing) => left.filter((suspect) => tiltFor(suspect, weighing.left, weighing.right) === weighing.tilt),
    everySuspect(),
  )
const NONE: Work = { weighings: [], marks: jars.map(() => ''), found: null }

type Side = 'left' | 'right'

function JarBoard({ work, set, slip, solved }: BoardProps<Work>) {
  const { weighings, marks } = work
  const [mode, setMode] = useState<'pans' | 'mark' | 'name'>('pans')
  const [pans, setPans] = useState<Readonly<Record<number, Side>>>({})
  const [named, setNamed] = useState<number | null>(null)
  const [verdict, setVerdict] = useState<string | null>(null)
  const spent = weighings.length >= WEIGHINGS
  const on = (side: Side) => jars.filter((jar) => pans[jar] === side)
  const [left, right] = [on('left'), on('right')]
  const last = weighings.at(-1)
  const loaded = left.length + right.length > 0
  const tilt = !loaded && last ? last.tilt : 'level'

  const tap = (jar: number) => {
    if (solved) return
    setVerdict(null)
    if (mode === 'mark') {
      const next = MARKS[(MARKS.indexOf(marks[jar]!) + 1) % MARKS.length]!
      return set({ ...work, marks: marks.map((mark, i) => (i === jar ? next : mark)) })
    }
    if (mode === 'name') return setNamed(jar)
    play('lift')
    // Shelf, left pan, right pan, and back.
    setPans(({ [jar]: side, ...rest }) => (side === 'right' ? rest : { ...rest, [jar]: side === 'left' ? 'right' : 'left' }))
  }
  const useScales = () => {
    const { tilt: answer } = weigh(suspectsAfter(weighings), left, right)
    play(answer === 'level' ? 'tick' : 'plant')
    set({ ...work, weighings: [...weighings, { left, right, tilt: answer }] })
    setPans({})
  }
  const accuse = (heavy: boolean) => {
    if (named === null) return
    const suspects = suspectsAfter(weighings)
    if (suspects.length === 1 && suspects[0]!.jar === named && suspects[0]!.heavy === heavy) {
      return set({ ...work, found: { jar: named, heavy } })
    }
    // There is always another story the scales could have been telling.
    const other = suspects.find((suspect) => suspect.jar !== named || suspect.heavy !== heavy)!
    slip()
    play('refuse')
    setVerdict(
      `It could just as well have been jar ${other.jar + 1}, a little ${other.heavy ? 'heavy' : 'light'}. Everything the scales said would still be true. Back on the shelf with them all.`,
    )
    set(NONE)
    setNamed(null)
    setMode('pans')
  }

  const jarButton = (jar: number) => (
    <button
      key={jar}
      type="button"
      className="jar"
      data-mark={marks[jar]}
      data-named={named === jar && mode === 'name'}
      data-found={work.found?.jar === jar}
      onClick={() => tap(jar)}
      aria-label={`Jar ${jar + 1}${marks[jar] ? `, marked ${marks[jar]}` : ''}`}
    >
      <b>{jar + 1}</b>
      <small>{marks[jar]}</small>
    </button>
  )

  return (
    <div className="jar-puzzle">
      <div className="scales" data-tilt={tilt}>
        <div className="beam" />
        {(['left', 'right'] as const).map((side) => (
          <div key={side} className="pan" data-side={side}>
            {on(side).map(jarButton)}
            {!loaded && last && last[side].map((jar) => <span key={jar} className="was">{jar + 1}</span>)}
          </div>
        ))}
        <div className="post" />
      </div>
      <p className="scales-say" role="status">
        {verdict ??
          (loaded
            ? left.length === right.length
              ? 'Ready when you are'
              : 'The scales need the same number on each side'
            : last
              ? { left: 'The left side is heavier', right: 'The right side is heavier', level: 'Perfectly level' }[last.tilt]
              : 'Three weighings, and not one more')}
      </p>
      <div className="shelf">
        {jars.filter((jar) => !pans[jar]).map(jarButton)}
      </div>
      <div className="palette">
        {(
          [
            ['pans', 'Weigh'],
            ['mark', 'Mark'],
            ['name', 'Name it'],
          ] as const
        ).map(([name, label]) => (
          <button
            key={name}
            type="button"
            className="pick wide"
            aria-pressed={mode === name}
            onClick={() => {
              setMode(name)
              setPans({})
              setNamed(null)
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {!solved && mode === 'pans' && (
        <button
          type="button"
          className="button primary"
          disabled={spent || !loaded || left.length !== right.length}
          onClick={useScales}
        >
          {spent ? 'The scales have given up' : `Use the scales (${WEIGHINGS - weighings.length} left)`}
        </button>
      )}
      {!solved && mode === 'mark' && <p className="quiet">Tap a jar to note what you think of it</p>}
      {!solved && mode === 'name' && (
        <div className="accuse">
          <p className="quiet">{named === null ? 'Tap the false jar' : `Jar ${named + 1} is too…`}</p>
          <button type="button" className="button" disabled={named === null} onClick={() => accuse(true)}>
            Heavy
          </button>
          <button type="button" className="button" disabled={named === null} onClick={() => accuse(false)}>
            Light
          </button>
        </div>
      )}
      {weighings.length > 0 && (
        <ol className="weighings">
          {weighings.map(({ left: a, right: b, tilt: way }, i) => (
            <li key={i}>
              {a.map((jar) => jar + 1).join(' ')} <b>{{ left: '>', right: '<', level: '=' }[way]}</b> {b.map((jar) => jar + 1).join(' ')}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

const HINTS = [
  'Six against six only tells you what you knew already: one of them’s wrong. Leave some on the shelf.',
  'Four against four. If they’re level, all eight of those are honest, and honest jars are useful.',
  'If they tip, don’t just take jars off. Swap one across. What changes sides tells you as much as what doesn’t.',
  'Try to split what’s left into three, every time. Three answers, three weighings.',
]

export const jarPuzzle: PuzzleKind<Work> = {
  start: NONE,
  how: 'Tap a jar to move it: left pan, right pan, shelf. Mark jars to keep track.',
  isSolved: ({ found }) => found !== null,
  hint: (_, asked) => ({ say: HINTS[asked % HINTS.length]! }),
  Board: JarBoard,
}
