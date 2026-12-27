import { parseISO } from 'date-fns'
import { fr } from '../i18n/fr'
import type { SectionStats } from '../lib/aggregate'
import { formatSectionValue } from '../lib/format'
import type { Period } from '../lib/heatmap'
import type { Section } from '../types'

const recordDateFormat = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
})

interface StatsCardProps {
  section: Section
  /** Agrégats de la période visible (total / moyenne / record). */
  stats: SectionStats
  /** Série en cours (jours consécutifs avec au moins une entrée). */
  streak: number
  /** Période visible (identique à celle de la heatmap). */
  period: Period
}

/**
 * Statistiques d'une section sur la période visible (PLAN.md §6-M8) :
 * total, moyenne par jour actif, record (meilleur jour), série en cours.
 */
export default function StatsCard({ section, stats, streak, period }: StatsCardProps) {
  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          {fr.stats.title}
        </h2>
        <span className="text-xs capitalize text-neutral-400 dark:text-neutral-500">
          {fr.periods[period]}
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-3">
        <Tile
          label={fr.stats.total}
          value={formatSectionValue(section.type, stats.total, section.unit)}
        />
        <Tile
          label={fr.stats.average}
          value={
            stats.average != null
              ? formatSectionValue(section.type, stats.average, section.unit)
              : '—'
          }
          hint={fr.stats.averageHint}
        />
        <Tile
          label={fr.stats.record}
          value={
            stats.record
              ? formatSectionValue(section.type, stats.record.value, section.unit)
              : '—'
          }
          hint={
            stats.record
              ? `le ${recordDateFormat.format(parseISO(stats.record.date))}`
              : fr.stats.recordHint
          }
        />
        <Tile label={fr.stats.streak} value={fr.stats.streakValue(streak)} hint={fr.stats.streakHint} />
      </dl>
    </section>
  )
}

/** Tuile de statistique : libellé, valeur, note (optionnelle). */
function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl bg-neutral-50 px-3 py-2.5 dark:bg-neutral-800/60">
      <dt className="text-[10px] font-medium uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
        {label}
      </dt>
      <dd className="mt-0.5 truncate text-base font-bold text-neutral-900 dark:text-neutral-100">
        {value}
      </dd>
      {hint && <dd className="text-[11px] text-neutral-400 dark:text-neutral-500">{hint}</dd>}
    </div>
  )
}
