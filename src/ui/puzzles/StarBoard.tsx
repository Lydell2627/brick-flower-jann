import { useRef, useState, type PointerEvent } from 'react'
import { play } from '../../audio/sounds'
import { SKY } from '../../story/puzzles/puzzles'
import { countsOf, crosses, isJoined, isSky, MOST, pairsIn, solveSky } from '../../story/puzzles/stars'
import type { BoardProps, PuzzleKind } from './kind'

interface Work {
  /** How many threads there are between each pair of neighbours. */
  lines: readonly number[]
}

const PAIRS = pairsIn(SKY)
const NONE: Work = { lines: PAIRS.map(() => 0) }
/** Real stars don't stand in rows. A little off, they look like a sky, and can still be read as a grid. */
const nudged = SKY.stars.map(({ x, y }, i) => [x + Math.sin(i * 5.1) * 0.09, y + Math.cos(i * 3.7) * 0.09] as const)
const DUST = Array.from({ length: 70 }, (_, i) => ({
  cx: ((Math.sin(i * 12.99) * 43758.5) % 1) * 3.9 + 3,
  cy: ((Math.sin(i * 78.23) * 43758.5) % 1) * 3.9 + 3,
  r: 0.012 + (i % 5) * 0.006,
}))

let answer: number[] | undefined
const solution = () => (answer ??= solveSky(SKY, 1)[0]!)
const between = (a: number, b: number) => PAIRS.findIndex((pair) => (pair.a === a && pair.b === b) || (pair.a === b && pair.b === a))

function StarBoard({ work, set, solved }: BoardProps<Work>) {
  const { lines } = work
  const [chosen, setChosen] = useState<number | null>(null)
  const [tangled, setTangled] = useState(false)
  const drag = useRef<{ star: number; x: number; y: number; done: boolean } | null>(null)
  const counts = countsOf(SKY, PAIRS, lines)
  const met = SKY.stars.every(({ lines: wanted }, i) => counts[i] === wanted)

  const tie = (i: number) => {
    if (solved || i < 0) return
    const more = (lines[i]! + 1) % (MOST + 1)
    if (more === 1 && PAIRS.some((pair, j) => lines[j] && crosses(SKY, PAIRS[i]!, pair))) {
      play('refuse')
      return setTangled(true)
    }
    setTangled(false)
    play(more === 0 ? 'lift' : 'star')
    set({ lines: lines.map((n, j) => (j === i ? more : n)) })
  }
  const tap = (star: number) => {
    if (solved) return
    if (chosen !== null && chosen !== star) {
      const pair = between(chosen, star)
      if (pair >= 0) {
        setChosen(null)
        return tie(pair)
      }
    }
    play('tick')
    setChosen(star === chosen ? null : star)
  }
  /** The nearest star in the direction of a stroke. */
  const towards = (star: number, dx: number, dy: number) => {
    const { x, y } = SKY.stars[star]!
    const flat = Math.abs(dx) > Math.abs(dy)
    return PAIRS.findIndex(({ a, b }) => {
      if (a !== star && b !== star) return false
      const other = SKY.stars[a === star ? b : a]!
      return flat ? other.y === y && Math.sign(other.x - x) === Math.sign(dx) : other.x === x && Math.sign(other.y - y) === Math.sign(dy)
    })
  }
  const move = ({ clientX, clientY }: PointerEvent) => {
    const from = drag.current
    if (!from || from.done || Math.hypot(clientX - from.x, clientY - from.y) < 22) return
    from.done = true
    setChosen(null)
    tie(towards(from.star, clientX - from.x, clientY - from.y))
  }
  const near = chosen === null ? [] : PAIRS.flatMap(({ a, b }) => (a === chosen ? [b] : b === chosen ? [a] : []))

  return (
    <div className="star-puzzle">
      <svg
        viewBox="-0.62 -0.62 7.24 7.24"
        className="star-board"
        data-solved={solved}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        {DUST.map((speck, i) => (
          <circle key={i} className="dust" {...speck} style={{ animationDelay: `${(i % 9) * -0.7}s` }} />
        ))}
        {PAIRS.map(({ a, b }, i) => {
          const [[x1, y1], [x2, y2]] = [nudged[a]!, nudged[b]!]
          const long = Math.hypot(x2 - x1, y2 - y1)
          const [dx, dy] = [(x2 - x1) / long, (y2 - y1) / long]
          const count = lines[i]!
          return (
            <g key={i} className="thread" data-count={count} onClick={() => count > 0 && tie(i)}>
              {(count === 2 ? [-0.075, 0.075] : count === 1 ? [0] : []).map((off) => (
                <line key={off} x1={x1 + dx * 0.3 - dy * off} y1={y1 + dy * 0.3 + dx * off} x2={x2 - dx * 0.3 - dy * off} y2={y2 - dy * 0.3 + dx * off} style={{ animationDelay: `${i * 70}ms` }} />
              ))}
              {count > 0 && <line className="reach" x1={x1 + dx * 0.4} y1={y1 + dy * 0.4} x2={x2 - dx * 0.4} y2={y2 - dy * 0.4} />}
            </g>
          )
        })}
        {SKY.stars.map(({ lines: wanted }, i) => {
          const [x, y] = nudged[i]!
          const state = counts[i]! > wanted ? 'over' : counts[i] === wanted ? 'met' : ''
          return (
            <g
              key={i}
              className="star"
              transform={`translate(${x} ${y})`}
              role="button"
              tabIndex={0}
              aria-label={`Star with ${wanted} threads, ${counts[i]} tied`}
              data-state={state}
              data-chosen={chosen === i}
              data-near={near.includes(i)}
              onPointerDown={({ clientX, clientY, currentTarget, pointerId }) => {
                drag.current = { star: i, x: clientX, y: clientY, done: false }
                currentTarget.releasePointerCapture?.(pointerId)
              }}
              onClick={() => !drag.current?.done && tap(i)}
              onKeyDown={({ key }) => (key === 'Enter' || key === ' ') && tap(i)}
            >
              <circle className="glow" r="0.48" />
              <path d="M0-.36.09-.1.36 0 .09.1 0 .36-.09.1-.36 0-.09-.1Z" />
              <circle className="disc" r="0.25" />
              <text y="0.105" textAnchor="middle">
                {wanted}
              </text>
            </g>
          )
        })}
      </svg>
      <p className="quiet" role="status">
        {solved
          ? 'Pull on any one of them, and the whole sky moves'
          : tangled
            ? 'Those two would cross, and threads never do'
            : met && !isJoined(SKY, PAIRS, lines)
              ? 'Every number is right. But part of the sky isn’t tied to the rest'
              : `${counts.filter((count, i) => count === SKY.stars[i]!.lines).length} of ${SKY.stars.length} stars have all their threads`}
      </p>
    </div>
  )
}

const HINTS = [
  'Count what a star could have at most: two to each neighbour. If it wants nearly all of that, most of them are certain already.',
  'A group of stars that’s finished but cut off from the rest can’t be right. That rules out more than you’d think.',
]

export const starPuzzle: PuzzleKind<Work> = {
  start: NONE,
  how: 'Tap two stars, or draw from one to the next. Again for two threads, and again for none.',
  clue: 'Start with the stars that want the most',
  isSolved: ({ lines }) => isSky(SKY, PAIRS, lines),
  hint: ({ lines }, asked) => {
    if (asked < HINTS.length) return { say: HINTS[asked]! }
    const right = solution()
    const wrong = lines.findIndex((n, i) => n > right[i]!)
    if (wrong >= 0) return { say: 'There’s one thread too many. I’ve bitten through it.', work: { lines: lines.map((n, i) => (i === wrong ? right[i]! : n)) } }
    const missing = right.flatMap((n, i) => (lines[i]! < n ? [i] : [])).slice(0, 2)
    return { say: 'I know these two. They’ve always been close.', work: { lines: lines.map((n, i) => (missing.includes(i) ? right[i]! : n)) } }
  },
  Board: StarBoard,
}
