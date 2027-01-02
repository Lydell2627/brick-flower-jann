/*
 * The frog's way. Every lily pad leans towards the next one the frog landed on, however far
 * that was. It started on one pad, ended on another, and touched each of them exactly once.
 */

export interface PondPuzzle {
  size: number
  /** Which way each pad leans, from 0 (up) round by eighths of a turn; the last one doesn't. */
  leans: readonly (number | null)[]
  first: number
  last: number
}

/** Columns and rows moved for each eighth of a turn, clockwise from straight up. */
export const WAYS = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]] as const

/** Every pad that one leans towards, nearest first. */
export function ahead({ size, leans, first }: PondPuzzle, pad: number): number[] {
  const lean = leans[pad]
  if (lean === null || lean === undefined) return []
  const [dx, dy] = WAYS[lean]!
  const found: number[] = []
  for (let x = (pad % size) + dx, y = Math.floor(pad / size) + dy; x >= 0 && y >= 0 && x < size && y < size; x += dx, y += dy) {
    // Nothing ever jumped to where it all began.
    if (y * size + x !== first) found.push(y * size + x)
  }
  return found
}

/** The pads in order from the first, as far as the jumps go. `next` says where each leads. */
export function wayFrom(next: readonly (number | null)[], from: number): number[] {
  const way = [from]
  for (let pad = next[from]; pad !== null && pad !== undefined && !way.includes(pad); pad = next[pad]) way.push(pad)
  return way
}

export const isCrossed = (puzzle: PondPuzzle, next: readonly (number | null)[]) => {
  const way = wayFrom(next, puzzle.first)
  return way.length === puzzle.size ** 2 && way.at(-1) === puzzle.last && way.every((pad, i) => i === way.length - 1 || ahead(puzzle, pad).includes(way[i + 1]!))
}

/** Every way across, up to a limit, each as the pads in order. */
export function solvePond(puzzle: PondPuzzle, limit = 2): number[][] {
  const count = puzzle.size ** 2
  const onward = Array.from({ length: count }, (_, pad) => ahead(puzzle, pad))
  const leadsTo = Array.from({ length: count }, (_, pad) => onward.flatMap((pads, from) => (pads.includes(pad) ? [from] : [])))
  const found: number[][] = []
  const been = new Array<boolean>(count).fill(false)
  const way: number[] = []
  const jump = (pad: number) => {
    if (found.length >= limit) return
    been[pad] = true
    way.push(pad)
    if (way.length === count) {
      if (pad === puzzle.last) found.push([...way])
    } else if (pad !== puzzle.last) {
      // Give up as soon as some pad can no longer be reached from anywhere that is left.
      const lost = been.some((done, one) => !done && !leadsTo[one]!.some((from) => from === pad || !been[from]))
      if (!lost) for (const to of onward[pad]!) if (!been[to]) jump(to)
    }
    way.pop()
    been[pad] = false
  }
  jump(puzzle.first)
  return found
}
