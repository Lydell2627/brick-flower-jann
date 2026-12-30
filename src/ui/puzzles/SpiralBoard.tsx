import { useMemo } from 'react'
import { play } from '../../audio/sounds'
import { GOLDEN_ANGLE, SPIRALS } from '../../story/puzzles/puzzles'
import type { BoardProps, PuzzleKind } from './kind'

interface Work {
  angle: number
  /** Seeds coloured in while counting. */
  marked: readonly number[]
  one: number
  other: number
}

const SEEDS = 62
const [LEAST, MOST] = [100, 170]
/** Close enough that no better angle is near. */
const NEAR = 0.21
const isGolden = (angle: number) => Math.abs(angle - GOLDEN_ANGLE) < NEAR

const seedsAt = (angle: number) =>
  Array.from({ length: SEEDS }, (_, i) => {
    const out = Math.sqrt(i + 0.5)
    const turn = (i * angle * Math.PI) / 180
    return [Math.cos(turn) * out, Math.sin(turn) * out] as const
  })

/** Smallest gap between any two seeds: the more even the packing, the bigger it is. */
function roomFor(seeds: readonly (readonly [number, number])[]): number {
  let least = Infinity
  seeds.forEach(([x, y], i) => {
    for (let j = 0; j < i; j++) least = Math.min(least, Math.hypot(x - seeds[j]![0], y - seeds[j]![1]))
  })
  return least
}
const BEST = roomFor(seedsAt(GOLDEN_ANGLE))

interface CounterProps {
  value: number
  name: string
  onChange: (n: number) => void
}

function Counter({ value, name, onChange }: CounterProps) {
  return (
    <div className="counter">
      <span>{name}</span>
      <button type="button" className="pick" aria-label={`Fewer, ${name}`} onClick={() => onChange(Math.max(0, value - 1))}>
        −
      </button>
      <output>{value}</output>
      <button type="button" className="pick" aria-label={`More, ${name}`} onClick={() => onChange(Math.min(60, value + 1))}>
        +
      </button>
    </div>
  )
}

function SpiralBoard({ work, set, solved }: BoardProps<Work>) {
  const { angle, marked, one, other } = work
  const golden = isGolden(angle)
  const seeds = useMemo(() => seedsAt(golden ? GOLDEN_ANGLE : angle), [angle, golden])
  const room = useMemo(() => Math.min(1, roomFor(seeds) / BEST), [seeds])
  const turnTo = (to: number) => {
    const next = Math.round(Math.min(MOST, Math.max(LEAST, to)) * 10) / 10
    if (golden || next === angle) return
    if (isGolden(next)) play('step')
    set({ ...work, angle: next })
  }
  const mark = (seed: number) =>
    golden && !solved && set({ ...work, marked: marked.includes(seed) ? marked.filter((n) => n !== seed) : [...marked, seed] })

  return (
    <div className="spiral-puzzle">
      <svg viewBox="-8.7 -8.7 17.4 17.4" className="seed-head" data-golden={golden} data-solved={solved}>
        <circle r="8.5" />
        {seeds.map(([x, y], i) => (
          <circle
            key={i}
            className="seed"
            cx={x}
            cy={y}
            r={golden ? 0.66 : 0.6}
            data-marked={marked.includes(i)}
            style={{ animationDelay: `${i * 12}ms` }}
            onClick={() => mark(i)}
          />
        ))}
      </svg>
      {golden ? (
        <>
          <p className="quiet">
            There. Now count the spirals at the edge: so many curl one way, so many the other. Tap seeds to colour them in.
          </p>
          {!solved && (
            <div className="counters">
              <Counter name="One way" value={one} onChange={(n) => set({ ...work, one: n })} />
              <Counter name="The other" value={other} onChange={(n) => set({ ...work, other: n })} />
              {marked.length > 0 && (
                <button type="button" className="text-button" onClick={() => set({ ...work, marked: [] })}>
                  Clear the colours
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="dial">
            <button type="button" className="pick" aria-label="A little less" onClick={() => turnTo(angle - 0.1)}>
              −
            </button>
            <input
              type="range"
              aria-label="Turn between seeds, in degrees"
              min={LEAST}
              max={MOST}
              step={0.5}
              value={angle}
              onChange={(event) => turnTo(event.currentTarget.valueAsNumber)}
            />
            <button type="button" className="pick" aria-label="A little more" onClick={() => turnTo(angle + 0.1)}>
              +
            </button>
          </div>
          <p className="turn">
            <b>{angle.toFixed(1)}°</b> each time
          </p>
          <p className="earth">
            Ground well used
            <span>
              <i style={{ width: `${room ** 1.6 * 100}%` }} />
            </span>
          </p>
        </>
      )}
    </div>
  )
}

const pair = [...SPIRALS].sort((a, b) => a - b).join()

export const spiral: PuzzleKind<Work> = {
  start: { angle: 120, marked: [], one: 0, other: 0 },
  how: 'Drag the dial, then use − and + for a hair’s breadth.',
  isSolved: ({ angle, one, other }) => isGolden(angle) && [one, other].sort((a, b) => a - b).join() === pair,
  hint: (work, asked) => {
    if (!isGolden(work.angle)) {
      if (asked === 0) return { say: 'At a third of a turn you get three rows. At two fifths, five. You want a turn that isn’t a tidy fraction of anything.' }
      return { say: 'A bit past a hundred and thirty-seven, I think. The gardener always muttered “and a half”.' }
    }
    // Colours in one whole spiral, so she can see what counts as one.
    const [few] = SPIRALS
    return {
      say: 'Look: this is one spiral. Every seed is thirteen after the last. Now find how many there are like it.',
      work: { ...work, marked: Array.from({ length: SEEDS }, (_, i) => i).filter((i) => i % few === 8) },
    }
  },
  Board: SpiralBoard,
}
