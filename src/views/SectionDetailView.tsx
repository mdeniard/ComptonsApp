import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { parseISO } from 'date-fns'
import EntryForm from '../components/EntryForm'
import GoalGauges from '../components/GoalGauges'
import Heatmap from '../components/Heatmap'
import HistoryList from '../components/HistoryList'
import { Icon } from '../components/Icon'
import SectionChart, { type ChartMode } from '../components/SectionChart'
import StatsCard from '../components/StatsCard'
import Stopwatch from '../components/Stopwatch'
import { addEntry, db, entriesForSectionRange, getSection, listSectionGoals } from '../db/dexie'
import { useToday } from '../hooks/useToday'
import { fr } from '../i18n/fr'
import { computeStats, computeStreak, sumBetween } from '../lib/aggregate'
import { buildChartData, buildWeeklyChartData } from '../lib/chart'
import { nowHHmm, startOfWeekMonday, toLocalISODate } from '../lib/dates'
import { goalFieldOnDate, goalOnDate } from '../lib/goals'
import {
  buildHeatmapDays,
  buildWeekGrid,
  goalMarkerColor,
  heatmapRange,
  levelColor,
  type Period,
} from '../lib/heatmap'
import { formatSectionValue } from '../lib/format'
import { STORAGE_KEYS } from '../lib/storage'
import { useStore } from '../store/useStore'

/** M13-D : type de graphique de la carte (détail section). */
type ChartType = 'heatmap' | 'chart' | 'histogram'

/** Choix persisté en localStorage (global, pas par section). */
function loadChartType(): ChartType {
  const t = localStorage.getItem(STORAGE_KEYS.chart)
  // M17-D : valeur « histogram » ajoutée (les valeurs existantes restent
  // valides — aucun reset de préférence).
  return t === 'chart' || t === 'histogram' ? t : 'heatmap'
}

const selectedDayFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
})

// M14 : grille hebdomadaire — « Semaine du 5 janvier » + jours de la semaine.
const weekStartFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' })
const weekDayFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric' })

/**
 * Détail d'une section — vue « push » (PLAN.md §5, M5).
 * Heatmap type GitHub + commutateur de période + légende, stats (M8),
 * objectifs (M8), historique paginé (M6 + M11), ajout (M6/M7, chrono M11).
 */
export default function SectionDetailView({ sectionId }: { sectionId: number }) {
  const closeSection = useStore((s) => s.closeSection)
  // M11 (revue M7) : un chrono en cours pour CETTE section → bouton ⏱ allumé.
  const stopwatchRunning = useStore((s) => s.stopwatch?.sectionId === sectionId)
  const [period, setPeriod] = useState<Period>('year')
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  // M14 : semaine sélectionnée (mode Année / Tout temps) — lundi ISO.
  const [selectedWeek, setSelectedWeek] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [stopwatchOpen, setStopwatchOpen] = useState(false)
  // M13-A : historique replié par défaut à chaque ouverture de la vue
  // (composant remonté à chaque « push » → l'état repart de false).
  const [historyOpen, setHistoryOpen] = useState(false)
  // M13-D : type de graphique (heatmap | courbe) — persisté, global.
  const [chartType, setChartType] = useState<ChartType>(loadChartType)

  const section = useLiveQuery(async () => (await getSection(sectionId)) ?? null, [sectionId])
  // M11 (revue M3) : date du jour réactive (passe minuit / retour au foreground).
  const today = useToday()

  // Toutes les entrées de la section (historique M6), plus récente en premier.
  const entries = useLiveQuery(async () => {
    return db.entries.where('sectionId').equals(sectionId).reverse().toArray()
  }, [sectionId])

  // M13-C : historique des objectifs (trié validFrom croissant) — les
  // repères heatmap reflètent l'objectif **de l'époque**, pas l'actuel.
  const goalHistory = useLiveQuery(() => listSectionGoals(sectionId), [sectionId])

  // Totaux journaliers (PLAN.md §7 « Performance ») :
  // - mois / trimestre / année → période visible uniquement (requête DB, indexée) ;
  // - « Tout temps » (M12-B) → historique **complet** agrégé en mémoire depuis
  //   les `entries` déjà chargées pour l'historique (zéro requête DB en plus).
  const totalsByDate = useLiveQuery(async () => {
    const source =
      period === 'all'
        ? entries
        : await entriesForSectionRange(sectionId, heatmapRange(period).startISO, today)
    if (source === undefined) return undefined
    const map = new Map<string, number>()
    for (const e of source) {
      map.set(e.date, (map.get(e.date) ?? 0) + e.value)
    }
    return map
  }, [sectionId, period, today, entries])

  const loading =
    section === undefined ||
    totalsByDate === undefined ||
    entries === undefined ||
    goalHistory === undefined
  if (loading) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 p-6 text-center text-sm text-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-500">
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
          className="-ml-1 flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium text-neutral-500 transition-colors active:bg-neutral-100 dark:text-neutral-400 dark:active:bg-neutral-800"
        >
          ← {fr.a11y.back}
        </button>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">{fr.sectionDetail.notFound}</p>
      </div>
    )
  }

  // M12-B — 1ʳᵉ entrée de la section, **sans requête DB** : dernier élément
  // du tableau `entries` (trié décroissant). null = aucune entrée.
  const firstEntryDate = entries.length > 0 ? entries[entries.length - 1].date : null
  // M13-C : repère « objectif atteint » = total ≥ objectif **en vigueur à
  // chaque date** (historique des objectifs) ; sans ligne d'historique →
  // repli sur l'objectif courant (bases v1/v2, imports anciens).
  // Référence « maintenant » commune à la heatmap et à la courbe
  // (une seule lecture par rendu — avertissement purity unique).
  const now = new Date()
  const days = buildHeatmapDays(
    totalsByDate,
    (iso) => goalOnDate(goalHistory, iso, section.goalDaily),
    period,
    now,
    firstEntryDate,
  )
  // M13-D : série de la courbe (mêmes fenêtre et resolveur d'objectif que
  // la heatmap — la courbe est une **alternative** de rendu, pas une
  // autre agrégation).
  // M15-C : agrégation **automatique** selon la période — « Mois » =
  // journalier (inchangé) ; « Année » / « Tout temps » = hebdo (1 point =
  // 1 semaine, objectif / semaine en vigueur le lundi de la semaine).
  const chartMode: ChartMode = period === 'month' ? 'day' : 'week'
  const chartPoints =
    chartMode === 'day'
      ? buildChartData(
          totalsByDate,
          (iso) => goalOnDate(goalHistory, iso, section.goalDaily),
          period,
          now,
          firstEntryDate,
        )
      : buildWeeklyChartData(
          totalsByDate,
          (weekStartISO) =>
            goalFieldOnDate(goalHistory, weekStartISO, 'goalWeekly', section.goalWeekly),
          period,
          now,
          firstEntryDate,
        )
  // M14 : grille **hebdomadaire** pour « Année » / « Tout temps » (1 case =
  // 1 semaine) ; « Mois » = grille quotidienne M13-B (inchangée). Mêmes
  // fenêtre et resolveur d'objectif que la quotidienne.
  const weekGrid =
    period === 'month'
      ? null
      : buildWeekGrid(
          totalsByDate,
          (iso) => goalOnDate(goalHistory, iso, section.goalDaily),
          period,
          now,
          firstEntryDate,
        )
  const selectedWeekCell = selectedWeek
    ? weekGrid?.blocks.flatMap((b) => b.weeks).find((w) => w.weekStart === selectedWeek)
    : undefined
  const periodTotal = days.reduce((t, d) => (d.inFuture ? t : t + d.total), 0)
  const selectedDay = selectedDate ? days.find((d) => d.date === selectedDate) : undefined

  // M8 — Statistiques sur la période visible (totaux déjà agrégés ci-dessus).
  const stats = computeStats(totalsByDate)
  // M8 — Série en cours : sur l'ensemble des dates ayant des entrées
  // (déjà chargées en mémoire pour l'historique, pas de requête en plus).
  // M12-A : simple appel de fonction (PAS un hook) — légal après les early
  // returns ci-dessus. Le useMemo était inefficace de toute façon (`entries`
  // est un nouveau tableau à chaque update de liveQuery) et provoquait une
  // violation des rules of hooks → écran noir au clic sur une section.
  const streak = computeStreak(new Set(entries.map((e) => e.date)), today)
  // M8 — Totaux courants pour les jauges d'objectifs (jour / semaine / mois en cours).
  // La semaine commence le lundi (semaine française) ; le mois le 1er.
  const weekStart = toLocalISODate(startOfWeekMonday(parseISO(today)))
  const monthStart = today.slice(0, 8) + '01'
  const dayTotal = totalsByDate.get(today) ?? 0
  const weekTotal = sumBetween(totalsByDate, weekStart, today)
  const monthTotal = sumBetween(totalsByDate, monthStart, today)

  return (
    <div className="space-y-4">
      {/* En-tête : retour + identité de la section */}
      <header className="flex items-center gap-3">
        <button
          type="button"
          aria-label={fr.a11y.back}
          onClick={closeSection}
          className="-ml-1 flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 transition-colors active:bg-neutral-100 dark:text-neutral-400 dark:active:bg-neutral-800"
        >
          {/* M17-A : SVG (glyphe texte « ← » non centré visuellement). */}
          <Icon name="back" size={20} />
        </button>
        <span className="text-3xl" aria-hidden="true">
          {section.icon ?? '🔢'}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-neutral-900 dark:text-neutral-100">
            {section.name}
          </h1>
          <p className="text-xs text-neutral-400 dark:text-neutral-500">
            {fr.types[section.type]}
            {section.unit ? ` · ${section.unit}` : ''}
          </p>
        </div>
      </header>

      {/* Carte heatmap */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {fr.heatmap.total} : {formatSectionValue(section.type, periodTotal, section.unit)}
            </h2>
            <p className="text-xs capitalize text-neutral-400 dark:text-neutral-500">
              {fr.periods[period]}
            </p>
          </div>
          {/* Revue M5 n°1 : reset propre de la sélection au changement de période */}
          <PeriodSwitch
            period={period}
            onChange={(p) => {
              setPeriod(p)
              setSelectedDate(null)
              setSelectedWeek(null)
            }}
          />
        </div>

        {/* M13-D : commutateur Heatmap | Courbe (choix persisté, global) */}
        <div className="mb-3">
          <ChartSwitch
            value={chartType}
            onChange={(t) => {
              setChartType(t)
              localStorage.setItem(STORAGE_KEYS.chart, t)
            }}
          />
        </div>

        {chartType === 'chart' || chartType === 'histogram' ? (
          <SectionChart
            points={chartPoints}
            mode={chartMode}
            color={section.color}
            sectionType={section.type}
            unit={section.unit}
            // M17-D : courbe (ligne + aire) ou histogramme (barres).
            kind={chartType === 'histogram' ? 'histogram' : 'line'}
          />
        ) : (
          <>
            <Heatmap
              days={days}
              weekGrid={weekGrid}
              section={section}
              selectedDate={selectedDate}
              selectedWeek={selectedWeek}
              onSelect={setSelectedDate}
              onSelectWeek={setSelectedWeek}
            />

            <Legend color={section.color} weekly={weekGrid != null} />

            {/* Jour sélectionné (tap sur un carré) — revue M5 n°2 : libellé affiché */}
            {selectedDay && (
              <div className="mt-3 rounded-xl bg-neutral-50 px-3 py-2 dark:bg-neutral-800/60">
                <p className="text-[10px] font-medium uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
                  {fr.heatmap.selectedDay}
                </p>
                <p className="text-sm text-neutral-700 dark:text-neutral-200">
                  <span className="font-medium capitalize">
                    {selectedDayFormat.format(new Date(selectedDay.date + 'T00:00:00'))}
                  </span>
                  {' — '}
                  {selectedDay.total > 0
                    ? formatSectionValue(section.type, selectedDay.total, section.unit)
                    : fr.heatmap.noValue}
                  {selectedDay.goalReached && (
                    <span className="ml-1.5 font-medium text-accent-dark dark:text-accent">
                      · {fr.heatmap.goalReached} ✓
                    </span>
                  )}
                </p>
              </div>
            )}

            {/* M14 : semaine sélectionnée (tap sur une case — Année / Tout temps) */}
            {selectedWeekCell && (
              <div className="week-selection mt-3 rounded-xl bg-neutral-50 px-3 py-2 dark:bg-neutral-800/60">
                <p className="text-[10px] font-medium uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
                  {fr.heatmap.selectedWeek}
                </p>
                <p className="text-sm text-neutral-700 dark:text-neutral-200">
                  <span className="font-medium">
                    {fr.heatmap.weekOf}{' '}
                    {weekStartFormat.format(new Date(selectedWeekCell.weekStart + 'T00:00:00'))}
                  </span>
                  {' — '}
                  {selectedWeekCell.total > 0
                    ? formatSectionValue(section.type, selectedWeekCell.total, section.unit)
                    : fr.heatmap.noValue}
                </p>
                <ul className="mt-1.5 space-y-0.5">
                  {selectedWeekCell.days.map((d) => (
                    <li
                      key={d.date}
                      className="flex items-baseline justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-300"
                    >
                      <span className="capitalize">
                        {weekDayFormat.format(new Date(d.date + 'T00:00:00'))}
                      </span>
                      <span className="whitespace-nowrap">
                        {d.total > 0
                          ? formatSectionValue(section.type, d.total, section.unit)
                          : '—'}
                        {d.goalReached && (
                          <span className="ml-1 font-medium text-accent-dark dark:text-accent">
                            ✓
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </section>

      {/* Statistiques (M8) — sur la période visible, comme la heatmap */}
      <StatsCard section={section} stats={stats} streak={streak} period={period} />

      {/* Objectifs jour / semaine / mois (M8) */}
      <GoalGauges
        section={section}
        dayTotal={dayTotal}
        weekTotal={weekTotal}
        monthTotal={monthTotal}
      />

      {/* Historique des entrées (M6) */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold text-neutral-900 dark:text-neutral-100">
            {fr.history.title}
          </h2>
          <div className="flex gap-2">
            {section.type === 'duration' && (
              <button
                type="button"
                onClick={() => {
                  setStopwatchOpen((o) => !o)
                  setAddOpen(false)
                }}
                aria-pressed={stopwatchRunning}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  stopwatchRunning
                    ? 'bg-accent text-white'
                    : 'bg-neutral-100 text-neutral-700 active:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:active:bg-neutral-700'
                }`}
              >
                ⏱ {fr.stopwatch.title}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setAddOpen((o) => !o)
                setStopwatchOpen(false)
              }}
              className="rounded-full bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-dark transition-colors active:bg-accent active:text-white dark:bg-accent/15 dark:text-accent dark:active:bg-accent dark:active:text-white"
            >
              + {fr.history.addEntry}
            </button>
          </div>
        </div>

        {stopwatchOpen && (
          <div className="mb-3">
            <Stopwatch
              sectionId={sectionId}
              onComplete={(seconds) => {
                void addEntry({
                  sectionId,
                  date: today,
                  time: nowHHmm(),
                  value: seconds, // secondes exactes (rappel revue M3)
                })
                setStopwatchOpen(false)
              }}
            />
          </div>
        )}

        {addOpen && (
          <div className="mb-3">
            <EntryForm
              section={section}
              date={today}
              onSave={(data) => {
                void addEntry({ sectionId, date: today, ...data })
                setAddOpen(false)
              }}
              onCancel={() => setAddOpen(false)}
            />
          </div>
        )}

        {entries === undefined ? (
          <p className="py-4 text-center text-sm text-neutral-400 dark:text-neutral-500">
            {fr.today.loading}
          </p>
        ) : entries.length === 0 ? (
          <p className="py-4 text-center text-sm text-neutral-400 dark:text-neutral-500">
            {fr.history.empty}
          </p>
        ) : (
          // M13-A : la liste est repliée par défaut ; le bouton déplie /
          // replie. L'ajout d'entrée (en-tête de carte) reste accessible.
          <>
            <button
              type="button"
              onClick={() => setHistoryOpen((o) => !o)}
              aria-expanded={historyOpen}
              className="w-full rounded-xl border border-dashed border-neutral-200 py-2.5 text-sm font-medium text-neutral-500 transition-colors active:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-400 dark:active:bg-neutral-800"
            >
              {historyOpen ? fr.history.hide : fr.history.showCount(entries.length)}
            </button>
            {historyOpen && (
              <div className="mt-3">
                <HistoryList section={section} entries={entries} />
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function PeriodSwitch({ period, onChange }: { period: Period; onChange: (p: Period) => void }) {
  // M13-A : 3 périodes (Trimestre retiré — plus d'espace sur mobile).
  const options: Period[] = ['month', 'year', 'all']
  return (
    <div
      className="flex shrink-0 rounded-xl bg-neutral-100 p-0.5 dark:bg-neutral-800"
      role="tablist"
    >
      {options.map((p) => (
        <button
          key={p}
          type="button"
          role="tab"
          aria-selected={period === p}
          onClick={() => onChange(p)}
          className={`rounded-[10px] px-2.5 py-1.5 text-xs font-medium transition-colors ${
            period === p
              ? 'bg-white text-neutral-900 shadow-sm dark:bg-neutral-700 dark:text-neutral-100'
              : 'text-neutral-500 dark:text-neutral-400'
          }`}
        >
          {fr.periods[p]}
        </button>
      ))}
    </div>
  )
}

/** M13-D : commutateur de type de graphique (Heatmap | Courbe |
 *  Histogramme — M17-D), persisté. */
function ChartSwitch({ value, onChange }: { value: ChartType; onChange: (t: ChartType) => void }) {
  const options: Array<[ChartType, string]> = [
    ['heatmap', fr.chart.heatmap],
    ['chart', fr.chart.curve],
    ['histogram', fr.chart.histogram],
  ]
  return (
    <div
      className="flex w-fit shrink-0 rounded-xl bg-neutral-100 p-0.5 dark:bg-neutral-800"
      role="tablist"
      aria-label={fr.chart.typeLabel}
    >
      {options.map(([t, label]) => (
        <button
          key={t}
          type="button"
          role="tab"
          aria-selected={value === t}
          onClick={() => onChange(t)}
          className={`rounded-[10px] px-2.5 py-1.5 text-xs font-medium transition-colors ${
            value === t
              ? 'bg-white text-neutral-900 shadow-sm dark:bg-neutral-700 dark:text-neutral-100'
              : 'text-neutral-500 dark:text-neutral-400'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function Legend({ color, weekly }: { color?: string; weekly?: boolean }) {
  const base = color ?? '#10b981'
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-neutral-400 dark:text-neutral-500">
      <span className="flex items-center gap-1">
        {fr.heatmap.less}
        <span className="flex gap-[3px]">
          {[0, 1, 2, 3, 4].map((l) => (
            <span
              key={l}
              className={`inline-block h-[11px] w-[11px] rounded-[3px] ${
                l === 0 ? 'bg-neutral-200 dark:bg-neutral-800' : ''
              }`}
              style={l === 0 ? undefined : { background: levelColor(l, base) }}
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
        {weekly ? fr.heatmap.weekGoalLegend : fr.heatmap.goalLegend}
      </span>
    </div>
  )
}
