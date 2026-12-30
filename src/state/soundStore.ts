import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SoundState {
  /** Clicks, chimes and birds. */
  muted: boolean
  music: boolean
  toggleSounds: () => void
  toggleMusic: () => void
}

export const useSoundStore = create<SoundState>()(
  persist(
    (set) => ({
      muted: false,
      music: true,
      toggleSounds: () => set(({ muted }) => ({ muted: !muted })),
      toggleMusic: () => set(({ music }) => ({ music: !music })),
    }),
    {
      name: 'brick-flower:sound',
      // Someone who had turned the sound off before there was music wants none of that either.
      merge: (saved, state) => {
        const kept = (saved ?? {}) as Partial<SoundState>
        return { ...state, ...kept, music: kept.music ?? !kept.muted }
      },
    },
  ),
)
