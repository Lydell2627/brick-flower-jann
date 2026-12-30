import type { FlowerModel } from '../models/types'
import type { Petals } from '../state/storyStore'
import { twistOf } from './chapters'
import type { Twist } from './types'

/** `?ghosts=on` in the address shows where every block goes, for checking. */
const SHOW_ALL = new URLSearchParams(window.location.search).get('ghosts') === 'on'

export interface Rules {
  twist: Twist
  /** Open places glow, and nothing else takes a block. */
  guided: boolean
  /** A bag's blocks go on in any order; there are no steps to follow. */
  loose: boolean
  /** Blocks have numbers in the book and in the hand. */
  numbered: boolean
}

export function rulesFor({ id }: FlowerModel): Rules {
  const twist = twistOf(id)
  return {
    twist,
    guided: twist === 'guided' || SHOW_ALL,
    loose: twist === 'photograph',
    numbered: twist === 'guided' || twist === 'clear',
  }
}

/** Petals for a build. A big one forgives a few more slips. */
export function petalsFor(slips: number, blocks: number): Petals {
  if (slips <= Math.max(1, Math.round(blocks * 0.05))) return 3
  return slips <= Math.max(4, Math.round(blocks * 0.2)) ? 2 : 1
}
