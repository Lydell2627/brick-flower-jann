import { useRef, type PointerEvent } from 'react'
import { isPath, solvePath } from '../../story/puzzles/path'
import { PATH } from '../../story/puzzles/puzzles'
import type { BoardProps, PuzzleKind } from './kind'

/** Each cell is grass, a stone, or marked as certainly not a stone. */
type Cell = 0 | 1 | 2
type Work = readonly Cell[]

const { size, rows, columns } = PATH
const START = PATH.start[0] * size + PATH.start[1]
const END = PATH.end[0] * size + PATH.end[1]
const isFixed = (cell: number) => cell === START || cell === END
const stonesOf = (work: Work) => new Set(work.flatMap((cell, i) => (cell === 1 ? [i] : [])))
const lines = Array.from({ length: size }, (_, i) => i)

let answer: number[] | undefined
const solution = () => (answer ??= solvePath(PATH, 1)[0]!)

const clueState = (clue: number | null, count: number) => (clue === null ? '' : count > clue ? 'over' : count === clue ? 'met' : '')

function PathBoard({ work, set, solved }: BoardProps<Work>) {
  /** What the finger is painting on this stroke. */
  const brush = useRef<Cell | null>(null)
  const latest = useRef(work)
  latest.current = work

  const paint = (cell: number, value: Cell) => {
    if (isFixed(cell) || latest.current[cell] === value) return
    latest.current = latest.current.map((old, i) => (i === cell ? value : old))
    set(latest.current)
  }
  const cellAt = ({ clientX, clientY }: PointerEvent) => {
    const cell = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-cell]')?.dataset.cell
    return cell === undefined ? null : Number(cell)
  }
  const down = (event: PointerEvent<HTMLDivElement>) => {
    const cell = cellAt(event)
    if (cell === null || solved || isFixed(cell)) return
    // A right click, or Ctrl and a click on a Mac, marks straight away; otherwise each press moves a cell on by one.
    brush.current = event.button === 2 || event.ctrlKey ? (work[cell] === 2 ? 0 : 2) : (((work[cell]! + 1) % 3) as Cell)
    event.currentTarget.setPointerCapture(event.pointerId)
    paint(cell, brush.current)
  }
  const move = (event: PointerEvent) => {
    if (brush.current === null) return
    const cell = cellAt(event)
    // Dragging only fills grass, or rubs out, so a stroke never spoils what is there.
    if (cell !== null && (brush.current === 0 || work[cell] === 0)) paint(cell, brush.current)
  }

  const countRow = (row: number) => lines.filter((column) => work[row * size + column] === 1).length
  const countColumn = (column: number) => lines.filter((row) => work[row * size + column] === 1).length

  return (
    <div className="path-board" data-solved={solved}>
      <span />
      {lines.map((column) => (
        <b key={column} className="clue" data-state={clueState(columns[column]!, countColumn(column))}>
          {columns[column]}
        </b>
      ))}
      <div className="path-rows">
        {lines.map((row) => (
          <b key={row} className="clue" data-state={clueState(rows[row]!, countRow(row))}>
            {rows[row]}
          </b>
        ))}
      </div>
      <div
        className="path-cells"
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
            data-end={isFixed(i)}
            style={solved ? { animationDelay: `${solution().indexOf(i) * 45}ms` } : undefined}
            aria-label={`Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}: ${['grass', 'stone', 'not a stone'][cell]}`}
            // Pointers are handled above; this is the keyboard.
            onClick={(event) => event.detail === 0 && paint(i, ((cell + 1) % 3) as Cell)}
          >
            {i === START ? 'gate' : i === END ? 'stump' : ''}
          </button>
        ))}
      </div>
    </div>
  )
}

export const path: PuzzleKind<Work> = {
  start: Array.from({ length: size * size }, (_, i) => (isFixed(i) ? 1 : 0)),
  how: 'Tap for a stone, again for “no stone here”, again to clear. Drag to do several.',
  isSolved: (work) => isPath(PATH, stonesOf(work)),
  hint: (work) => {
    const right = new Set(solution())
    const wrong = work.findIndex((cell, i) => (cell === 1 && !right.has(i)) || (cell === 2 && right.has(i)))
    if (wrong >= 0) {
      return {
        say: 'One of those isn’t telling the truth. I’ve rubbed it out.',
        work: work.map((cell, i) => (i === wrong ? 0 : cell)),
      }
    }
    // The next few along, so a hint is worth having.
    const missing = solution().filter((cell) => work[cell] !== 1).slice(0, 3)
    return {
      say: 'I remember these ones. I used to sit on them.',
      work: work.map((cell, i) => (missing.includes(i) ? 1 : cell)),
    }
  },
  Board: PathBoard,
}
