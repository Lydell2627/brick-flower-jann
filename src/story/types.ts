import type { Line } from './line'

/** How the journal shows a build. Each hides something the page before still gave away. */
export type Twist =
  /** Open places glow. Only for the very first build. */
  | 'guided'
  /** Numbered drawings, but no glowing places. */
  | 'clear'
  /** The numbers have gone too. */
  | 'faded'
  /** Faded, and drawn back to front. */
  | 'mirrored'
  /** Faded, in ink that vanishes in daylight. */
  | 'glimpse'
  /** No drawings: photographs of the real thing after each step, and any order within a bag. */
  | 'photograph'

export type PuzzleName = 'path' | 'shadows' | 'orchard' | 'jars' | 'spiral' | 'lanterns' | 'pond' | 'stars' | 'butterflies' | 'letter'

export interface Answer {
  say: string
  reply: Line
}

export type Beat =
  /** The guide says something. */
  | { pip: Line }
  /** A line in the gardener's handwriting. */
  | { note: string }
  /** The story itself speaks. */
  | { tell: string; look?: 'stone' }
  /** The player gets to choose what to say. */
  | { ask: readonly Answer[] }

export type Task =
  | {
      kind: 'scene'
      id: string
      beats: readonly Beat[]
      /** The task it leads up to. Once that is done there is no point in it any more. */
      opens?: string
    }
  | { kind: 'puzzle'; id: string; puzzle: PuzzleName; title: string; note: string }
  | { kind: 'build'; id: string; model: string; twist: Twist; call: string }

/** What time it is in the garden: grey until the sundial, then a day, an evening, a night and a last bright morning. */
export type Hour = 'grey' | 'golden' | 'dusk' | 'night' | 'dawn'

export interface Chapter {
  title: string
  epigraph: string
  /** What time it is in the garden meanwhile. Daytime unless it says otherwise. */
  hour?: Hour
  tasks: readonly Task[]
}
