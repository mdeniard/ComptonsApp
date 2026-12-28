/**
 * Courbe de progression (PLAN.md §6-M13-D) — logique pure, testable sans
 * DB ni rendu. La courbe affiche les **totaux journaliers** sur la même
 * fenêtre que la heatmap (M5/M12-B) + la **ligne d'objectif en escalier**
 * (historique des objectifs, M13-C).
 */
import { addDaysDate, toLocalISODate } from './dates.ts'
import { heatmapRange, heatmapRangeAll, type Period } from './heatmap.ts'

/** Un jour de la courbe : total du jour + objectif en vigueur le jour-là. */
export interface ChartPoint {
  /** 'YYYY-MM-DD' (date locale). */
  date: string
  /** Total du jour (0 si aucune entrée). */
  total: number
  /** Objectif / jour en vigueur ce jour-là (M13-C) ; null = aucun objectif. */
  goal: number | null
}

/**
 * Série de la courbe sur la période visible — même fenêtre que
 * `buildHeatmapDays` (Mois/Année alignées sur les lundis, « Tout temps »
 * borné par la 1ʳᵉ entrée et plafonné à MAX_ALL_WEEKS).
 *
 * @param totalsByDate totaux journaliers déjà agrégés (comme la heatmap).
 * @param goalOnDay objectif en vigueur à une date (cf. `goalOnDate`).
 * @param firstEntryDate 1ʳᵉ entrée de la section (période « all »).
 */
export function buildChartData(
  totalsByDate: Map<string, number>,
  goalOnDay: (dateISO: string) => number | undefined,
  period: Period,
  ref: Date = new Date(),
  firstEntryDate: string | null = null,
): ChartPoint[] {
  const { start, end } =
    period === 'all' ? heatmapRangeAll(firstEntryDate, ref) : heatmapRange(period, ref)
  const points: ChartPoint[] = []
  for (let d = start; d <= end; d = addDaysDate(d, 1)) {
    const iso = toLocalISODate(d)
    points.push({
      date: iso,
      total: totalsByDate.get(iso) ?? 0,
      goal: goalOnDay(iso) ?? null,
    })
  }
  return points
}

/** État vide de la courbe : aucune entrée sur la période visible. */
export function chartHasData(points: Array<{ total: number }>): boolean {
  return points.some((p) => p.total > 0)
}

/** La ligne d'objectif est-elle affichable (au moins un jour/semaine avec objectif) ? */
export function chartHasGoal(points: Array<{ goal: number | null }>): boolean {
  return points.some((p) => p.goal !== null)
}

/* ------------------------------------------------------------------ */
/* Agrégation hebdomadaire — M15-C (périodes « Année » / « Tout temps ») */
/* ------------------------------------------------------------------ */

/** Une semaine de la courbe (M15-C) : total de la semaine + objectif /
 *  semaine en vigueur **le lundi** de la semaine (convention : chaque
 *  semaine est comparée à l'objectif en vigueur au début de la semaine). */
export interface WeekChartPoint {
  /** 'YYYY-MM-DD' (date locale) — le lundi de la semaine. */
  weekStart: string
  /** Total de la semaine (somme des 7 jours, 0 si aucune entrée). */
  total: number
  /** Objectif / semaine en vigueur ce lundi-là (M13-C) ; null = aucun. */
  goal: number | null
}

/**
 * Série **hebdomadaire** de la courbe (PLAN.md §6-M15-C) — 1 point =
 * 1 semaine, pour lisibilité sur « Année » / « Tout temps » (la courbe
 * journalière ~365 points était illisible). Même fenêtre que la
 * journalière (`heatmapRange` / `heatmapRangeAll`, départ sur un lundi) ;
 * les semaines sont toujours des blocs complets lun→dim (les jours avant
 * la 1ʳᵉ entrée ou après aujourd'hui comptent 0).
 *
 * @param totalsByDate totaux journaliers déjà agrégés (comme la heatmap).
 * @param goalOnWeekStart objectif / semaine en vigueur à un lundi ISO.
 * @param firstEntryDate 1ʳᵉ entrée de la section (période « all »).
 *
 * @throws si `period === 'month'` (mode journalier — `buildChartData`).
 */
export function buildWeeklyChartData(
  totalsByDate: Map<string, number>,
  goalOnWeekStart: (weekStartISO: string) => number | undefined,
  period: Period,
  ref: Date = new Date(),
  firstEntryDate: string | null = null,
): WeekChartPoint[] {
  if (period === 'month') {
    throw new Error("buildWeeklyChartData : période 'month' non supportée (courbe journalière).")
  }
  const { start, end } =
    period === 'year' ? heatmapRange('year', ref) : heatmapRangeAll(firstEntryDate, ref)
  const points: WeekChartPoint[] = []
  for (let d = start; d <= end; d = addDaysDate(d, 7)) {
    const weekStartISO = toLocalISODate(d)
    let total = 0
    for (let i = 0; i < 7; i++) {
      total += totalsByDate.get(toLocalISODate(addDaysDate(d, i))) ?? 0
    }
    points.push({
      weekStart: weekStartISO,
      total,
      goal: goalOnWeekStart(weekStartISO) ?? null,
    })
  }
  return points
}
