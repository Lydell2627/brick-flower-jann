import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SoundState {
  muted: boolean
  toggle: () => void
}

export const useSoundStore = create<SoundState>()(
  persist((set) => ({ muted: false, toggle: () => set((state) => ({ muted: !state.muted })) }), {
    name: 'brick-flower:sound',
  }),
)
