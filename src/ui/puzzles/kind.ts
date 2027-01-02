import type { FC } from 'react'

export interface BoardProps<Work> {
  work: Work
  set: (work: Work) => void
  /** Counts against the hearts, like a hint: for a wrong answer that had to be a decision. */
  slip: () => void
  solved: boolean
}

/** One kind of puzzle. `Work` is what is saved half-way through. */
export interface PuzzleKind<Work = unknown> {
  start: Work
  /** How to work it with a finger, in one line. */
  how: string
  /** A small clue that is there for everybody, and costs nothing. */
  clue?: string
  isSolved: (work: Work) => boolean
  /** A bit of help: something to say, and sometimes something already done. */
  hint: (work: Work, asked: number) => { say: string; work?: Work }
  Board: FC<BoardProps<Work>>
}
