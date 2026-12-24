import { useState } from 'react'
import { addEntry } from '../db/dexie'
import { fr } from '../i18n/fr'
import { todayISO } from '../lib/dates'
import { formatSectionValue } from '../lib/format'
import { useStore } from '../store/useStore'
import type { Section } from '../types'
import EntryForm from './EntryForm'
import ProgressBar from './ProgressBar'

interface SectionCardProps {
  section: Section
  /** Total du jour (somme des entrées d'aujourd'hui, unité de base). */
  dayTotal: number
}

/**
 * Carte d'une section dans la vue « Aujourd'hui » (PLAN.md §4/§5) :
 * icône, nom, total du jour, jauge vs objectif du jour, ajout rapide.
 */
export default function SectionCard({ section, dayTotal }: SectionCardProps) {
  const [formOpen, setFormOpen] = useState(false)
  const openSection = useStore((s) => s.openSection)
  const today = todayISO()
  const goal = section.goalDaily
  const reached = goal != null && goal > 0 && dayTotal >= goal

  return (
    <article className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        {/* Touche sur la carte → détail de la section (M5) */}
        <button
          type="button"
          onClick={() => openSection(section.id)}
          aria-label={`${fr.today.viewDetail} ${section.name}`}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left transition-colors active:bg-neutral-50"
        >
          <span className="text-3xl" aria-hidden="true">
            {section.icon ?? '🔢'}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold text-neutral-900">{section.name}</h3>
            {goal != null && goal > 0 && (
              <p className="text-xs text-neutral-400">
                {fr.today.goalLabel} : {formatSectionValue(section.type, goal, section.unit)}
              </p>
            )}
          </div>
          <div className="shrink-0 text-right">
            <div className="text-lg font-bold text-neutral-900">
              {dayTotal > 0
                ? formatSectionValue(section.type, dayTotal, section.unit)
                : fr.today.noEntryToday}
            </div>
            {reached && (
              <div className="text-xs font-medium text-accent-dark">
                {fr.today.goalReached} ✓
              </div>
            )}
          </div>
        </button>
        <button
          type="button"
          aria-label={`${fr.today.add} : ${section.name}`}
          onClick={() => setFormOpen((o) => !o)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-2xl leading-none text-accent-dark transition-colors active:bg-accent active:text-white"
        >
          {formOpen ? '×' : '+'}
        </button>
      </div>

      {goal != null && goal > 0 && (
        <div className="mt-3">
          <ProgressBar value={dayTotal} max={goal} color={section.color} />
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
