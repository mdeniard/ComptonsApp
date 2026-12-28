import { useState } from 'react'
import { addEntry } from '../db/dexie'
import { useNow } from '../hooks/useNow'
import { useToday } from '../hooks/useToday'
import { fr } from '../i18n/fr'
import { nowHHmm } from '../lib/dates'
import { stopwatchElapsedMs } from '../lib/stopwatch'
import { formatSectionValue } from '../lib/format'
import { useStore } from '../store/useStore'
import type { Section } from '../types'
import EntryForm from './EntryForm'
import { Icon } from './Icon'
import ProgressBar from './ProgressBar'
import Stopwatch, { formatMs } from './Stopwatch'

interface SectionCardProps {
  section: Section
  /** Total du jour (somme des entrées d'aujourd'hui, unité de base). */
  dayTotal: number
}

/**
 * Carte d'une section dans la vue « Aujourd'hui » (PLAN.md §4/§5) :
 * icône, nom, total du jour, jauge vs objectif du jour, ajout rapide.
 *
 * M11 (revue M7 n°2) : si un chronomètre est en cours pour cette section,
 * la carte l'indique avec le temps en direct (le chrono survit au
 * changement de vue — état global).
 */
export default function SectionCard({ section, dayTotal }: SectionCardProps) {
  const [formOpen, setFormOpen] = useState(false)
  const [stopwatchOpen, setStopwatchOpen] = useState(false)
  const openSection = useStore((s) => s.openSection)
  const stopwatch = useStore((s) => s.stopwatch)
  // M11 (revue M3) : date du jour réactive — une entrée stoppée après minuit
  // est bien datée du nouveau jour.
  const today = useToday()
  const goal = section.goalDaily
  const reached = goal != null && goal > 0 && dayTotal >= goal

  // Chrono en cours pour cette section ? (indicateur + bouton ⏱ allumé)
  const sw = stopwatch !== null && stopwatch.sectionId === section.id ? stopwatch : null
  const swRunning = sw !== null && sw.runningSince != null
  const swNow = useNow(swRunning)
  const swElapsedMs = sw !== null ? stopwatchElapsedMs(sw, swNow) : 0

  return (
    <article className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-center gap-3">
        {/* Touche sur la carte → détail de la section (M5) */}
        <button
          type="button"
          onClick={() => openSection(section.id)}
          aria-label={`${fr.today.viewDetail} ${section.name}`}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left transition-colors active:bg-neutral-50 dark:active:bg-neutral-800"
        >
          <span className="text-3xl" aria-hidden="true">
            {section.icon ?? '🔢'}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold text-neutral-900 dark:text-neutral-100">
              {section.name}
            </h3>
            {goal != null && goal > 0 && (
              <p className="text-xs text-neutral-400 dark:text-neutral-500">
                {fr.today.goalLabel} : {formatSectionValue(section.type, goal, section.unit)}
              </p>
            )}
          </div>
          <div className="shrink-0 text-right">
            {/* M15-A : journée à 0 → la valeur 0 formatée en teinte discrète
                (plus de texte « Aucune entrée » — trop large à 360 px). */}
            <div
              className={
                dayTotal > 0
                  ? 'text-lg font-bold text-neutral-900 dark:text-neutral-50'
                  : 'text-lg text-neutral-400 dark:text-neutral-500'
              }
            >
              {formatSectionValue(section.type, dayTotal, section.unit)}
            </div>
            {reached && (
              <div className="text-xs font-medium text-accent-dark dark:text-accent">
                {fr.today.goalReached} ✓
              </div>
            )}
          </div>
        </button>
        <div className="flex shrink-0 items-center gap-2">
          {/* Revue M7 n°1 : raccourci minuteur sans ouvrir le détail (durées) */}
          {section.type === 'duration' && (
            <button
              type="button"
              aria-label={`${fr.stopwatch.title} : ${section.name}`}
              aria-pressed={swRunning}
              onClick={() => {
                setStopwatchOpen((o) => !o)
                setFormOpen(false)
              }}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg transition-colors ${
                swRunning
                  ? 'bg-accent text-white'
                  : 'bg-neutral-100 text-neutral-600 active:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:active:bg-neutral-700'
              }`}
            >
              ⏱
            </button>
          )}
          <button
            type="button"
            aria-label={`${fr.today.add} : ${section.name}`}
            onClick={() => {
              setFormOpen((o) => !o)
              setStopwatchOpen(false)
            }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-dark transition-colors active:bg-accent active:text-white dark:bg-accent/15 dark:text-accent dark:active:bg-accent dark:active:text-white"
          >
            {/* M17-A : SVG (le glyphe texte « + »/« × » n'était pas centré visuellement). */}
            {formOpen ? <Icon name="close" size={20} /> : <Icon name="plus" size={20} />}
          </button>
        </div>
      </div>

      {goal != null && goal > 0 && (
        <div className="mt-3">
          <ProgressBar value={dayTotal} max={goal} color={section.color} />
        </div>
      )}

      {/* M11 (revue M7) : chrono en cours → temps en direct sur la carte */}
      {sw && !stopwatchOpen && (
        <div className="mt-3 flex items-center justify-between rounded-xl bg-accent-soft/70 px-3 py-2 dark:bg-accent/15">
          <span className="flex items-center gap-1 text-xs font-medium text-accent-dark dark:text-accent">
            ⏱ {fr.stopwatch.inProgress}
            {sw.runningSince == null && ` · ${fr.stopwatch.paused}`}
          </span>
          <span className="font-mono text-sm font-bold tabular-nums text-accent-dark dark:text-accent">
            {formatMs(swElapsedMs)}
          </span>
        </div>
      )}

      {stopwatchOpen && (
        <div className="mt-3">
          <Stopwatch
            sectionId={section.id}
            onComplete={(seconds) => {
              void addEntry({
                sectionId: section.id,
                date: today,
                time: nowHHmm(),
                value: seconds, // secondes exactes (rappel revue M3)
              })
              setStopwatchOpen(false)
            }}
          />
        </div>
      )}

      {formOpen && (
        <EntryForm
          section={section}
          date={today}
          onSave={(data) => {
            void addEntry({ sectionId: section.id, date: today, ...data })
            setFormOpen(false)
          }}
          onCancel={() => setFormOpen(false)}
        />
      )}
    </article>
  )
}
