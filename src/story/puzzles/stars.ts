/*
 * Joining up the stars. Each star says how many lines belong to it. Lines run straight to the
 * next star along or down, at most two between the same pair, and never cross. When all of
 * them are right, every star can be reached from every other.
 */

export interface Star {
  x: number
  y: number
  lines: number
}
export interface SkyPuzzle {
  size: number
  stars: readonly Star[]
}

/** Two stars with nothing between them. */
export interface Pair {
  a: number
  b: number
}

export const MOST = 2

/** Every pair of neighbours, each once: to the right and downwards. */
export function pairsIn({ stars }: SkyPuzzle): Pair[] {
  const pairs: Pair[] = []
  stars.forEach((star, a) => {
    for (const [along, across] of [['x', 'y'], ['y', 'x']] as const) {
      let best = -1
      stars.forEach((other, b) => {
        if (other[across] === star[across] && other[along] > star[along] && (best < 0 || other[along] < stars[best]![along])) best = b
      })
      if (best >= 0) pairs.push({ a, b: best })
    }
  })
  return pairs
}

/** Whether lines between two pairs would cross each other. */
export function crosses({ stars }: SkyPuzzle, one: Pair, other: Pair): boolean {
  const flat = (pair: Pair) => stars[pair.a]!.y === stars[pair.b]!.y
  if (flat(one) === flat(other)) return false
  const [h, v] = flat(one) ? [one, other] : [other, one]
  const [x1, x2, y] = [stars[h.a]!.x, stars[h.b]!.x, stars[h.a]!.y]
  const [y1, y2, x] = [stars[v.a]!.y, stars[v.b]!.y, stars[v.a]!.x]
  return x > x1 && x < x2 && y > y1 && y < y2
}

/** How many lines each star has, given how many there are between each pair. */
export function countsOf(puzzle: SkyPuzzle, pairs: readonly Pair[], lines: readonly number[]): number[] {
  const counts = puzzle.stars.map(() => 0)
  pairs.forEach(({ a, b }, i) => {
    counts[a]! += lines[i] ?? 0
    counts[b]! += lines[i] ?? 0
  })
  return counts
}

/** Whether every star hangs together with every other. */
export function isJoined(puzzle: SkyPuzzle, pairs: readonly Pair[], lines: readonly number[]): boolean {
  const reached = new Set([0])
  for (const star of reached) {
    pairs.forEach(({ a, b }, i) => {
      if (!lines[i]) return
      if (a === star) reached.add(b)
      if (b === star) reached.add(a)
    })
  }
  return reached.size === puzzle.stars.length
}

export function isSky(puzzle: SkyPuzzle, pairs: readonly Pair[], lines: readonly number[]): boolean {
  const counts = countsOf(puzzle, pairs, lines)
  if (!puzzle.stars.every(({ lines: wanted }, i) => counts[i] === wanted)) return false
  if (pairs.some((one, i) => lines[i] && pairs.some((other, j) => j > i && lines[j] && crosses(puzzle, one, other)))) return false
  return isJoined(puzzle, pairs, lines)
}

/** Every way to join them, up to a limit: how many lines each pair gets. */
export function solveSky(puzzle: SkyPuzzle, limit = 2): number[][] {
  const pairs = pairsIn(puzzle)
  const inTheWay = pairs.map((one, i) => pairs.flatMap((other, j) => (j < i && crosses(puzzle, one, other) ? [j] : [])))
  // What a star can still get from the pairs that haven't been decided yet.
  const later = pairs.map((_, i) => puzzle.stars.map((__, star) => pairs.slice(i).filter(({ a, b }) => a === star || b === star).length * MOST))
  const left = puzzle.stars.map(({ lines }) => lines)
  const lines = new Array<number>(pairs.length).fill(0)
  const found: number[][] = []
  const decide = (i: number) => {
    if (found.length >= limit) return
    if (i === pairs.length) {
      if (left.every((n) => n === 0) && isJoined(puzzle, pairs, lines)) found.push([...lines])
      return
    }
    if (left.some((n, star) => n > later[i]![star]!)) return
    const { a, b } = pairs[i]!
    const most = inTheWay[i]!.some((j) => lines[j]) ? 0 : Math.min(MOST, left[a]!, left[b]!)
    for (let n = most; n >= 0; n--) {
      lines[i] = n
      left[a]! -= n
      left[b]! -= n
      decide(i + 1)
      left[a]! += n
      left[b]! += n
    }
    lines[i] = 0
  }
  decide(0)
  return found
}
