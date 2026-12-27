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
export function chartHasData(points: ChartPoint[]): boolean {
  return points.some((p) => p.total > 0)
}

/** La ligne d'objectif est-elle affichable (au moins un jour avec objectif) ? */
export function chartHasGoal(points: ChartPoint[]): boolean {
  return points.some((p) => p.goal !== null)
}
