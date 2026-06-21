import { create } from 'zustand'

interface OfflineState {
  isOffline: boolean
  queuedCount: number
  setOffline: (offline: boolean) => void
  setQueuedCount: (n: number) => void
}

export const useOfflineStore = create<OfflineState>((set) => ({
  isOffline: false,
  queuedCount: 0,
  setOffline: (offline) => set({ isOffline: offline }),
  setQueuedCount: (n) => set({ queuedCount: n }),
}))
