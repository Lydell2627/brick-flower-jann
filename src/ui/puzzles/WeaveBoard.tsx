import { useRef, type PointerEvent } from 'react'
import { play } from '../../audio/sounds'
import { WEAVE } from '../../story/puzzles/puzzles'
import { agreement, solveWeave } from '../../story/puzzles/weave'
import type { BoardProps, PuzzleKind } from './kind'

/** Each square is untouched, dark, or marked as certainly light. */
type Cell = 0 | 1 | 2
type Work = readonly Cell[]

const WIDTH = WEAVE.columns.length
const HEIGHT = WEAVE.rows.length
const darkIn = (work: Work) => work.map((cell) => cell === 1)
const started = (work: Work, cells: readonly number[]) => cells.some((cell) => work[cell] === 1)

let answer: boolean[] | undefined
const solution = () => (answer ??= solveWeave(WEAVE, 1)[0]!)

/** What each square of the finished butterfly is coloured in. */
function colourOf(cell: number): string {
  const [x, y] = [Math.abs((cell % WIDTH) - (WIDTH - 1) / 2), Math.floor(cell / WIDTH)]
  if (x === 0 || (y === 0 && x === 2)) return '#3b2a3a'
  if (y > 6) return x > 2 ? '#f59a4a' : '#f6b45c'
  return x > 3 ? '#e0568f' : x > 1 ? '#f0719b' : '#f79ab8'
}

function WeaveBoard({ work, set, solved }: BoardProps<Work>) {
  /** What the finger is painting on this stroke. */
  const brush = useRef<Cell | null>(null)
  const latest = useRef(work)
  latest.current = work
  const right = agreement(WEAVE, darkIn(work))

  const paint = (cell: number, value: Cell) => {
    if (latest.current[cell] === value) return
    play('brush')
    latest.current = latest.current.map((old, i) => (i === cell ? value : old))
    set(latest.current)
  }
  const cellAt = ({ clientX, clientY }: PointerEvent) => {
    const cell = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-cell]')?.dataset.cell
    return cell === undefined ? null : Number(cell)
  }
  const down = (event: PointerEvent<HTMLDivElement>) => {
    const cell = cellAt(event)
    if (cell === null || solved) return
    brush.current = event.button === 2 || event.ctrlKey ? (work[cell] === 2 ? 0 : 2) : (((work[cell]! + 1) % 3) as Cell)
    event.currentTarget.setPointerCapture(event.pointerId)
    paint(cell, brush.current)
  }
  const move = (event: PointerEvent) => {
    if (brush.current === null) return
    const cell = cellAt(event)
    // Dragging only fills empty squares, or rubs out, so a stroke never spoils what is there.
    if (cell !== null && (brush.current === 0 || latest.current[cell] === 0)) paint(cell, brush.current)
  }

  const clue = (numbers: readonly number[] | null, side: 'row' | 'column', i: number) => {
    const cells = Array.from({ length: side === 'row' ? WIDTH : HEIGHT }, (_, j) => (side === 'row' ? i * WIDTH + j : j * WIDTH + i))
    const met = numbers !== null && started(work, cells) && (side === 'row' ? right.rows[i] : right.columns[i])
    return (
      <span key={`${side} ${i}`} className="runs" data-side={side} data-met={met}>
        {numbers ? numbers.map((n, j) => <b key={j}>{n}</b>) : <i role="img" aria-label="Eaten" />}
      </span>
    )
  }

  return (
    <div className="weave-board" data-solved={solved}>
      <span />
      <div className="weave-columns">{WEAVE.columns.map((numbers, i) => clue(numbers, 'column', i))}</div>
      <div className="weave-rows">{WEAVE.rows.map((numbers, i) => clue(numbers, 'row', i))}</div>
      <div
        className="weave-cells"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => (brush.current = null)}
        onPointerCancel={() => (brush.current = null)}
        onContextMenu={(event) => event.preventDefault()}
      >
        {work.map((cell, i) => (
          <button
            key={i}
            type="button"
            data-cell={i}
            data-state={cell}
            data-third={i % WIDTH === 5 || Math.floor(i / WIDTH) === 5 || undefined}
            style={solved && cell === 1 ? { background: colourOf(i), animationDelay: `${Math.abs((i % WIDTH) - 5) * 70}ms` } : undefined}
            aria-label={`Row ${Math.floor(i / WIDTH) + 1}, column ${(i % WIDTH) + 1}: ${['empty', 'dark', 'not dark'][cell]}`}
            // Pointers are handled above; this is the keyboard.
            onClick={(event) => event.detail === 0 && !solved && paint(i, ((cell + 1) % 3) as Cell)}
          />
        ))}
      </div>
    </div>
  )
}

const HINTS = ['Take the long ones first. An eight in a line of eleven has to cover the middle, wherever it starts.']

export const weavePuzzle: PuzzleKind<Work> = {
  start: new Array<Cell>(WIDTH * HEIGHT).fill(0),
  how: 'Tap to fill, again for “not here”, again to clear. Drag to do several.',
  clue: 'The rows that were eaten can be worked out from the columns alone',
  isSolved: (work) => darkIn(work).every((dark, i) => dark === solution()[i]),
  hint: (work, asked) => {
    if (asked < HINTS.length) return { say: HINTS[asked]! }
    const right = solution()
    const wrong = work.findIndex((cell, i) => (cell === 1 && !right[i]) || (cell === 2 && right[i]))
    if (wrong >= 0) return { say: 'There’s a stray one in there. I’ve rubbed it out.', work: work.map((cell, i) => (i === wrong ? 0 : cell)) }
    const row = Array.from({ length: HEIGHT }, (_, i) => i).find((i) => right.some((dark, cell) => Math.floor(cell / WIDTH) === i && dark && work[cell] !== 1))
    if (row === undefined) return { say: 'That’s all of it. Isn’t it?' }
    return { say: 'I remember this row. I was asleep on it.', work: work.map((cell, i) => (Math.floor(i / WIDTH) === row ? (right[i] ? 1 : 2) : cell)) }
  },
  Board: WeaveBoard,
}
