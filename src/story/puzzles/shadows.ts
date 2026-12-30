/*
 * The shadows. Towers of stones stand on a square. In the morning they throw one shadow,
 * in the afternoon another. Towers never touch, not even at a corner, and there are only
 * just enough stones.
 */

export interface ShadowPuzzle {
  size: number
  /** Height of the shadow on the morning wall, along the rows. */
  morning: readonly number[]
  /** Height of the shadow on the afternoon wall, along the columns. */
  evening: readonly number[]
  stones: number
}

export const shadowOfRows = (towers: readonly number[], size: number) =>
  Array.from({ length: size }, (_, row) => Math.max(...towers.slice(row * size, row * size + size)))
export const shadowOfColumns = (towers: readonly number[], size: number) =>
  Array.from({ length: size }, (_, column) => Math.max(...Array.from({ length: size }, (_, row) => towers[row * size + column]!)))

/** Cells of towers that stand too close to another. */
export function crowded(towers: readonly number[], size: number): Set<number> {
  const close = new Set<number>()
  towers.forEach((height, cell) => {
    if (!height) return
    towers.forEach((other, next) => {
      const near = Math.max(Math.abs(Math.floor(cell / size) - Math.floor(next / size)), Math.abs((cell % size) - (next % size))) === 1
      if (other && near) close.add(cell)
    })
  })
  return close
}

export function isShadow({ size, morning, evening, stones }: ShadowPuzzle, towers: readonly number[]): boolean {
  return (
    towers.reduce((sum, height) => sum + height, 0) === stones &&
    crowded(towers, size).size === 0 &&
    shadowOfRows(towers, size).every((height, i) => height === morning[i]) &&
    shadowOfColumns(towers, size).every((height, i) => height === evening[i])
  )
}

/** Every arrangement that works, up to a limit. */
export function solveShadows(puzzle: ShadowPuzzle, limit = 2): number[][] {
  const { size, morning, evening, stones } = puzzle
  const found: number[][] = []
  const towers = new Array<number>(size * size).fill(0)
  const build = (cell: number, left: number) => {
    if (found.length >= limit || left < 0) return
    if (cell === size * size) {
      if (isShadow(puzzle, towers)) found.push([...towers])
      return
    }
    const [row, column] = [Math.floor(cell / size), cell % size]
    // A finished row must already reach its shadow.
    if (column === 0 && row > 0 && Math.max(...towers.slice((row - 1) * size, row * size)) !== morning[row - 1]) return
    build(cell + 1, left)
    const beside =
      (column > 0 && towers[cell - 1]) ||
      (row > 0 && (towers[cell - size] || (column > 0 && towers[cell - size - 1]) || (column < size - 1 && towers[cell - size + 1])))
    if (beside) return
    for (let height = 1; height <= Math.min(morning[row]!, evening[column]!, left); height++) {
      towers[cell] = height
      build(cell + 1, left - height)
      towers[cell] = 0
    }
  }
  build(0, stones)
  return found
}
