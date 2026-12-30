import { create } from 'zustand'

interface BookState {
  /** Page being read: -1 is the list of blocks, then one page per step. Null follows the build. */
  page: number | null
  /** Whether the book covers the build. Only matters on narrow screens. */
  open: boolean
  /** Block being pointed out in the tray. The key changes on every request. */
  found: { number: number; key: number } | null
  turnTo: (page: number | null) => void
  openBook: () => void
  closeBook: () => void
  /** Closes the book and points out a block in the tray. */
  find: (number: number) => void
}

export const useBookStore = create<BookState>()((set) => ({
  page: null,
  open: false,
  found: null,
  turnTo: (page) => set({ page }),
  openBook: () => set({ open: true, page: null }),
  closeBook: () => set({ open: false }),
  find: (number) =>
    set((state) => ({ open: false, found: { number, key: (state.found?.key ?? 0) + 1 } })),
}))
