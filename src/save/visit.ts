import type { Personal } from '../story/personal'
import type { Garden } from './garden'

/** Someone in the garden right now, and what they are busy with. */
export interface Company {
  id: string
  name: string
  doing: string
}

/** What a device sends every few seconds. */
export interface Knock {
  print: string
  garden?: Garden
  visitor?: Company
  leaving?: boolean
  /** Asks for the story's private words too. */
  hello?: boolean
}

export type Welcome =
  /** Sharing isn't set up: play on, on this device only. */
  | { alone: true }
  | { alone?: false; print: string; garden?: Garden; here: Company[]; words?: Partial<Personal> }

export const KEY_HEADER = 'x-garden-key'
