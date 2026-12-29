import { create } from 'zustand'

interface ViewState {
  /** Bumped on each request; the camera rig listens for the change. */
  resetCount: number
  resetView: () => void
}

export const useViewStore = create<ViewState>()((set) => ({
  resetCount: 0,
  resetView: () => set((state) => ({ resetCount: state.resetCount + 1 })),
}))
