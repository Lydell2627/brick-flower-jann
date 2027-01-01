import type { FlowerModel } from '../models/types'
import type { Hearts } from '../state/storyStore'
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

/** Hearts for a build. Nobody builds a hundred blocks without a few slips, and a big build forgives more. */
export function heartsFor(slips: number, blocks: number): Hearts {
  if (slips <= Math.max(2, Math.round(blocks * 0.1))) return 3
  return slips <= Math.max(6, Math.round(blocks * 0.3)) ? 2 : 1
}
