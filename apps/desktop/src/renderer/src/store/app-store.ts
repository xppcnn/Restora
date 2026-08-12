import type { AppSnapshot } from '@restora/shared-types'
import { create } from 'zustand'

export type ControlView = 'today' | 'records' | 'settings'

type AppStore = {
  snapshot?: AppSnapshot
  view: ControlView
  setSnapshot(snapshot: AppSnapshot): void
  setView(view: ControlView): void
}

export const useAppStore = create<AppStore>((set) => ({
  view: 'today',
  setSnapshot: (snapshot) => set({ snapshot }),
  setView: (view) => set({ view })
}))
