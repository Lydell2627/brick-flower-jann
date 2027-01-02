import { useState } from 'react'
import { play } from '../../audio/sounds'
import { ahead, isCrossed, solvePond, wayFrom, WAYS } from '../../story/puzzles/pond'
import { POND } from '../../story/puzzles/puzzles'
import type { BoardProps, PuzzleKind } from './kind'

interface Work {
  /** Where the frog went from each pad, as far as anybody has worked out. */
  next: readonly (number | null)[]
}

const { size, leans, first, last } = POND
const COUNT = size * size
const pads = Array.from({ length: COUNT }, (_, i) => i)
const NONE: Work = { next: pads.map(() => null) }
const middle = (pad: number) => [(pad % size) + 0.5, Math.floor(pad / size) + 0.5] as const

let answer: number[] | undefined
/** The pad after each one, in the real crossing. */
const solution = () => {
  answer ??= solvePond(POND, 1)[0]!
  return pads.map((pad) => answer![answer!.indexOf(pad) + 1] ?? null)
}

/** Joins one pad to another, and undoes whatever that contradicts. */
const joined = (next: Work['next'], from: number, to: number | null) => next.map((old, pad) => (pad === from ? to : old === to && to !== null ? null : old))

/** What is written on a pad: its place in the crossing, if that is known from either end. */
function numbersOn(next: Work['next']): (number | null)[] {
  const numbers = pads.map((): number | null => null)
  wayFrom(next, first).forEach((pad, i) => (numbers[pad] = i + 1))
  const back: number[] = [last]
  for (let pad = next.indexOf(last); pad >= 0 && !back.includes(pad); pad = next.indexOf(pad)) back.push(pad)
  back.forEach((pad, i) => (numbers[pad] ??= COUNT - i))
  return numbers
}

function PondBoard({ work, set, solved }: BoardProps<Work>) {
  const { next } = work
  const [chosen, setChosen] = useState<number | null>(first)
  const numbers = numbersOn(next)
  const open = chosen === null || solved ? [] : ahead(POND, chosen)
  const crossing = solved ? wayFrom(next, first) : []

  const tap = (pad: number) => {
    if (solved) return
    if (chosen !== null && open.includes(pad)) {
      if (next[chosen] === pad) {
        // Taking a jump back.
        play('lift')
        return set({ next: joined(next, chosen, null) })
      }
      play('plop')
      set({ next: joined(next, chosen, pad) })
      // And straight on from there, if there is anything left to decide.
      return setChosen(pad === last || next[pad] !== null ? null : pad)
    }
    play('tick')
    setChosen(pad === chosen || pad === last ? null : pad)
  }

  return (
    <div className="pond-puzzle">
      <div className="pond-board" data-solved={solved}>
        <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
          {next.map((to, from) => {
            if (to === null) return null
            const [[x1, y1], [x2, y2]] = [middle(from), middle(to)]
            const long = Math.hypot(x2 - x1, y2 - y1)
            const [dx, dy] = [(x2 - x1) / long, (y2 - y1) / long]
            // An arc, as a jump is, bending the same way every time.
            const [mx, my] = [(x1 + x2) / 2 - dy * 0.16 * long, (y1 + y2) / 2 + dx * 0.16 * long]
            return <path key={from} d={`M${x1 + dx * 0.3} ${y1 + dy * 0.3}Q${mx} ${my} ${x2 - dx * 0.34} ${y2 - dy * 0.34}`} />
          })}
        </svg>
        {pads.map((pad) => (
          <button
            key={pad}
            type="button"
            data-chosen={pad === chosen && !solved}
            data-open={open.includes(pad)}
            data-end={pad === first || pad === last}
            data-known={numbers[pad] !== null}
            style={solved ? { animationDelay: `${crossing.indexOf(pad) * 90}ms` } : undefined}
            aria-label={`Pad in row ${Math.floor(pad / size) + 1}, column ${(pad % size) + 1}${numbers[pad] === null ? '' : `, number ${numbers[pad]}`}${leans[pad] === null ? ', the last' : `, leans ${NAMES[leans[pad]!]}`}`}
            onClick={() => tap(pad)}
          >
            <svg viewBox="-20 -20 40 40" aria-hidden="true">
              <path className="pad" d="M0 0 15.9-8.1A17.8 17.8 0 1 0 17.6 2.6Z" transform={`rotate(${(pad * 77) % 360})`} />
              {leans[pad] === null ? (
                <text y="9" textAnchor="middle">
                  ✿
                </text>
              ) : (
                <path className="lean" d="M-8 0H5M0-5 6 0 0 5" transform={`rotate(${leans[pad]! * 45 - 90}) translate(7 0)`} />
              )}
            </svg>
            {numbers[pad] !== null && <b>{numbers[pad]}</b>}
          </button>
        ))}
      </div>
      <p className="quiet">{solved ? 'Right round, and never the same pad twice' : `${next.filter((to) => to !== null).length} of ${COUNT - 1} jumps`}</p>
    </div>
  )
}

const NAMES = ['up', 'up and right', 'right', 'down and right', 'down', 'down and left', 'left', 'up and left']
if (NAMES.length !== WAYS.length) throw new Error('Every way needs a name')

const HINTS = [
  'Don’t start at the beginning. Pick a pad and ask which others point at it. If there’s only one, that’s where he came from.',
  'And the other way round: if a pad points at only one that’s still free, that’s where he went.',
]

export const pondPuzzle: PuzzleKind<Work> = {
  start: NONE,
  how: 'Tap a pad, then the one he jumped to. Tap it again to undo.',
  clue: 'Some pads only have one other pad pointing at them',
  isSolved: ({ next }) => isCrossed(POND, next),
  hint: ({ next }, asked) => {
    if (asked < HINTS.length) return { say: HINTS[asked]! }
    const right = solution()
    const wrong = next.findIndex((to, pad) => to !== null && to !== right[pad])
    if (wrong >= 0) return { say: 'He never did that one. I’d have remembered. I’ve taken it out.', work: { next: joined(next, wrong, null) } }
    let now = next
    for (const pad of pads.filter((one) => right[one] !== null && next[one] === null).slice(0, 2)) now = joined(now, pad, right[pad]!)
    return { say: 'I saw him do these two. He was showing off.', work: { next: now } }
  },
  Board: PondBoard,
}
