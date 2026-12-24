/**
 * Agrégations de statistiques (PLAN.md §4 `lib/aggregate.ts`, §6-M8).
 *
 * Principe (PLAN.md §7 « Performance ») : les agrégats total / moyenne /
 * record portent sur la **période visible** (totaux journaliers déjà
 * calculés pour la heatmap), pas sur tout l'historique.
 *
 * La **série en cours** est par nature une propriété de l'historique :
 * elle se calcule sur l'ensemble des dates ayant des entrées (déjà
 * chargées en mémoire pour l'historique M6) — pas de requête DB additionnelle.
 */
import { shiftDate } from './dates'

/** Agrégats d'une période (à partir des totaux journaliers). */
export interface SectionStats {
  /** Somme des totaux journaliers de la période. */
  total: number
  /** Moyenne **par jour actif** (null si aucun jour actif). */
  average: number | null
  /** Meilleur jour de la période (null si aucun jour actif). */
  record: { value: number; date: string } | null
  /** Nombre de jours avec une valeur > 0. */
  activeDays: number
}

/**
 * Calcule total / moyenne / record / jours actifs à partir des totaux
 * journaliers (clé = date locale 'YYYY-MM-DD').
 */
export function computeStats(totalsByDate: Map<string, number>): SectionStats {
  let total = 0
  let activeDays = 0
  let record: SectionStats['record'] = null
  for (const [date, value] of totalsByDate) {
    if (value <= 0) continue
    total += value
    activeDays += 1
    if (record == null || value > record.value) record = { value, date }
  }
  return {
    total,
    average: activeDays > 0 ? total / activeDays : null,
    record,
    activeDays,
  }
}

/**
 * Série en cours : nombre de jours consécutifs, se terminant **aujourd'hui**
 * (ou **hier** si aujourd'hui n'a pas encore d'entrée — la série n'est pas
 * cassée tant que la journée n'est pas finie), ayant au moins une entrée.
 */
export function computeStreak(
  datesWithEntries: Set<string>,
  today: string,
  maxDays = 3660,
): number {
  let cursor = datesWithEntries.has(today) ? today : shiftDate(today, -1)
  let streak = 0
  while (streak < maxDays && datesWithEntries.has(cursor)) {
    streak += 1
    cursor = shiftDate(cursor, -1)
  }
  return streak
}

/**
 * Somme des totaux journaliers sur l'intervalle [from, to] **inclus**
 * (les dates 'YYYY-MM-DD' se comparent correctement en ordre lexicographique).
 */
export function sumBetween(totalsByDate: Map<string, number>, from: string, to: string): number {
  let sum = 0
  for (const [date, value] of totalsByDate) {
    if (date >= from && date <= to) sum += value
  }
  return sum
}
