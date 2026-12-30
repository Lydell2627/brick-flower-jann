import { useEffect, useState } from 'react'
import { isOrchard, repeats, solveOrchard, wrongViews } from '../../story/puzzles/orchard'
import { ORCHARD } from '../../story/puzzles/puzzles'
import type { BoardProps, PuzzleKind } from './kind'

interface Work {
  trees: readonly number[]
  /** Heights pencilled into each square. */
  notes: readonly (readonly number[])[]
}

const { size } = ORCHARD
const HEIGHTS = Array.from({ length: size }, (_, i) => i + 1)
const lines = HEIGHTS.map((height) => height - 1)

let answer: number[] | undefined
const solution = () => (answer ??= solveOrchard(ORCHARD, 1)[0]!)

function Tree({ height }: { height: number }) {
  return (
    <svg viewBox="0 0 40 60" className="tree" style={{ height: `${34 + height * 13}%` }} aria-hidden="true">
      <path d="M18 60h4V46h-4z" fill="#7a5233" />
      <path d="M20 2c10 0 15 11 15 23S29 48 20 48 5 37 5 25 10 2 20 2Z" />
    </svg>
  )
}

function OrchardBoard({ work, set, solved }: BoardProps<Work>) {
  const [cell, setCell] = useState(12)
  const [pencil, setPencil] = useState(false)
  const { trees, notes } = work
  const twice = repeats(size, trees)
  const wrong = new Set(wrongViews(ORCHARD, trees))

  const plant = (height: number) => {
    if (solved) return
    if (pencil && height > 0 && !trees[cell]) {
      const mine = notes[cell]!
      const next = mine.includes(height) ? mine.filter((n) => n !== height) : [...mine, height].sort()
      return set({ ...work, notes: notes.map((old, i) => (i === cell ? next : old)) })
    }
    const next = trees[cell] === height ? 0 : height
    // Planting a tree rubs its height out of the notes along both lines.
    const inLine = (i: number) => Math.floor(i / size) === Math.floor(cell / size) || i % size === cell % size
    set({
      trees: trees.map((old, i) => (i === cell ? next : old)),
      notes: next ? notes.map((old, i) => (inLine(i) ? old.filter((n) => n !== next) : old)) : notes,
    })
  }

  useEffect(() => {
    const press = ({ key, metaKey, ctrlKey }: KeyboardEvent) => {
      // Cmd and a number changes tabs.
      if (metaKey || ctrlKey) return
      const height = Number(key)
      if (height >= 1 && height <= size) plant(height)
      if (key === 'Backspace' || key === 'Delete' || key === '0') plant(0)
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -size, ArrowDown: size }[key]
      if (step) setCell((now) => (now + step + size * size) % (size * size))
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  })

  const clue = (side: 'top' | 'bottom' | 'left' | 'right', i: number) => (
    <b key={`${side} ${i}`} className="clue" data-side={side} data-state={wrong.has(`${side} ${i}`) ? 'over' : ''}>
      {ORCHARD[side][i]}
    </b>
  )
  return (
    <div className="orchard-puzzle">
      <div className="orchard-board" data-solved={solved}>
        <span />
        {lines.map((i) => clue('top', i))}
        <span />
        {lines.map((row) => [
          clue('left', row),
          ...lines.map((column) => {
            const i = row * size + column
            const height = trees[i]!
            return (
              <button
                key={i}
                type="button"
                className="plot"
                data-chosen={i === cell && !solved}
                data-twice={twice.has(i)}
                aria-label={`Row ${row + 1}, column ${column + 1}: ${height || 'empty'}`}
                onClick={() => setCell(i)}
              >
                {height > 0 ? (
                  <>
                    <Tree height={height} />
                    <b>{height}</b>
                  </>
                ) : (
                  <span className="notes">{HEIGHTS.map((n) => <i key={n}>{notes[i]!.includes(n) ? n : ''}</i>)}</span>
                )}
              </button>
            )
          }),
          clue('right', row),
        ])}
        <span />
        {lines.map((i) => clue('bottom', i))}
        <span />
      </div>
      <div className="palette">
        {HEIGHTS.map((height) => (
          <button key={height} type="button" className="pick" onClick={() => plant(height)} aria-label={`Height ${height}`}>
            {height}
          </button>
        ))}
        <button type="button" className="pick wide" aria-pressed={pencil} onClick={() => setPencil(!pencil)}>
          Pencil
        </button>
      </div>
    </div>
  )
}

export const orchard: PuzzleKind<Work> = {
  start: { trees: Array.from({ length: size * size }, () => 0), notes: Array.from({ length: size * size }, () => []) },
  how: 'Choose a square, then a height. Pencil keeps notes.',
  isSolved: ({ trees }) => isOrchard(ORCHARD, trees),
  hint: ({ trees, notes }, asked) => {
    const right = solution()
    const wrong = trees.findIndex((height, i) => height > 0 && height !== right[i])
    const put = (cell: number) => ({ notes, trees: trees.map((height, i) => (i === cell ? right[i]! : height)) })
    if (wrong >= 0) return { say: 'That one’s been standing in the wrong place. I’ve swapped it.', work: put(wrong) }
    if (asked === 0) return { say: 'Start where somebody sees four. From there, the tall ones can’t be near the front.' }
    // The square with most neighbours already planted gives away the least.
    return { say: 'I had a nest in this one. I’d know it anywhere.', work: put(trees.findIndex((height) => height === 0)) }
  },
  Board: OrchardBoard,
}
