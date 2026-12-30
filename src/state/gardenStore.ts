import { create } from 'zustand'
import { FLOWERS } from '../models'
import type { FlowerModel } from '../models/types'
import { useBuildStore } from './buildStore'
import { useViewStore } from './viewStore'

const PICTURE = 'brick-flower:garden'

function lastPicture(): string | null {
  try {
    return localStorage.getItem(PICTURE)
  } catch {
    return null
  }
}

interface GardenState {
  /** Flower being planted on this visit, if any. */
  arriving: string | null
  /** The new flower is down and its meadow is out. */
  settled: boolean
  /** Flower the visitor is looking at up close. */
  closeUp: string | null
  /** How the garden looked on the last visit, for the level menu. */
  picture: string | null
  /** Goes to the garden, bringing a new flower along or just to look. */
  visit: (arriving?: string) => void
  settle: () => void
  lookAt: (id: string | null) => void
  keepPicture: (picture: string) => void
}

export const useGardenStore = create<GardenState>()((set) => ({
  arriving: null,
  settled: true,
  closeUp: null,
  picture: lastPicture(),
  visit: (arriving) => {
    set({ arriving: arriving ?? null, settled: arriving === undefined, closeUp: null })
    useViewStore.getState().showScreen('garden')
  },
  settle: () => set({ settled: true }),
  lookAt: (closeUp) => set({ closeUp }),
  keepPicture: (picture) => {
    set({ picture })
    try {
      localStorage.setItem(PICTURE, picture)
    } catch {
      // A full or blocked store only costs the picture.
    }
  },
}))

/** Shows every flower planted, for checking them: add `?garden=all` to the address. */
const ALL_PLANTED = new URLSearchParams(window.location.search).get('garden') === 'all'

/** The flowers in the garden: everything finished at least once. */
export function plantedFlowers(finished: readonly string[]): FlowerModel[] {
  return FLOWERS.filter(({ id }) => ALL_PLANTED || finished.includes(id))
}

export const usePlanted = () => plantedFlowers(useBuildStore((state) => state.finished))
