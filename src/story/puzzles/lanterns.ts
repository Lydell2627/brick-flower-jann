/* The lanterns. Touching one wakes or quiets it and each of its neighbours. */

export const LANTERN_SIZE = 5

export function touched(lit: readonly boolean[], cell: number, size = LANTERN_SIZE): boolean[] {
  const [row, column] = [Math.floor(cell / size), cell % size]
  return lit.map((on, i) => {
    const away = Math.abs(Math.floor(i / size) - row) + Math.abs((i % size) - column)
    return away <= 1 ? !on : on
  })
}

/** The fewest touches that light every lantern, or null if nothing will. */
export function solveLanterns(lit: readonly boolean[], size = LANTERN_SIZE): number[] | null {
  let best: number[] | null = null
  // Choosing the first row settles every row after it.
  for (let first = 0; first < 2 ** size; first++) {
    let now = [...lit]
    const touches: number[] = []
    const touch = (cell: number) => {
      now = touched(now, cell, size)
      touches.push(cell)
    }
    for (let i = 0; i < size; i++) if (first & (1 << i)) touch(i)
    for (let cell = size; cell < size * size; cell++) if (!now[cell - size]) touch(cell)
    if (now.every(Boolean) && (!best || touches.length < best.length)) best = touches
  }
  return best
}
