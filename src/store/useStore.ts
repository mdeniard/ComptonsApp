import { create } from 'zustand'

/** Onglets de la barre de navigation basse. */
export type Tab = 'today' | 'settings'

interface AppState {
  /** Onglet actif. */
  tab: Tab
  /** Section ouverte en vue « push » (détail, PLAN.md §5) — rempli à partir de M5. */
  selectedSectionId: number | null

  goToday: () => void
  goSettings: () => void
  openSection: (id: number) => void
  closeSection: () => void
}

export const useStore = create<AppState>()((set) => ({
  tab: 'today',
  selectedSectionId: null,

  goToday: () => set({ tab: 'today', selectedSectionId: null }),
  goSettings: () => set({ tab: 'settings', selectedSectionId: null }),
  openSection: (id) => set({ selectedSectionId: id }),
  closeSection: () => set({ selectedSectionId: null }),
}))
