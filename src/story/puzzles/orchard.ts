/*
 * The orchard. Every row and column has one tree of each height. A number at the edge is
 * how many trees can be seen from there, when taller ones hide those behind.
 */

export interface OrchardPuzzle {
  size: number
  /** Trees seen looking down from the top, left to right; and so on for the other sides. */
  top: readonly (number | null)[]
  bottom: readonly (number | null)[]
  left: readonly (number | null)[]
  right: readonly (number | null)[]
}

export function seen(heights: readonly number[]): number {
  let tallest = 0
  return heights.filter((height) => height > tallest && (tallest = height)).length
}

const lines = (size: number) => Array.from({ length: size }, (_, i) => i)
export const rowOf = (trees: readonly number[], size: number, row: number) => trees.slice(row * size, row * size + size)
export const columnOf = (trees: readonly number[], size: number, column: number) =>
  lines(size).map((row) => trees[row * size + column]!)

/** Rows and columns whose numbers are wrong, once they are full. */
export function wrongViews(puzzle: OrchardPuzzle, trees: readonly number[]): string[] {
  const { size, top, bottom, left, right } = puzzle
  const wrong: string[] = []
  const check = (name: string, line: number[], clue: number | null | undefined) => {
    if (clue && !line.includes(0) && seen(line) !== clue) wrong.push(name)
  }
  for (const i of lines(size)) {
    check(`top ${i}`, columnOf(trees, size, i), top[i])
    check(`bottom ${i}`, columnOf(trees, size, i).reverse(), bottom[i])
    check(`left ${i}`, rowOf(trees, size, i), left[i])
    check(`right ${i}`, rowOf(trees, size, i).reverse(), right[i])
  }
  return wrong
}

/** Cells whose height appears twice in a row or column. */
export function repeats(size: number, trees: readonly number[]): Set<number> {
  const clash = new Set<number>()
  trees.forEach((height, cell) => {
    if (!height) return
    trees.forEach((other, next) => {
      const sameLine = Math.floor(cell / size) === Math.floor(next / size) || cell % size === next % size
      if (next !== cell && other === height && sameLine) clash.add(cell)
    })
  })
  return clash
}

export const isOrchard = (puzzle: OrchardPuzzle, trees: readonly number[]) =>
  !trees.includes(0) && repeats(puzzle.size, trees).size === 0 && wrongViews(puzzle, trees).length === 0

/** Every planting that fits, up to a limit. */
export function solveOrchard(puzzle: OrchardPuzzle, limit = 2): number[][] {
  const { size, left, right, top, bottom } = puzzle
  const found: number[][] = []
  const trees = new Array<number>(size * size).fill(0)
  const fits = (line: number[], from: number | null | undefined, back: number | null | undefined) =>
    (!from || seen(line) === from) && (!back || seen([...line].reverse()) === back)
  const plant = (cell: number) => {
    if (found.length >= limit) return
    if (cell === size * size) {
      found.push([...trees])
      return
    }
    const [row, column] = [Math.floor(cell / size), cell % size]
    for (let height = 1; height <= size; height++) {
      let used = false
      for (let i = 0; i < column; i++) used ||= trees[row * size + i] === height
      for (let i = 0; i < row; i++) used ||= trees[i * size + column] === height
      if (used) continue
      trees[cell] = height
      const rowDone = column < size - 1 || fits(rowOf(trees, size, row), left[row], right[row])
      const columnDone = row < size - 1 || fits(columnOf(trees, size, column), top[column], bottom[column])
      if (rowDone && columnDone) plant(cell + 1)
      trees[cell] = 0
    }
  }
  plant(0)
  return found
}
