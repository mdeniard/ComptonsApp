/**
 * Helpers de dates — TOUJOURS en date locale (PLAN.md §7).
 * Format de jour : 'YYYY-MM-DD' (jamais d'UTC, pour éviter les décalages de jour).
 */
import { addDays, format, parseISO } from 'date-fns'

/** Date locale au format 'YYYY-MM-DD' (aujourd'hui par défaut). */
export function toLocalISODate(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd')
}

/** Aujourd'hui au format 'YYYY-MM-DD'. */
export function todayISO(): string {
  return toLocalISODate()
}

/** Décale une date 'YYYY-MM-DD' de `days` jours (négatif = passé). */
export function shiftDate(iso: string, days: number): string {
  return format(addDays(parseISO(iso), days), 'yyyy-MM-dd')
}

/** Horaire courant au format 'HH:mm'. */
export function nowHHmm(date: Date = new Date()): string {
  return format(date, 'HH:mm')
}

/** Combine une date 'YYYY-MM-DD' et un horaire 'HH:mm' en timestamp (ms). */
export function dateAndTimeToMs(dateISO: string, timeHHmm: string): number {
  const [hh, mm] = timeHHmm.split(':').map(Number)
  const d = parseISO(dateISO)
  d.setHours(hh ?? 0, mm ?? 0, 0, 0)
  return d.getTime()
}
