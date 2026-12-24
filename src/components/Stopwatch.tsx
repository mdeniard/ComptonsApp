import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { getSection } from '../db/dexie'
import { useNow } from '../hooks/useNow'
import { fr } from '../i18n/fr'
import { stopwatchElapsedMs } from '../lib/stopwatch'
import { useStore } from '../store/useStore'

/** Formate une durée ms → « mm:ss » ou « h:mm:ss ». */
export function formatMs(ms: number): string {
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

interface StopwatchProps {
  /** Section concernée (l'entrée « Stopper » sera créée pour cette section). */
  sectionId: number
  /** Appelé au « Stopper » avec le temps écoulé en **secondes** (>= 1). */
  onComplete: (seconds: number) => void
}

/**
 * Minuteur start / pause / stop (PLAN.md §6-M7) pour les sections `duration`.
 *
 * **État global (M11, revue M7)** : le chrono vit dans le store Zustand —
 * quitter la vue, basculer d'app ou changer d'onglet ne le perd plus ; il est
 * repris à la réouverture. Un seul chrono à la fois.
 *
 * Précision : le temps est calculé à partir de `Date.now()` (écart entre
 * horodatages) et non d'un compteur incrémenté → exact même si le navigateur
 * throttle les timers (onglet en arrière-plan). L'entrée stocke le temps
 * exact en secondes (pas d'arrondi à la minute — rappel de revue M3).
 */
export default function Stopwatch({ sectionId, onComplete }: StopwatchProps) {
  const sw = useStore((s) => s.stopwatch)
  const start = useStore((s) => s.startStopwatch)
  const pause = useStore((s) => s.pauseStopwatch)
  const resume = useStore((s) => s.resumeStopwatch)
  const cancel = useStore((s) => s.cancelStopwatch)
  const stop = useStore((s) => s.stopStopwatch)
  const openSection = useStore((s) => s.openSection)
  const [confirmCancel, setConfirmCancel] = useState(false)

  const mine = sw !== null && sw.sectionId === sectionId ? sw : null
  const running = mine !== null && mine.runningSince != null
  const now = useNow(running)
  const elapsedMs = mine !== null ? stopwatchElapsedMs(mine, now) : 0

  // Un chrono est en cours pour une **autre** section → on le signale.
  const otherSectionId = sw !== null && !mine ? sw.sectionId : null
  const otherName = useLiveQuery(
    async () => {
      if (otherSectionId == null) return null
      const s = await getSection(otherSectionId)
      return s ? s.name : null
    },
    [otherSectionId],
  )

  if (otherSectionId != null) {
    return (
      <div className="rounded-xl bg-neutral-900 p-4 text-center dark:border dark:border-neutral-700">
        <p className="text-sm text-neutral-200">
          ⏱ {fr.stopwatch.otherRunning(otherName ?? '…')}
        </p>
        <button
          type="button"
          onClick={() => openSection(otherSectionId)}
          className="mt-3 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-dark"
        >
          {fr.stopwatch.view}
        </button>
      </div>
    )
  }

  const canStop = elapsedMs >= 1000

  function onCancelTap() {
    // 1er tap = confirmation (évite de jeter un long chrono d'un tap malheureux).
    if (confirmCancel) {
      cancel()
      setConfirmCancel(false)
    } else {
      setConfirmCancel(true)
    }
  }

  return (
    <div className="rounded-xl bg-neutral-900 p-4 text-center dark:border dark:border-neutral-700">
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
            onClick={() => start(sectionId)}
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
          <button
            type="button"
            onClick={resume}
            className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-dark"
          >
            {fr.stopwatch.resume}
          </button>
        )}

        {elapsedMs > 0 && (
          <>
            <button
              type="button"
              disabled={!canStop}
              onClick={() => {
                const seconds = stop()
                if (seconds != null) onComplete(seconds)
              }}
              className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-500 disabled:opacity-40"
            >
              {fr.stopwatch.stop}
            </button>
            <button
              type="button"
              onClick={onCancelTap}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-colors ${
                confirmCancel
                  ? 'bg-red-600 hover:bg-red-500'
                  : 'bg-neutral-700 active:bg-neutral-600'
              }`}
            >
              {confirmCancel ? fr.stopwatch.cancelConfirm : fr.stopwatch.cancel}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
