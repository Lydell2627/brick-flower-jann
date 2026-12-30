import type { OrchardPuzzle } from './orchard'
import type { PathPuzzle } from './path'
import type { ShadowPuzzle } from './shadows'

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
