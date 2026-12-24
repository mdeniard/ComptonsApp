import { useEffect, useRef, useState } from 'react'
import { fr } from '../i18n/fr'

interface StopwatchProps {
  /** Appelé au « Stopper » avec le temps écoulé en **secondes** (>= 1). */
  onComplete: (seconds: number) => void
  onCancel: () => void
}

/** Formate une durée ms → « mm:ss » ou « h:mm:ss ». */
function formatMs(ms: number): string {
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

/**
 * Minuteur start / pause / stop (PLAN.md §4/§6-M7) pour les sections `duration`.
 *
 * Précision : le temps est calculé à partir de `Date.now()` (écart entre
 * horodatages) et non d'un compteur incrémenté → exact même si le navigateur
 * throttle les timers (onglet en arrière-plan). L'entrée stocke le temps
 * exact en secondes (pas d'arrondi à la minute — rappel de revue M3).
 */
export default function Stopwatch({ onComplete, onCancel }: StopwatchProps) {
  const [running, setRunning] = useState(false)
  const [elapsedMs, setElapsedMs] = useState(0)
  // À chaque démarrage : horodatage « now - temps déjà écoulé », pour recalculer
  // constamment l'écart réel au lieu d'incrémenter un compteur.
  const baselineRef = useRef(0)

  useEffect(() => {
    if (!running) return
    baselineRef.current = Date.now() - elapsedMs
    const t = window.setInterval(() => {
      setElapsedMs(Date.now() - baselineRef.current)
    }, 200)
    return () => window.clearInterval(t)
    // `elapsedMs` volontairement hors deps : la baseline est rattrapée au démarrage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])

  function pause() {
    // Synchronisation exacte avant de figer l'affichage.
    setElapsedMs(Date.now() - baselineRef.current)
    setRunning(false)
  }

  function stop() {
    const exactMs = running ? Date.now() - baselineRef.current : elapsedMs
    const seconds = Math.round(exactMs / 1000)
    setRunning(false)
    setElapsedMs(0)
    if (seconds >= 1) onComplete(seconds)
  }

  function reset() {
    setRunning(false)
    setElapsedMs(0)
  }

  const canStop = elapsedMs >= 1000

  return (
    <div className="rounded-xl bg-neutral-900 p-4 text-center">
      <p
        className="font-mono text-4xl font-bold tabular-nums text-white"
        role="timer"
        aria-live={running ? 'polite' : 'off'}
        aria-label={formatMs(elapsedMs)}
      >
        {formatMs(elapsedMs)}
      </p>
      <p className="mt-1 text-xs text-neutral-400">{fr.stopwatch.hint}</p>

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {!running && elapsedMs === 0 && (
          <button
            type="button"
            onClick={() => setRunning(true)}
            className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-dark"
          >
            {fr.stopwatch.start}
          </button>
        )}

        {running && (
          <button
            type="button"
            onClick={pause}
            className="rounded-xl bg-neutral-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors active:bg-neutral-600"
          >
            {fr.stopwatch.pause}
          </button>
        )}

        {!running && elapsedMs > 0 && (
          <>
            <button
              type="button"
              onClick={() => setRunning(true)}
              className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-dark"
            >
              {fr.stopwatch.resume}
            </button>
            <button
              type="button"
              disabled={!canStop}
              onClick={stop}
              className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-500 disabled:opacity-40"
            >
              {fr.stopwatch.stop}
            </button>
            <button
              type="button"
              onClick={reset}
              className="rounded-xl bg-neutral-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors active:bg-neutral-600"
            >
              {fr.stopwatch.reset}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-neutral-600 px-4 py-2.5 text-sm font-semibold text-neutral-300 transition-colors active:bg-neutral-800"
        >
          {fr.stopwatch.cancel}
        </button>
      </div>
    </div>
  )
}
