/*
 * The woven page. The numbers beside each row and above each column say how long the runs of
 * dark squares are, in order, with at least one light square between them. Some of the
 * numbers are missing altogether.
 */

export interface WeavePuzzle {
  /** Null where nobody can read the numbers any more. */
  rows: readonly (readonly number[] | null)[]
  columns: readonly (readonly number[] | null)[]
}

/** The lengths of the runs of dark squares in a line. */
export function runsIn(line: readonly boolean[]): number[] {
  const runs: number[] = []
  line.forEach((dark, i) => {
    if (!dark) return
    if (line[i - 1]) runs[runs.length - 1]!++
    else runs.push(1)
  })
  return runs
}

export const rowIn = <T>(cells: readonly T[], width: number, row: number) => cells.slice(row * width, row * width + width)
export const columnIn = <T>(cells: readonly T[], width: number, column: number) => cells.filter((_, i) => i % width === column)

const same = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((n, i) => n === b[i])

/** Whether each line that still has its numbers agrees with them. */
export function agreement({ rows, columns }: WeavePuzzle, dark: readonly boolean[]) {
  const width = columns.length
  return {
    rows: rows.map((clue, i) => clue === null || same(runsIn(rowIn(dark, width, i)), clue)),
    columns: columns.map((clue, i) => clue === null || same(runsIn(columnIn(dark, width, i)), clue)),
  }
}

/** Every line of this length with these runs, or any line at all if the runs are unknown. */
function linesFor(clue: readonly number[] | null, length: number): boolean[][] {
  if (clue === null) return Array.from({ length: 2 ** length }, (_, bits) => Array.from({ length }, (__, i) => ((bits >> i) & 1) === 1))
  const made: boolean[][] = []
  const place = (run: number, from: number, line: boolean[]) => {
    if (run === clue.length) return void made.push(line)
    const rest = clue.slice(run + 1).reduce((sum, n) => sum + n + 1, 0)
    for (let at = from; at + clue[run]! + rest <= length; at++) {
      place(run + 1, at + clue[run]! + 1, line.map((dark, i) => dark || (i >= at && i < at + clue[run]!)))
    }
  }
  place(0, 0, new Array<boolean>(length).fill(false))
  return made
}

/** Every picture that fits, up to a limit. */
export function solveWeave({ rows, columns }: WeavePuzzle, limit = 2): boolean[][] {
  const width = columns.length
  const found: boolean[][] = []
  type Known = readonly (boolean | null)[]
  /** Crosses out lines that no longer fit, until nothing more can be learned. */
  const settle = (known: (boolean | null)[], choices: { row: boolean[][][]; column: boolean[][][] }): boolean => {
    for (let changed = true; changed; ) {
      changed = false
      for (const side of ['row', 'column'] as const) {
        const count = side === 'row' ? rows.length : width
        const length = side === 'row' ? width : rows.length
        for (let i = 0; i < count; i++) {
          const cell = (j: number) => (side === 'row' ? i * width + j : j * width + i)
          const fit = choices[side][i]!.filter((line) => line.every((dark, j) => known[cell(j)] === null || known[cell(j)] === dark))
          if (fit.length === 0) return false
          choices[side][i] = fit
          for (let j = 0; j < length; j++) {
            if (known[cell(j)] !== null || fit.some((line) => line[j] !== fit[0]![j])) continue
            known[cell(j)] = fit[0]![j]!
            changed = true
          }
        }
      }
    }
    return true
  }
  const search = (known: Known, choices: { row: boolean[][][]; column: boolean[][][] }) => {
    if (found.length >= limit) return
    const now = [...known]
    const left = { row: [...choices.row], column: [...choices.column] }
    if (!settle(now, left)) return
    const open = now.indexOf(null)
    if (open < 0) return void found.push(now as boolean[])
    for (const guess of [true, false]) search(now.map((dark, i) => (i === open ? guess : dark)), left)
  }
  search(new Array(rows.length * width).fill(null), {
    row: rows.map((clue) => linesFor(clue, width)),
    column: columns.map((clue) => linesFor(clue, rows.length)),
  })
  return found
}
