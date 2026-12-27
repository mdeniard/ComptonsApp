import { useId } from 'react'
import {
  Area,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { fr } from '../i18n/fr'
import { chartHasData, chartHasGoal, type ChartPoint } from '../lib/chart'
import { formatSectionValue } from '../lib/format'
import type { SectionType } from '../types'

/**
 * Courbe de progression (PLAN.md §6-M13-D) — Recharts.
 * Totaux journaliers (aire + ligne, couleur de la section) + ligne
 * d'objectif **en pointillés, tracée en escalier** (M13-C : l'objectif
 * en vigueur à chaque jour), hauteur ~180 px, responsive (mobile).
 *
 * NB (M13-D) : sous happy-dom (render:check) le `ResponsiveContainer`
 * mesure 0 px → la courbe elle-même est validée manuellement ; le check
 * couvre le commutateur, la persistance et l'état vide (hors Recharts).
 */
export default function SectionChart({
  points,
  color,
  sectionType,
  unit,
}: {
  points: ChartPoint[]
  /** Couleur de la section (défaut = accent). */
  color?: string
  sectionType: SectionType
  unit?: string
}) {
  const base = color ?? '#10b981'
  // id de dégradé unique (useId contient des « : » interdits dans url(#…)).
  const gradId = `chartFill${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  if (!chartHasData(points)) {
    return (
      <p className="section-chart-empty py-8 text-center text-sm text-neutral-400 dark:text-neutral-500">
        {fr.chart.empty}
      </p>
    )
  }

  const hasGoal = chartHasGoal(points)

  return (
    <div className="section-chart w-full" style={{ height: 180 }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={points} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={base} stopOpacity={0.3} />
              <stop offset="100%" stopColor={base} stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="date"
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
            content={<ChartTooltip sectionType={sectionType} unit={unit} />}
            cursor={{ stroke: '#9ca3af', strokeDasharray: '3 3' }}
          />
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

/** Libellés X compacts FR : « 27 déc. ». */
const xAxisTickFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })

const tooltipDateFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/** Tooltip FR : date longue + total du jour (+ objectif de l'époque si défini). */
function ChartTooltip({
  active,
  payload,
  sectionType,
  unit,
}: {
  active?: boolean
  payload?: Array<{ payload?: ChartPoint }>
  sectionType: SectionType
  unit?: string
}) {
  const point = payload?.[0]?.payload
  if (!active || !point) return null
  return (
    <div className="rounded-xl border border-neutral-200 bg-white/95 px-3 py-2 text-xs shadow-md dark:border-neutral-700 dark:bg-neutral-900/95">
      <p className="mb-1 font-medium capitalize text-neutral-900 dark:text-neutral-100">
        {tooltipDateFormat.format(new Date(point.date + 'T00:00:00'))}
      </p>
      <p className="text-neutral-600 dark:text-neutral-300">
        {fr.chart.total} :{' '}
        <span className="font-semibold text-neutral-900 dark:text-neutral-100">
          {formatSectionValue(sectionType, point.total, unit)}
        </span>
      </p>
      {point.goal !== null && (
        <p className="text-neutral-600 dark:text-neutral-300">
          {fr.chart.goal} :{' '}
          <span className="font-semibold text-neutral-900 dark:text-neutral-100">
            {formatSectionValue(sectionType, point.goal, unit)}
          </span>
        </p>
      )}
    </div>
  )
}
