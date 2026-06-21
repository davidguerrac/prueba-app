import { create } from 'zustand'

export type LogSheetTab = 'weight' | 'food' | 'workout' | 'sleep'

interface UIState {
  logSheetOpen: boolean
  logSheetTab: LogSheetTab
  setLogSheetOpen: (open: boolean, tab?: LogSheetTab) => void
  closeLogSheet: () => void
}

export const useUIStore = create<UIState>((set) => ({
  logSheetOpen: false,
  logSheetTab: 'weight',
  setLogSheetOpen: (open, tab) =>
    set((s) => ({ logSheetOpen: open, logSheetTab: tab ?? s.logSheetTab })),
  closeLogSheet: () => set({ logSheetOpen: false }),
}))
