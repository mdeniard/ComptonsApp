/**
 * Formatage des nombres, durées et unités (PLAN.md §4, §7).
 *
 * Règles :
 * - Les durées sont stockées en **secondes** et affichées en `h min` ou `min s`
 *   selon la grandeur.
 * - Nombres formatés en français (fr-FR) : « 1 250 », virgule décimale.
 */
import type { SectionType } from '../types'

const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })

/** Nombre formaté à la française : 1250 → « 1 250 ». */
export function formatNumber(value: number): string {
  return nf.format(value)
}

/**
 * Durée (en secondes) → « 45 s », « 5 min », « 5 min 30 s », « 1 h 05 min ».
 */
export function formatDuration(totalSeconds: number): string {
  const s = Math.round(totalSeconds)
  if (s < 60) return `${s} s`
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) {
    return m > 0 ? `${h} h ${String(m).padStart(2, '0')} min` : `${h} h`
  }
  return sec > 0 ? `${m} min ${sec} s` : `${m} min`
}

/**
 * Valeur d'une section (total ou entrée) affichée avec son unité :
 * « 22 reps », « 5 min », « 1 250 cl ».
 */
export function formatSectionValue(type: SectionType, value: number, unit?: string): string {
  if (type === 'duration') return formatDuration(value)
  const u = unit ? ` ${unit}` : ''
  return `${formatNumber(value)}${u}`
}
