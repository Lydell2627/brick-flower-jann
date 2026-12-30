import { play } from '../../audio/sounds'
import { LANTERN_SIZE, solveLanterns, touched } from '../../story/puzzles/lanterns'
import { LANTERNS } from '../../story/puzzles/puzzles'
import type { BoardProps, PuzzleKind } from './kind'

interface Work {
  /** How often each lantern has been touched. Any mix of two people's touches is a real board. */
  touched: readonly number[]
  /** One worth touching, if Pip has said so. */
  shown: number | null
}

const NONE = LANTERNS.map(() => 0)
/** Pages from before this was kept by touches start over. */
const touchesOf = (work: Partial<Work>) => work.touched ?? NONE

const litBy = (touches: readonly number[]) =>
  touches.reduce<readonly boolean[]>((lit, times, cell) => (times % 2 ? touched(lit, cell) : lit), LANTERNS)

function LanternBoard({ work, set, solved }: BoardProps<Work>) {
  const { shown } = work
  const each = touchesOf(work)
  const lit = litBy(each)
  const touches = each.reduce((sum, times) => sum + times, 0)
  const awake = lit.filter(Boolean).length
  return (
    <div className="lantern-puzzle">
      <div className="lantern-board" data-solved={solved}>
        {lit.map((on, i) => (
          <button
            key={i}
            type="button"
            data-lit={on}
            data-shown={shown === i}
            aria-label={`Lantern ${Math.floor(i / LANTERN_SIZE) + 1}, ${(i % LANTERN_SIZE) + 1}, ${on ? 'awake' : 'asleep'}`}
            onClick={() => {
              if (solved) return
              play('tick')
              set({ touched: each.map((times, cell) => (cell === i ? times + 1 : times)), shown: null })
            }}
          >
            <svg viewBox="0 0 40 46" aria-hidden="true">
              <path className="cap" d="M14 4h12v4H14zM14 39h12v3H14z" />
              <path className="globe" d="M20 7c10 0 15 7 15 16.5S30 40 20 40 5 33 5 23.5 10 7 20 7Z" />
              <path className="ribs" d="M20 7v33M12 9c-4 9-4 20 0 29M28 9c4 9 4 20 0 29" />
            </svg>
          </button>
        ))}
      </div>
      <p className="quiet">
        {awake} of {lit.length} awake, {touches} {touches === 1 ? 'touch' : 'touches'}
      </p>
    </div>
  )
}

const HINTS = [
  'The order doesn’t matter, and touching one twice does nothing. So each lantern is simply a yes or a no.',
  'Work down a row at a time: whatever’s asleep in one row, wake it from the row below. Then only the last row can be wrong.',
]

export const lanternPuzzle: PuzzleKind<Work> = {
  start: { touched: NONE, shown: null },
  how: 'Touch a lantern to change it and its neighbours.',
  isSolved: (work) => litBy(touchesOf(work)).every(Boolean),
  hint: (work, asked) => {
    if (asked < HINTS.length) return { say: HINTS[asked]! }
    return { say: 'That one. Trust me, or don’t. But that one.', work: { touched: touchesOf(work), shown: solveLanterns(litBy(touchesOf(work)))![0]! } }
  },
  Board: LanternBoard,
}
