import { useId } from 'react'
import {
  Area,
  Bar,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { fr } from '../i18n/fr'
import {
  chartHasData,
  chartHasGoal,
  type ChartPoint,
  type WeekChartPoint,
} from '../lib/chart'
import { formatSectionValue } from '../lib/format'
import type { SectionType } from '../types'

/** Mode d'agrégation de la courbe (M15-C) : journalier (Mois) ou hebdo
 *  (Année / Tout temps) — choisi **automatiquement** par la période. */
export type ChartMode = 'day' | 'week'

/** Point de la courbe, quel que soit le mode (typage structurel). */
type ChartPointLike = { date?: string; weekStart?: string; total: number; goal: number | null }

/**
 * Courbe de progression (PLAN.md §6-M13-D, agrégation hebdo M15-C) —
 * Recharts. Totaux **journaliers** (mode « day », période Mois) ou
 * **hebdomadaires** (mode « week », Année / Tout temps : 1 point = 1
 * semaine) + ligne d'objectif **en pointillés, tracée en escalier**
 * (M13-C : l'objectif de l'époque — du jour ou du lundi de la semaine),
 * hauteur ~180 px, responsive (mobile).
 *
 * NB (M13-D) : sous happy-dom (render:check) le `ResponsiveContainer`
 * mesure 0 px → la courbe elle-même est validée manuellement ; le check
 * couvre le commutateur, la persistance, l'état vide et le rendu des
 * deux modes (hors Recharts).
 */
export default function SectionChart({
  points,
  mode,
  color,
  sectionType,
  unit,
  kind = 'line',
}: {
  points: ChartPoint[] | WeekChartPoint[]
  /** 'day' = journalier (Mois), 'week' = hebdo (Année / Tout temps). */
  mode: ChartMode
  /** Couleur de la section (défaut = accent). */
  color?: string
  sectionType: SectionType
  unit?: string
  /** M17-D : 'line' = courbe (ligne + aire, défaut) ; 'histogram' = barres. */
  kind?: 'line' | 'histogram'
}) {
  const base = color ?? '#10b981'
  // id de dégradé unique (useId contient des « : » interdits dans url(#…)).
  const gradId = `chartFill${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const dataKey = mode === 'week' ? 'weekStart' : 'date'

  if (!chartHasData(points)) {
    return (
      <p className="section-chart-empty py-8 text-center text-sm text-neutral-400 dark:text-neutral-500">
        {fr.chart.empty}
      </p>
    )
  }

  const hasGoal = chartHasGoal(points)
  // Recharts infère son générique sur le 1ᵉʳ membre de l'union
  // (ChartPoint) → on normalise sur le type commun (date/weekStart optionnels).
  const data = points as ChartPointLike[]

  return (
    <div className="section-chart w-full" style={{ height: 180 }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
          {kind === 'line' && (
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={base} stopOpacity={0.3} />
                <stop offset="100%" stopColor={base} stopOpacity={0.04} />
              </linearGradient>
            </defs>
          )}
          <XAxis
            dataKey={dataKey}
            tickFormatter={(iso: string) => xAxisTickFormat.format(new Date(iso + 'T00:00:00'))}
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
            minTickGap={28}
            padding={{ left: 4, right: 4 }}
          />
          <YAxis
            tickFormatter={(v: number) => formatSectionValue(sectionType, v, unit)}
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            tickLine={false}
            axisLine={false}
            width={58}
            allowDecimals={false}
          />
          <Tooltip
            content={<ChartTooltip mode={mode} sectionType={sectionType} unit={unit} />}
            cursor={
              kind === 'histogram'
                ? { fill: 'rgba(156, 163, 175, 0.12)' }
                : { stroke: '#9ca3af', strokeDasharray: '3 3' }
            }
          />
          {kind === 'histogram' ? (
            // M17-D : histogramme (mêmes points que la courbe, 1 barre = 1
            // jour en « Mois », 1 semaine en « Année »/« Tout temps »).
            <Bar dataKey="total" fill={base} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          ) : (
            <Area
              type="monotone"
              dataKey="total"
              stroke={base}
              strokeWidth={2}
              fill={`url(#${gradId})`}
              dot={false}
              activeDot={{ r: 3 }}
              isAnimationActive={false}
            />
          )}
          {hasGoal && (
            <Line
              type="stepAfter"
              dataKey="goal"
              stroke="#6b7280"
              strokeWidth={1.5}
              strokeDasharray="5 5"
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Libellés X compacts FR : « 27 déc. » (jours ou lundis de semaine). */
const xAxisTickFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })

const tooltipDateFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/** Libellé de semaine : « 5 janvier » (tooltip « Semaine du 5 janvier »). */
const tooltipWeekFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' })

/** Tooltip FR : date longue (jour) ou « Semaine du … » (hebd) + total
 *  (+ objectif de l'époque si défini). */
function ChartTooltip({
  active,
  payload,
  mode,
  sectionType,
  unit,
}: {
  active?: boolean
  payload?: Array<{ payload?: ChartPointLike }>
  mode: ChartMode
  sectionType: SectionType
  unit?: string
}) {
  const point = payload?.[0]?.payload
  if (!active || !point) return null
  const dateISO = mode === 'week' ? point.weekStart : point.date
  const title =
    mode === 'week'
      ? `${fr.heatmap.weekOf} ${tooltipWeekFormat.format(new Date(dateISO + 'T00:00:00'))}`
      : tooltipDateFormat.format(new Date(dateISO + 'T00:00:00'))
  return (
    <div className="rounded-xl border border-neutral-200 bg-white/95 px-3 py-2 text-xs shadow-md dark:border-neutral-700 dark:bg-neutral-900/95">
      <p className="mb-1 font-medium capitalize text-neutral-900 dark:text-neutral-100">{title}</p>
      <p className="text-neutral-600 dark:text-neutral-300">
        {fr.chart.total}:{' '}
        <span className="font-semibold text-neutral-900 dark:text-neutral-100">
          {formatSectionValue(sectionType, point.total, unit)}
        </span>
      </p>
      {point.goal !== null && (
        <p className="text-neutral-600 dark:text-neutral-300">
          {mode === 'week' ? fr.chart.weekGoal : fr.chart.goal}:{' '}
          <span className="font-semibold text-neutral-900 dark:text-neutral-100">
            {formatSectionValue(sectionType, point.goal, unit)}
          </span>
        </p>
      )}
    </div>
  )
}
