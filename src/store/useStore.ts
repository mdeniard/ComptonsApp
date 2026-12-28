import { create } from 'zustand'
import { applyTheme, loadTheme, saveTheme, type Theme } from '../lib/theme'
import {
  pauseStopwatch as pauseSw,
  resumeStopwatch as resumeSw,
  startStopwatch as startSw,
  stopStopwatch as stopSw,
  type StopwatchState,
} from '../lib/stopwatch'

/** Onglets de la barre de navigation basse (M15-D : + « Sections »). */
export type Tab = 'today' | 'sections' | 'settings'

interface AppState {
  /** Onglet actif. */
  tab: Tab
  /** Section ouverte en vue « push » (détail, PLAN.md §5) — rempli à partir de M5. */
  selectedSectionId: number | null

  goToday: () => void
  goSections: () => void
  goSettings: () => void
  openSection: (id: number) => void
  closeSection: () => void

  /** Thème de l'app (M11) : `system` suit l'appareil (défaut). */
  theme: Theme
  setTheme: (theme: Theme) => void

  /**
   * Chronomètre global (M11, revue M7) : le chrono survit aux changements
   * de vue et aux bascules d'app (état ici, calcul par horodatages).
   * Un seul chrono à la fois (app monoprofile).
   */
  stopwatch: StopwatchState | null
  startStopwatch: (sectionId: number) => void
  pauseStopwatch: () => void
  resumeStopwatch: () => void
  cancelStopwatch: () => void
  /** Stoppe le chrono : seconds écoulées (>= 1), `null` si < 1 s. */
  stopStopwatch: () => number | null
}

export const useStore = create<AppState>()((set, get) => ({
  tab: 'today',
  selectedSectionId: null,

  goToday: () => set({ tab: 'today', selectedSectionId: null }),
  goSections: () => set({ tab: 'sections', selectedSectionId: null }),
  goSettings: () => set({ tab: 'settings', selectedSectionId: null }),
  openSection: (id) => set({ selectedSectionId: id }),
  closeSection: () => set({ selectedSectionId: null }),

  theme: loadTheme(),
  setTheme: (theme) => {
    saveTheme(theme)
    applyTheme(theme)
    set({ theme })
  },

  stopwatch: null,
  startStopwatch: (sectionId) => {
    const sw = get().stopwatch
    if (sw && sw.sectionId !== sectionId) return // un chrono pour une autre section est en cours
    if (sw && sw.runningSince != null) return // déjà en cours (même section)
    set({ stopwatch: sw ? resumeSw(sw, Date.now()) : startSw(sectionId, Date.now()) })
  },
  pauseStopwatch: () => {
    const sw = get().stopwatch
    if (sw && sw.runningSince != null) set({ stopwatch: pauseSw(sw, Date.now()) })
  },
  resumeStopwatch: () => {
    const sw = get().stopwatch
    if (sw && sw.runningSince == null) set({ stopwatch: resumeSw(sw, Date.now()) })
  },
  cancelStopwatch: () => set({ stopwatch: null }),
  stopStopwatch: () => {
    const sw = get().stopwatch
    if (!sw) return null
    const seconds = stopSw(sw, Date.now())
    set({ stopwatch: null })
    return seconds >= 1 ? seconds : null
  },
}))
