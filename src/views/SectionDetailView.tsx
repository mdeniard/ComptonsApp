import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import Heatmap from '../components/Heatmap'
import { entriesForSectionRange, getSection } from '../db/dexie'
import { fr } from '../i18n/fr'
import { todayISO } from '../lib/dates'
import {
  buildHeatmapDays,
  goalMarkerColor,
  heatmapRange,
  levelColor,
  type Period,
} from '../lib/heatmap'
import { formatSectionValue } from '../lib/format'
import { useStore } from '../store/useStore'

const selectedDayFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
})

/**
 * Détail d'une section — vue « push » (PLAN.md §5, M5).
 * Heatmap type GitHub + commutateur de période + légende.
 * (Stats M8, historique M6, ajout M6/M7 s'ajouteront ci-dessous.)
 */
export default function SectionDetailView({ sectionId }: { sectionId: number }) {
  const closeSection = useStore((s) => s.closeSection)
  const [period, setPeriod] = useState<Period>('year')
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const section = useLiveQuery(async () => (await getSection(sectionId)) ?? null, [sectionId])
  const today = todayISO()

  // Totaux journaliers sur la période visible uniquement (PLAN.md §7 « Performance »)
  const totalsByDate = useLiveQuery(async () => {
    const { startISO } = heatmapRange(period)
    const entries = await entriesForSectionRange(sectionId, startISO, today)
    const map = new Map<string, number>()
    for (const e of entries) {
      map.set(e.date, (map.get(e.date) ?? 0) + e.value)
    }
    return map
  }, [sectionId, period, today])

  const loading = section === undefined || totalsByDate === undefined
  if (loading) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 p-6 text-center text-sm text-neutral-400">
        {fr.today.loading}
      </div>
    )
  }
  if (section === null) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={closeSection}
          className="-ml-1 flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium text-neutral-500 transition-colors active:bg-neutral-100"
        >
          ← {fr.a11y.back}
        </button>
        <p className="text-sm text-neutral-500">{fr.sectionDetail.notFound}</p>
      </div>
    )
  }

  const days = buildHeatmapDays(totalsByDate, section.goalDaily, period)
  const periodTotal = days.reduce((t, d) => (d.inFuture ? t : t + d.total), 0)
  const selectedDay = selectedDate ? days.find((d) => d.date === selectedDate) : undefined

  return (
    <div className="space-y-4">
      {/* En-tête : retour + identité de la section */}
      <header className="flex items-center gap-3">
        <button
          type="button"
          aria-label={fr.a11y.back}
          onClick={closeSection}
          className="-ml-1 flex h-9 w-9 items-center justify-center rounded-full text-2xl text-neutral-500 transition-colors active:bg-neutral-100"
        >
          ←
        </button>
        <span className="text-3xl" aria-hidden="true">
          {section.icon ?? '🔢'}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-neutral-900">{section.name}</h1>
          <p className="text-xs text-neutral-400">
            {fr.types[section.type]}
            {section.unit ? ` · ${section.unit}` : ''}
          </p>
        </div>
      </header>

      {/* Carte heatmap */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-neutral-900">
              {fr.heatmap.total} : {formatSectionValue(section.type, periodTotal, section.unit)}
            </h2>
            <p className="text-xs capitalize text-neutral-400">{fr.periods[period]}</p>
          </div>
          <PeriodSwitch period={period} onChange={setPeriod} />
        </div>

        <Heatmap
          days={days}
          section={section}
          selectedDate={selectedDate}
          onSelect={setSelectedDate}
        />

        <Legend color={section.color} />

        {/* Jour sélectionné (tap sur un carré) */}
        {selectedDay && (
          <p className="mt-3 rounded-xl bg-neutral-50 px-3 py-2 text-sm text-neutral-700">
            <span className="font-medium capitalize">
              {selectedDayFormat.format(new Date(selectedDay.date + 'T00:00:00'))}
            </span>
            {' — '}
            {selectedDay.total > 0
              ? formatSectionValue(section.type, selectedDay.total, section.unit)
              : fr.heatmap.noValue}
            {selectedDay.goalReached && (
              <span className="ml-1.5 font-medium text-accent-dark">
                · {fr.heatmap.goalReached} ✓
              </span>
            )}
          </p>
        )}
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function PeriodSwitch({ period, onChange }: { period: Period; onChange: (p: Period) => void }) {
  const options: Period[] = ['month', 'quarter', 'year']
  return (
    <div className="flex shrink-0 rounded-xl bg-neutral-100 p-0.5" role="tablist">
      {options.map((p) => (
        <button
          key={p}
          type="button"
          role="tab"
          aria-selected={period === p}
          onClick={() => onChange(p)}
          className={`rounded-[10px] px-2.5 py-1.5 text-xs font-medium transition-colors ${
            period === p ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500'
          }`}
        >
          {fr.periods[p]}
        </button>
      ))}
    </div>
  )
}

function Legend({ color }: { color?: string }) {
  const base = color ?? '#10b981'
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-neutral-400">
      <span className="flex items-center gap-1">
        {fr.heatmap.less}
        <span className="flex gap-[3px]">
          {[0, 1, 2, 3, 4].map((l) => (
            <span
              key={l}
              className="inline-block h-[11px] w-[11px] rounded-[3px]"
              style={{ background: levelColor(l, base) }}
            />
          ))}
        </span>
        {fr.heatmap.more}
      </span>
      <span className="flex items-center gap-1.5">
        <span
          className="inline-block h-[11px] w-[11px] rounded-[3px]"
          style={{
            background: levelColor(2, base),
            boxShadow: `inset 0 0 0 1.5px ${goalMarkerColor(base)}`,
          }}
        />
        {fr.heatmap.goalLegend}
      </span>
    </div>
  )
}
