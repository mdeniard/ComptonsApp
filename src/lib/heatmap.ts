/**
 * Logique de la heatmap type GitHub (PLAN.md §4/§6-M5/§7).
 *
 * Règles (PLAN.md §7, validées) :
 * - intensité = valeur / **max de la période visible** (4 niveaux, style GitHub)
 * - **repère distinct** pour « objectif du jour atteint »
 * - agréger uniquement sur la période visible (pas tout l'historique)
 */
import { parseISO } from 'date-fns'
import { addDaysDate, beginOfDay, startOfWeekMonday, toLocalISODate } from './dates.ts'

/**
 * Période affichée (commutateur Mois / Année / Tout temps).
 * M13-A : « Trimestre » retiré (revue v1.1 — 3 périodes suffisent).
 */
export type Period = 'month' | 'year' | 'all'

/**
 * Plafond de la fenêtre heatmap « Tout temps » (M12-B) : 156 semaines
 * (3 ans). Les **stats** restent 100 % all time ; seul l'affichage heatmap
 * est borné (grille ≤ ~157 colonnes, perf garantie). *(Validé, revue v1.)*
 */
export const MAX_ALL_WEEKS = 156

/** Un jour de la heatmap (un carré). */
export interface HeatmapDay {
  /** Date locale 'YYYY-MM-DD'. */
  date: string
  /** Total du jour (somme des entrées, unité de base). */
  total: number
  /** Objectif du jour atteint (total >= goalDaily > 0). */
  goalReached: boolean
  /** Jour après aujourd'hui (semaine en cours non terminée) : rendue vide. */
  inFuture: boolean
}

export interface HeatmapRange {
  /** Lundi qui précède (ou est) le début de période. */
  start: Date
  /** Dimanche de la semaine contenant aujourd'hui. */
  end: Date
  /** Début de période au format ISO (pour la requête DB). */
  startISO: string
}

/**
 * Plages de périodes : le 1er du mois / de l'année → aujourd'hui
 * (M13-A : « Trimestre » retiré). La grille démarre le lundi de la semaine
 * de début et s'arrête au dimanche de la semaine en cours (comme GitHub).
 */
export function heatmapRange(period: Period, ref: Date = new Date()): HeatmapRange {
  const today = beginOfDay(ref)
  let start: Date
  if (period === 'year') {
    start = new Date(today.getFullYear(), 0, 1)
  } else {
    start = new Date(today.getFullYear(), today.getMonth(), 1)
  }
  start = startOfWeekMonday(start)
  const end = addDaysDate(startOfWeekMonday(today), 6)
  return { start, end, startISO: toLocalISODate(start) }
}

/**
 * Fenêtre de la période « Tout temps » (M12-B) : **1ʳᵉ entrée de la section**
 * (plafonnée à `MAX_ALL_WEEKS` semaines avant aujourd'hui) → aujourd'hui.
 * Aucune entrée → se comporte comme `'year'` (1er janvier → aujourd'hui).
 *
 * `firstEntryDate` ('YYYY-MM-DD') est connue **sans requête DB** : c'est le
 * dernier élément du tableau `entries` déjà chargé en mémoire dans
 * SectionDetailView (trié décroissant).
 *
 * Alignement lundi/dimanche et fin de fenêtre identiques aux autres périodes.
 */
export function heatmapRangeAll(
  firstEntryDate: string | null,
  ref: Date = new Date(),
): HeatmapRange {
  if (firstEntryDate == null) return heatmapRange('year', ref)
  const today = beginOfDay(ref)
  const floor = addDaysDate(today, -MAX_ALL_WEEKS * 7) // plafond : 3 ans
  const first = beginOfDay(parseISO(firstEntryDate))
  const capped = first < floor ? floor : first
  const start = startOfWeekMonday(capped)
  const end = addDaysDate(startOfWeekMonday(today), 6)
  return { start, end, startISO: toLocalISODate(start) }
}

/**
 * Construit la liste des jours de la grille (chaque jour = un carré)
 * à partir des totaux journaliers déjà agrégés.
 *
 * En période `'all'`, la fenêtre est bornée par la 1ʳᵉ entrée de la section
 * (`firstEntryDate`, cf. `heatmapRangeAll`) — les totaux transmis peuvent
 * couvrir l'historique complet (stats all time) sans que la grille déborde.
 *
 * M13-C : `goalDaily` peut être une **fonction** (objectif en vigueur **à
 * chaque date** — historique des objectifs, cf. `goalOnDate`) ; un simple
 * nombre = objectif unique sur toute la période (comportement antérieur).
 */
export function buildHeatmapDays(
  totalsByDate: Map<string, number>,
  goalDaily: number | undefined | ((dateISO: string) => number | undefined),
  period: Period,
  ref: Date = new Date(),
  firstEntryDate: string | null = null,
): HeatmapDay[] {
  const { start, end } =
    period === 'all' ? heatmapRangeAll(firstEntryDate, ref) : heatmapRange(period, ref)
  const todayISO = toLocalISODate(ref)
  const days: HeatmapDay[] = []
  for (let d = start; d <= end; d = addDaysDate(d, 1)) {
    const iso = toLocalISODate(d)
    const total = totalsByDate.get(iso) ?? 0
    const goal = typeof goalDaily === 'function' ? goalDaily(iso) : goalDaily
    days.push({
      date: iso,
      total,
      goalReached: goal != null && goal > 0 && total >= goal,
      inFuture: iso > todayISO,
    })
  }
  return days
}

/**
 * Niveaux d'intensité 0..4 (0 = aucun, 4 = max de la période visible) —
 * style GitHub : intensité = valeur / max de la période.
 */
export function intensityLevels(days: HeatmapDay[]): number[] {
  const max = days.reduce((m, d) => (d.inFuture ? m : Math.max(m, d.total)), 0)
  return days.map((d) => {
    if (d.inFuture || d.total <= 0 || max <= 0) return 0
    return Math.min(4, 1 + Math.floor((3 * d.total) / max))
  })
}

/* ------------------------------------------------------------------ */
/* Couleurs                                                            */
/* ------------------------------------------------------------------ */

/** Niveau 0 (aucune valeur) : gris clair, style GitHub. */
const EMPTY_COLOR = '#e5e7eb'

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Mélange une couleur hex avec du blanc (ratio 0..1). */
function mixWithWhite(hex: string, white: number): string {
  const [r, g, b] = hexToRgb(hex)
  const m = (c: number) => Math.round(c + (255 - c) * white)
  return `rgb(${m(r)}, ${m(g)}, ${m(b)})`
}

function toHex255(c: number): string {
  return Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0')
}

/** Assombrit une couleur hex (ratio 0..1) — pour le repère d'objectif. */
function darken(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex)
  const d = (c: number) => c * (1 - amount)
  return `#${toHex255(d(r))}${toHex255(d(g))}${toHex255(d(b))}`
}

/** Couleur d'un niveau d'intensité (0 = gris vide, 1..4 = teintes croissantes). */
export function levelColor(level: number, base: string): string {
  switch (level) {
    case 0:
      return EMPTY_COLOR
    case 1:
      return mixWithWhite(base, 0.72)
    case 2:
      return mixWithWhite(base, 0.45)
    case 3:
      return mixWithWhite(base, 0.18)
    case 4:
    default:
      return base
  }
}

/** Couleur du repère « objectif atteint » (anneau) : teinte de base assombrie. */
export function goalMarkerColor(base: string): string {
  return darken(base, 0.45)
}
