/**
 * Historique des objectifs (PLAN.md §6-M13-C) — logique pure, testable
 * sans DB. Les repères heatmap « objectif du jour atteint » doivent
 * refléter l'objectif **de l'époque**, pas l'objectif actuel : un
 * changement d'objectif ne doit pas réévaluer les jours passés.
 *
 * M15-C : généralisation à un champ d'objectif quelconque (jour /
 * semaine / mois) — la courbe hebdo (Année / Tout temps) compare chaque
 * semaine à l'objectif / semaine en vigueur **son lundi**.
 */
import type { SectionGoal } from '../types/index.ts'

/** Champ d'objectif d'une section (snapshot de l'époque). */
export type GoalField = 'goalDaily' | 'goalWeekly' | 'goalMonthly'

/**
 * Objectif `field` en vigueur à la date `dateISO` ('YYYY-MM-DD') :
 * **dernière ligne** d'historique avec `validFrom ≤ dateISO` ; aucune
 * ligne applicable → repli sur la valeur **courante** `current`.
 *
 * Le repli couvre les bases v1/v2 (montées sans historique) et les
 * imports anciens : aucun rétro-remplissage nécessaire, pas de perte
 * de repères.
 *
 * `history` doit être trié `validFrom` **croissant** (garanti par
 * `listSectionGoals`). Chaque ligne est un **snapshot complet** des
 * objectifs de l'époque : une ligne sans ce champ « efface » l'objectif
 * pour les dates suivantes (jusqu'à une ligne ultérieure).
 */
export function goalFieldOnDate(
  history: SectionGoal[],
  dateISO: string,
  field: GoalField,
  current?: number,
): number | undefined {
  let goal = current
  for (const line of history) {
    if (line.validFrom > dateISO) break // tri croissant : rien d'après ne s'applique
    goal = line[field]
  }
  return goal
}

/**
 * Objectif / jour en vigueur à la date `dateISO` — API M13-C inchangée
 * (wrapper `goalDaily` de `goalFieldOnDate`).
 */
export function goalOnDate(
  history: SectionGoal[],
  dateISO: string,
  currentDaily?: number,
): number | undefined {
  return goalFieldOnDate(history, dateISO, 'goalDaily', currentDaily)
}
