/**
 * Tests de la logique heatmap (M5) — fonctions pures de src/lib/heatmap.ts.
 *
 * Bundle esbuild → Node (les imports relatifs sans extension sont résolus
 * par esbuild). Usage : npm run heatmap:check
 */
import {
  heatmapRange,
  heatmapRangeAll,
  buildHeatmapDays,
  intensityLevels,
  levelColor,
  goalMarkerColor,
  MAX_ALL_WEEKS,
} from '../src/lib/heatmap.ts'
import { dayOfWeekMondayBased, toLocalISODate } from '../src/lib/dates.ts'

let fail = 0
const check = (name, cond) => {
  console.log((cond ? '  ✓ ' : '  ✗ ') + name)
  if (!cond) fail++
}

// 1. Plages
for (const period of ['month', 'year']) {
  const r = heatmapRange(period)
  check(period + ': start est un lundi', dayOfWeekMondayBased(r.start) === 0)
  check(period + ': end est un dimanche', dayOfWeekMondayBased(r.end) === 6)
  check(period + ': end couvre aujourd\u2019hui', toLocalISODate(r.end) >= toLocalISODate(new Date()))
}
// La grille démarre au lundi PRÉCÉDANT le début de période (comportement GitHub) :
// ex. 2026 démarre le lundi 29 déc. 2025 car le 1er janv. 2026 est un jeudi.
const today = new Date()
const yr = heatmapRange('year')
const yearStart = new Date(today.getFullYear(), 0, 1)
check('year: start = lundi du 1er janvier (\u00b16 jours)', (() => {
  const diff = (yearStart.getTime() - yr.start.getTime()) / 86400000
  return diff >= 0 && diff <= 6
})())

// 2. Jours
const days = buildHeatmapDays(new Map(), 30, 'year')
check('year: nombre de jours = multiple de 7', days.length % 7 === 0)
check('year: 52-53 semaines', days.length >= 52 * 7 && days.length <= 53 * 7)
check('year: 1er jour = lundi', dayOfWeekMondayBased(new Date(days[0].date + 'T00:00:00')) === 0)
const futureCount = days.filter((d) => d.inFuture).length
check('jours futurs \u2264 6 (semaine en cours)', futureCount >= 0 && futureCount <= 6)

// 3. Niveaux (dates dynamiques : aujourd'hui / hier / avant-hier)
const { shiftDate, todayISO } = await import('../src/lib/dates.ts')
const dayA = todayISO() // max
const dayB = shiftDate(dayA, -1) // max / 2
const dayC = shiftDate(dayA, -2) // min
const totals = new Map([
  [dayA, 100],
  [dayB, 50],
  [dayC, 1],
])
const d2 = buildHeatmapDays(totals, 30, 'year')
const lv = intensityLevels(d2)
check('max \u2192 niveau 4', lv[d2.findIndex((d) => d.date === dayA)] === 4)
check('max/2 \u2192 niveau 2', lv[d2.findIndex((d) => d.date === dayB)] === 2)
check('min > 0 \u2192 niveau 1', lv[d2.findIndex((d) => d.date === dayC)] === 1)
// Jour vide garanti : le 1er lundi de la grille (hormis les 3 jours semés)
const emptyDay = d2.find((d) => d.date !== dayA && d.date !== dayB && d.date !== dayC)
check('jour vide \u2192 niveau 0', lv[d2.findIndex((d) => d === emptyDay)] === 0)
check('objectif atteint flag', d2.find((d) => d.date === dayA)?.goalReached === true)
check('objectif non atteint', d2.find((d) => d.date === dayC)?.goalReached === false)

// 4. Couleurs
check('niveau 0 = gris', levelColor(0, '#10b981') === '#e5e7eb')
check('niveau 4 = base', levelColor(4, '#10b981') === '#10b981')
check('repère = base assombrie', goalMarkerColor('#10b981').startsWith('#'))

/* ------------------------------------------------------------------ */
// 5. Période « Tout temps » (M12-B) : fenêtre bornée par la 1ʳᵉ entrée,
//    plafonnée à MAX_ALL_WEEKS (156 semaines) ; fallback 'year' si vide.
{
  const { shiftDate, todayISO } = await import('../src/lib/dates.ts')
  const today = todayISO()

  // a) Aucune entrée → identique à « Année »
  const empty = heatmapRangeAll(null)
  const yr = heatmapRange('year')
  check(
    'all (aucune entrée) = année : mêmes bornes',
    toLocalISODate(empty.start) === toLocalISODate(yr.start) &&
      toLocalISODate(empty.end) === toLocalISODate(yr.end),
  )

  // b) 1ʳᵉ entrée récente (2 semaines) → fenêtre compacte, sans 3 ans de vide
  const recent = shiftDate(today, -14)
  const r14 = heatmapRangeAll(recent)
  const span14 = Math.round((r14.end.getTime() - r14.start.getTime()) / 86400000)
  check('all (1ʳᵉ entrée il y a 2 sem.) : alignée lundi', dayOfWeekMondayBased(r14.start) === 0)
  check('all (1ʳᵉ entrée il y a 2 sem.) : fin = dimanche de la semaine en cours', dayOfWeekMondayBased(r14.end) === 6)
  check('all (1ʳᵉ entrée il y a 2 sem.) : fenêtre ≤ 3 semaines', span14 >= 7 && span14 <= 3 * 7)

  // c) 1ʳᵉ entrée > 3 ans → plafonnée à MAX_ALL_WEEKS semaines
  const ancient = shiftDate(today, -(MAX_ALL_WEEKS + 10) * 7)
  const rAncient = heatmapRangeAll(ancient)
  const floor = new Date()
  floor.setDate(floor.getDate() - MAX_ALL_WEEKS * 7)
  const floorStart = new Date(floor)
  floorStart.setHours(0, 0, 0, 0)
  const spanAncient = Math.round((rAncient.end.getTime() - rAncient.start.getTime()) / 86400000)
  check('all (1ʳᵉ entrée > 3 ans) : plafonnée (≤ 157 semaines, alignement lundi)', spanAncient <= (MAX_ALL_WEEKS + 1) * 7)
  check(
    'all (1ʳᵉ entrée > 3 ans) : début ≈ le plafond (≤ 1 semaine de marge)',
    rAncient.start.getTime() >= floorStart.getTime() - 7 * 86400000,
  )

  // d) Grille « all » : multiple de 7, ≤ ~157 colonnes, valeurs intègres
  const longTotals = new Map<string, number>()
  for (let i = 0; i < 400 * 7; i += 7) longTotals.set(shiftDate(today, -i), 10) // 400 sem.
  const grid = buildHeatmapDays(longTotals, 5, 'all', new Date(), ancient)
  check('all : grille multiple de 7', grid.length % 7 === 0)
  check('all : grille plafonnée (≤ 157 colonnes)', grid.length <= (MAX_ALL_WEEKS + 1) * 7)
  check('all : les totaux hors fenêtre ne cassent pas la grille', grid.every((d) => d.total >= 0))
}

/* ------------------------------------------------------------------ */
// 6. M13-C : `goalDaily` comme resolveur par date (historique des objectifs)
//    — chaque jour est comparé à l'objectif **de l'époque**, pas à l'actuel.
{
  const { shiftDate, todayISO } = await import('../src/lib/dates.ts')
  const today = todayISO()
  const era50 = shiftDate(today, -20) // 1ʳᵉ époque : objectif 50
  const eraNone = shiftDate(today, -8) // 2ᵉ époque : objectif effacé (undefined)
  const era20 = shiftDate(today, -3) // 3ᵉ époque (courante) : objectif 20
  const resolver = (iso: string) =>
    iso < shiftDate(today, -10) ? 50 : iso < shiftDate(today, -5) ? undefined : 20
  const dEra = buildHeatmapDays(
    new Map<string, number>([
      [era50, 60],
      [eraNone, 60],
      [era20, 25],
      [today, 19],
    ]),
    resolver,
    'all',
    new Date(),
    era50,
  )
  const byDate = Object.fromEntries(dEra.map((d) => [d.date, d]))
  check('resolver : jour de l\u2019époque 50 → 60 \u2265 50 → atteint', byDate[era50]?.goalReached === true)
  check('resolver : jour sans objectif (époque effacée) → non atteint malgré 60', byDate[eraNone]?.goalReached === false)
  check('resolver : jour de l\u2019époque 20 → 25 \u2265 20 → atteint', byDate[era20]?.goalReached === true)
  check('resolver : aujourd\u2019hui (objectif courant 20) → 19 < 20 → non atteint', byDate[today]?.goalReached === false)
  // Le nombre unique reste accepté (comportement antérieur, sections 2-3).
  const dNum = buildHeatmapDays(new Map([[today, 19]]), 20, 'year')
  check('nombre : 19 < 20 → non atteint (rétro-compatibilité)', dNum.find((d) => d.date === today)?.goalReached === false)
}

console.log(fail === 0 ? '\u2705 heatmap: OK' : '\u274c ' + fail + ' \u00e9chec(s)')
process.exit(fail === 0 ? 0 : 1)
