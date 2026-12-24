/**
 * Chronomètre global (PLAN.md §6-M7 + revue M7 « stopwatch global », traitée
 * en M11) — logique **pure** (testable sans DOM ni DB dans
 * scripts/stopwatch-check.ts).
 *
 * Le temps est calculé à partir d'**horodatages** (`Date.now()`), pas d'un
 * compteur incrémenté → exact même si le navigateur throttle les timers
 * (onglet en arrière-plan) et même après fermeture/réouverture de la vue
 * (l'état vit dans le store global, voir src/store/useStore.ts).
 */

/** État d'un chronomètre en cours (store global). */
export interface StopwatchState {
  /** Section à laquelle appartient le chrono. */
  sectionId: number
  /** Temps déjà écoulé avant le dernier départ (ms) — figé pendant la pause. */
  accumulatedMs: number
  /** Horodatage (ms) du dernier départ ; `null` si en pause. */
  runningSince: number | null
}

/** Nouveau chronomètre démarré à l'instant `now`. */
export function startStopwatch(sectionId: number, now: number): StopwatchState {
  return { sectionId, accumulatedMs: 0, runningSince: now }
}

/** Temps écoulé (ms) à l'instant `now`. */
export function stopwatchElapsedMs(sw: StopwatchState, now: number): number {
  const runningMs = sw.runningSince != null ? Math.max(0, now - sw.runningSince) : 0
  return sw.accumulatedMs + runningMs
}

/** Pause : fige le temps accumulé. No-op si déjà en pause. */
export function pauseStopwatch(sw: StopwatchState, now: number): StopwatchState {
  if (sw.runningSince == null) return sw
  return { ...sw, accumulatedMs: stopwatchElapsedMs(sw, now), runningSince: null }
}

/** Reprise : relance le comptage. No-op si déjà en cours. */
export function resumeStopwatch(sw: StopwatchState, now: number): StopwatchState {
  if (sw.runningSince != null) return sw
  return { ...sw, runningSince: now }
}

/** Seconds écoulées arrondies (l'entrée stocke des secondes entières). */
export function stopStopwatch(sw: StopwatchState, now: number): number {
  return Math.round(stopwatchElapsedMs(sw, now) / 1000)
}
