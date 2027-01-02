import { create } from 'zustand'
import type { Garden } from '../save/garden'
import type { Company } from '../save/visit'

/* Who shares the garden, who is in it right now, and who made what. */

interface TogetherState {
  me: string
  /** Everyone who has ever been here, by id. */
  names: Readonly<Record<string, string>>
  /** Everyone else in the garden at this moment. */
  here: readonly Company[]
  hands: Garden['hands']
  /** Builds finished by somebody else while this person was away. */
  news: readonly { who: string; what: string }[]
  /** `here`: on this device only. `away`: shared, but the server can't be reached. */
  status: 'here' | 'saved' | 'saving' | 'away'
  /** Nothing has got through for a while, so the others can't see what is done here. */
  cut: boolean
  /** The game itself is on this device, and opens without a connection. */
  offline: boolean
}

export const useTogetherStore = create<TogetherState>()(() => ({
  me: '',
  names: {},
  here: [],
  hands: {},
  news: [],
  status: 'here',
  cut: false,
  offline: false,
}))

/** "Rose", "Rose and Sam", "Rose, Sam and Kit". */
export const listed = (names: readonly string[]) =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`

/** Who made something, if anybody else had a hand in it. */
export function useMakers(task: string): string {
  const { me, names, hands } = useTogetherStore()
  const makers = hands[task] ?? []
  if (!makers.some((id) => id !== me)) return ''
  const others = makers.filter((id) => id !== me).map((id) => names[id] ?? 'somebody')
  return `by ${listed(makers.includes(me) ? [...others, 'you'] : others)}`
}
