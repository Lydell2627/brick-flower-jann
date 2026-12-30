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
  /** No steps at all: a picture of the end of each bag, from the front and from behind. */
  | 'photograph'

export type PuzzleName = 'path' | 'shadows' | 'orchard' | 'jars' | 'spiral' | 'lanterns' | 'letter'

export interface Answer {
  say: string
  reply: string
}

export type Beat =
  /** Pip says something. */
  | { pip: string }
  /** A line in the gardener's handwriting. */
  | { note: string }
  /** The story itself speaks. */
  | { tell: string; look?: 'stone' }
  /** She gets to choose what to say. */
  | { ask: readonly Answer[] }

export type Task =
  | { kind: 'scene'; id: string; beats: readonly Beat[] }
  | { kind: 'puzzle'; id: string; puzzle: PuzzleName; title: string; note: string }
  | { kind: 'build'; id: string; model: string; twist: Twist; call: string }

export interface Chapter {
  title: string
  epigraph: string
  tasks: readonly Task[]
}
