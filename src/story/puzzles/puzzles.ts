import type { OrchardPuzzle } from './orchard'
import type { PathPuzzle } from './path'
import type { PondPuzzle } from './pond'
import type { ShadowPuzzle } from './shadows'
import type { SkyPuzzle } from './stars'
import type { WeavePuzzle } from './weave'

/* The puzzles themselves. Tests prove that each has exactly one answer. */

export const PATH: PathPuzzle = {
  size: 8,
  start: [1, 0],
  end: [2, 7],
  rows: [null, 3, null, 4, 5, null, 5, 6],
  columns: [5, 5, null, 8, null, 8, null, 6],
}

export const SHADOWS: ShadowPuzzle = {
  size: 6,
  morning: [2, 2, 4, 1, 4, 4],
  evening: [2, 4, 4, 1, 2, 4],
  stones: 17,
}

export const ORCHARD: OrchardPuzzle = {
  size: 5,
  top: [2, null, null, 3, null],
  bottom: [null, null, 2, null, null],
  left: [null, null, 3, null, null],
  right: [4, null, 3, 2, 4],
}

/** Which of the twenty-five lanterns are awake to begin with. */
export const LANTERNS = [...'0010000001000111100110001'].map((on) => on === '1')

/** The turn between one seed and the next that never lines up with itself: 360° over the golden ratio, squared. */
export const GOLDEN_ANGLE = 360 / ((1 + Math.sqrt(5)) / 2) ** 2
export const SPIRALS = [13, 21] as const

/** Which way each lily pad leans, in eighths of a turn from straight up. */
export const POND: PondPuzzle = {
  size: 5,
  leans: [2, 3, 5, 3, 6, 1, 1, 6, 4, 4, 2, 2, 5, 0, 4, 0, 2, 2, 5, 4, 2, 7, null, 7, 6],
  first: 0,
  last: 22,
}

const star = ([x, y, lines]: readonly [number, number, number]) => ({ x, y, lines })
export const SKY: SkyPuzzle = {
  size: 7,
  stars: (
    [
      [3, 4, 5], [6, 4, 5], [6, 0, 2], [0, 4, 5], [0, 6, 2], [0, 2, 3], [2, 6, 3], [3, 2, 3],
      [6, 6, 4], [4, 6, 4], [0, 0, 3], [4, 0, 3], [2, 0, 5], [2, 3, 1], [5, 2, 2],
    ] as const
  ).map(star),
}

/** A butterfly, if you can find it. Six of the rows have been eaten. */
export const WEAVE: WeavePuzzle = {
  rows: [[1, 1], null, [5, 5], null, null, [4, 4], null, [3, 1, 3], null, [3, 1, 3], null],
  columns: [[4], [2, 2, 3], [3, 1, 1, 2], [1, 8], [2, 3], [2, 3], [2, 3], [1, 8], [3, 1, 1, 2], [2, 2, 3], [4]],
}
