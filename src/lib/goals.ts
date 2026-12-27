/**
 * Historique des objectifs (PLAN.md §6-M13-C) — logique pure, testable
 * sans DB. Les repères heatmap « objectif du jour atteint » doivent
 * refléter l'objectif **de l'époque**, pas l'objectif actuel : un
 * changement d'objectif ne doit pas réévaluer les jours passés.
 */
import type { SectionGoal } from '../types/index.ts'

/**
 * Objectif / jour en vigueur à la date `dateISO` ('YYYY-MM-DD') :
 * **dernière ligne** d'historique avec `validFrom ≤ dateISO` ; aucune
 * ligne applicable → repli sur l'objectif **courant** de la section
 * (`currentDaily`).
 *
 * Le repli couvre les bases v1/v2 (montées sans historique) et les
 * imports anciens : aucun rétro-remplissage nécessaire, pas de perte
 * de repères.
 *
 * `history` doit être trié `validFrom` **croissant** (garanti par
 * `listSectionGoals`). Chaque ligne est un **snapshot complet** des
 * objectifs de l'époque : une ligne sans `goalDaily` « efface »
 * l'objectif / jour pour les dates suivantes (jusqu'à une ligne
 * ultérieure).
 */
export function goalOnDate(
  history: SectionGoal[],
  dateISO: string,
  currentDaily?: number,
): number | undefined {
  let goal = currentDaily
  for (const line of history) {
    if (line.validFrom > dateISO) break // tri croissant : rien d'après ne s'applique
    goal = line.goalDaily
  }
  return goal
}
