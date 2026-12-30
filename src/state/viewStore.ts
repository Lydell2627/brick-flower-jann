import { create } from 'zustand'

/** Screen edges covered by controls, in pixels. The camera centres the build in what is left. */
export interface Insets {
  top: number
  bottom: number
  left: number
}

interface ViewState {
  /** The level menu covers the build until a level is chosen. */
  screen: 'levels' | 'build' | 'garden'
  showScreen: (screen: ViewState['screen']) => void
  /** A finished flower is lifting off for the garden. */
  leaving: boolean
  /** Bumped on each request; the camera rig listens for the change. */
  resetCount: number
  resetView: () => void
  insets: Insets
  setInset: (side: keyof Insets, size: number) => void
}

export const useViewStore = create<ViewState>()((set) => ({
  // `?screen=garden` in the address starts in the garden.
  screen: new URLSearchParams(window.location.search).get('screen') === 'garden' ? 'garden' : 'levels',
  leaving: false,
  showScreen: (screen) => set({ screen }),
  resetCount: 0,
  resetView: () => set((state) => ({ resetCount: state.resetCount + 1 })),
  insets: { top: 0, bottom: 0, left: 0 },
  setInset: (side, size) =>
    set((state) =>
      state.insets[side] === size ? state : { insets: { ...state.insets, [side]: size } },
    ),
}))
