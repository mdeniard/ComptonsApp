import { fr } from '../i18n/fr'
import { formatSectionValue } from '../lib/format'
import type { Section } from '../types'
import ProgressBar from './ProgressBar'

interface GoalGaugesProps {
  section: Section
  /** Totaux courants (unité de base) : journée, semaine (lundi) et mois en cours. */
  dayTotal: number
  weekTotal: number
  monthTotal: number
}

/**
 * Jauges de progression vers les objectifs jour / semaine / mois
 * (PLAN.md §5-2, §6-M8). Seules les lignes avec un objectif sont affichées.
 */
export default function GoalGauges({
  section,
  dayTotal,
  weekTotal,
  monthTotal,
}: GoalGaugesProps) {
  const rows: Array<{ key: string; label: string; current: number; goal: number }> = [
    { key: 'day', label: fr.goals.day, current: dayTotal, goal: section.goalDaily ?? 0 },
    { key: 'week', label: fr.goals.week, current: weekTotal, goal: section.goalWeekly ?? 0 },
    { key: 'month', label: fr.goals.month, current: monthTotal, goal: section.goalMonthly ?? 0 },
  ].filter((r) => r.goal > 0)

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <h2 className="mb-3 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
        {fr.goals.title}
      </h2>
      {rows.length === 0 ? (
        <p className="text-sm text-neutral-400 dark:text-neutral-500">{fr.goals.none}</p>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => {
            const reached = r.current >= r.goal
            return (
              <div key={r.key}>
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
                    {r.label}
                  </span>
                  <span className="text-xs tabular-nums text-neutral-400 dark:text-neutral-500">
                    {formatSectionValue(section.type, r.current, section.unit)}
                    {' / '}
                    {formatSectionValue(section.type, r.goal, section.unit)}
                    {reached && (
                      <span className="ml-1.5 font-medium text-accent-dark dark:text-accent">
                        · {fr.goals.reached} ✓
                      </span>
                    )}
                  </span>
                </div>
                <ProgressBar value={r.current} max={r.goal} color={section.color} />
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
