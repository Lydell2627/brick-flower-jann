/*
 * The path. Lay stones from the gate to the stump. Each step leads to exactly one next
 * step, and stones that are not one step apart never touch along a side. Numbers at the
 * edge count the stones in a row or column; some are missing.
 */

export interface PathPuzzle {
  size: number
  /** Cells as [row, column]. */
  start: readonly [number, number]
  end: readonly [number, number]
  rows: readonly (number | null)[]
  columns: readonly (number | null)[]
}

const SIDES = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const

/** Every way to lay the path, up to a limit. Paths are lists of cell numbers. */
export function solvePath({ size, start, end, rows, columns }: PathPuzzle, limit = 2): number[][] {
  const found: number[][] = []
  const laid = new Array<boolean>(size * size).fill(false)
  const inRow = new Array<number>(size).fill(0)
  const inColumn = new Array<number>(size).fill(0)
  const path: number[] = []
  const goal = end[0] * size + end[1]

  const walk = (row: number, column: number) => {
    if (found.length >= limit) return
    const cell = row * size + column
    const touching = SIDES.filter(([dr, dc]) => {
      const [r, c] = [row + dr, column + dc]
      return r >= 0 && c >= 0 && r < size && c < size && laid[r * size + c]
    }).length
    if (touching > (path.length === 0 ? 0 : 1)) return
    if (rows[row] !== null && inRow[row]! + 1 > rows[row]!) return
    if (columns[column] !== null && inColumn[column]! + 1 > columns[column]!) return
    laid[cell] = true
    inRow[row]!++
    inColumn[column]!++
    path.push(cell)
    if (cell === goal) {
      const fits = rows.every((n, i) => n === null || n === inRow[i]) && columns.every((n, i) => n === null || n === inColumn[i])
      if (fits) found.push([...path])
    } else {
      for (const [dr, dc] of SIDES) {
        const [r, c] = [row + dr, column + dc]
        if (r >= 0 && c >= 0 && r < size && c < size && !laid[r * size + c]) walk(r, c)
      }
    }
    path.pop()
    laid[cell] = false
    inRow[row]!--
    inColumn[column]!--
  }
  walk(...start)
  return found
}

/** Whether a set of stones is a finished path. */
export function isPath(puzzle: PathPuzzle, stones: ReadonlySet<number>): boolean {
  const { size, start, end, rows, columns } = puzzle
  const first = start[0] * size + start[1]
  const last = end[0] * size + end[1]
  if (!stones.has(first) || !stones.has(last)) return false
  const beside = (cell: number) =>
    SIDES.map(([dr, dc]) => [Math.floor(cell / size) + dr, (cell % size) + dc] as const)
      .filter(([r, c]) => r >= 0 && c >= 0 && r < size && c < size)
      .map(([r, c]) => r * size + c)
      .filter((next) => stones.has(next))
  for (const cell of stones) if (beside(cell).length !== (cell === first || cell === last ? 1 : 2)) return false
  const reached = new Set([first])
  for (const cell of reached) for (const next of beside(cell)) reached.add(next)
  if (reached.size !== stones.size) return false
  const count = (test: (cell: number) => boolean) => [...stones].filter(test).length
  return (
    rows.every((n, i) => n === null || n === count((cell) => Math.floor(cell / size) === i)) &&
    columns.every((n, i) => n === null || n === count((cell) => cell % size === i))
  )
}
