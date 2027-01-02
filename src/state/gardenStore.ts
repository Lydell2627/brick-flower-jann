import { create } from 'zustand'
import type { Feature } from '../garden/growth'
import { MODELS } from '../models'
import type { FlowerModel } from '../models/types'
import { useStoryStore } from './storyStore'
import { useViewStore } from './viewStore'

const PICTURE = 'brick-flower:garden'

/** Somewhere the camera can be asked to look, besides at something built. */
export type Sight = Feature | 'stone'

interface GardenState {
  /** Counts visits. Each one plants the garden anew. */
  visits: number
  /** The scene being told, which nothing may interrupt. */
  scene: string | null
  /** Somebody who is behind would rather hear the whole story than skip ahead. */
  toldAll: boolean
  /** Somebody wants the guide to be somebody else. */
  choosing: boolean
  /** What is standing in the garden on this visit. */
  standing: readonly string[]
  /** What is being brought into the garden on this visit, if anything. */
  arriving: string | null
  /** It has touched down. */
  landed: boolean
  /** Nothing is arriving or coming back, so the story may go on. */
  settled: boolean
  /** Something built that the visitor is looking at up close. */
  closeUp: string | null
  /** Where the story wants everyone to look. */
  sight: Sight | null
  /** Counts Pip's lines; zero while Pip has nothing to say. */
  talking: number
  /** Something Pip says in passing, outside the story. */
  chat: string | null
  /** The hidden note being read, by chapter from 0. */
  note: number | null
  say: (chat: string | null) => void
  read: (note: number | null) => void
  /** Goes to the garden, bringing something along or just to look. */
  visit: (arriving?: string) => void
  land: () => void
  settle: () => void
  /** Shows a part of the garden coming back. */
  reveal: (feature: Feature) => void
  lookAt: (id: string | null) => void
  look: (sight: Sight | null) => void
  talk: (talking: boolean) => void
}

export const useGardenStore = create<GardenState>()((set) => ({
  visits: 0,
  scene: null,
  toldAll: false,
  choosing: false,
  standing: [],
  arriving: null,
  landed: true,
  settled: true,
  closeUp: null,
  sight: null,
  talking: 0,
  chat: null,
  note: null,
  say: (chat) => set((state) => ({ chat, talking: chat ? state.talking + 1 : 0 })),
  read: (note) => set({ note }),
  visit: (arriving) => {
    set(({ visits }) => ({
      visits: visits + 1,
      arriving: arriving ?? null,
      landed: !arriving,
      settled: !arriving,
      closeUp: null,
      sight: null,
      talking: 0,
      chat: null,
      note: null,
      scene: null,
    }))
    useViewStore.getState().showScreen('garden')
  },
  land: () => set({ landed: true }),
  settle: () => set({ settled: true, sight: null }),
  reveal: (sight) => set({ settled: false, sight, closeUp: null }),
  lookAt: (closeUp) => set({ closeUp }),
  look: (sight) => set({ sight }),
  talk: (talking) => set((state) => ({ talking: talking ? state.talking + 1 : 0 })),
}))

/** Everything built that stands in the garden. The guide gets about without help. */
export const plantedModels = (done: Readonly<Record<string, number>>): FlowerModel[] =>
  MODELS.filter(({ id }) => done[`build:${id}`])

export const usePlantedCount = () => useStoryStore((state) => plantedModels(state.done).length)

/** The picture the older level menu kept is no use any more. */
try {
  localStorage.removeItem(PICTURE)
} catch {
  // Nothing to clear.
}
