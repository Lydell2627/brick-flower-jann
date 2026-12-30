import { crowded, isShadow, shadowOfColumns, shadowOfRows, solveShadows } from '../../story/puzzles/shadows'
import { SHADOWS } from '../../story/puzzles/puzzles'
import type { BoardProps, PuzzleKind } from './kind'

type Work = readonly number[]

const { size, morning, evening, stones } = SHADOWS
const TALLEST = 4

let answer: number[] | undefined
const solution = () => (answer ??= solveShadows(SHADOWS, 1)[0]!)

/** A shadow on a wall: the shape it should be, with what the towers throw so far inside it. */
function Shadow({ wanted, now }: { wanted: number; now: number }) {
  return (
    <span className="shadow" data-over={now > wanted} role="img" aria-label={`Shadow should be ${wanted} high, now ${now}`}>
      {Array.from({ length: TALLEST }, (_, i) => (
        <i key={i} data-wanted={i < wanted} data-now={i < now} />
      ))}
    </span>
  )
}

function ShadowBoard({ work, set, solved }: BoardProps<Work>) {
  const used = work.reduce((sum, height) => sum + height, 0)
  const close = crowded(work, size)
  const rows = shadowOfRows(work, size)
  const columns = shadowOfColumns(work, size)
  const change = (cell: number, by: number) =>
    !solved && set(work.map((height, i) => (i === cell ? (height + by + TALLEST + 1) % (TALLEST + 1) : height)))
  return (
    <div className="shadow-puzzle">
      <p className="stones-left" data-over={used > stones}>
        <b>{stones - used}</b> {Math.abs(stones - used) === 1 ? 'stone' : 'stones'} left
      </p>
      <div className="shadow-board" data-solved={solved}>
        <small className="wall-name">Evening</small>
        <div className="evening">
          {columns.map((now, i) => (
            <Shadow key={i} wanted={evening[i]!} now={now} />
          ))}
        </div>
        <div className="morning">
          {rows.map((now, i) => (
            <Shadow key={i} wanted={morning[i]!} now={now} />
          ))}
        </div>
        <div className="shadow-cells">
          {work.map((height, i) => (
            <button
              key={i}
              type="button"
              data-close={close.has(i)}
              aria-label={`Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}: ${height} high`}
              onClick={() => change(i, 1)}
              onContextMenu={(event) => {
                event.preventDefault()
                change(i, -1)
              }}
            >
              {height > 0 && (
                <>
                  {Array.from({ length: height }, (_, s) => (
                    <i key={s} style={{ translate: `0 ${-s * 17}%` }} />
                  ))}
                  <b style={{ translate: `0 ${-(height - 1) * 34}%` }}>{height}</b>
                </>
              )}
            </button>
          ))}
        </div>
        <small className="wall-name morning-name">Morning</small>
      </div>
    </div>
  )
}

export const shadows: PuzzleKind<Work> = {
  start: Array.from({ length: size * size }, () => 0),
  how: 'Tap a square to add a stone. After four, it’s empty again.',
  isSolved: (work) => isShadow(SHADOWS, work),
  hint: (work, asked) => {
    const right = solution()
    const wrong = work.findIndex((height, i) => height > 0 && height !== right[i])
    if (wrong >= 0) {
      return { say: 'That tower isn’t one of the gardener’s.', work: work.map((height, i) => (i === wrong ? right[i]! : height)) }
    }
    if (asked === 0) return { say: 'Seventeen stones, six morning shadows, six evening ones. So how many towers can there be, at the fewest?' }
    const missing = right.findIndex((height, i) => height > 0 && work[i] === 0)
    return { say: 'There was one just here. I bumped into it.', work: work.map((height, i) => (i === missing ? right[i]! : height)) }
  },
  Board: ShadowBoard,
}
