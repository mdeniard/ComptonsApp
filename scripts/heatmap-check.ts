/**
 * Tests de la logique heatmap (M5) — fonctions pures de src/lib/heatmap.ts.
 *
 * Bundle esbuild → Node (les imports relatifs sans extension sont résolus
 * par esbuild). Usage : npm run heatmap:check
 */
import {
  heatmapRange,
  buildHeatmapDays,
  intensityLevels,
  levelColor,
  goalMarkerColor,
} from '../src/lib/heatmap.ts'
import { dayOfWeekMondayBased, toLocalISODate } from '../src/lib/dates.ts'

let fail = 0
const check = (name, cond) => {
  console.log((cond ? '  ✓ ' : '  ✗ ') + name)
  if (!cond) fail++
}

// 1. Plages
for (const period of ['month', 'quarter', 'year']) {
  const r = heatmapRange(period)
  check(period + ': start est un lundi', dayOfWeekMondayBased(r.start) === 0)
  check(period + ': end est un dimanche', dayOfWeekMondayBased(r.end) === 6)
  check(period + ': end couvre aujourd\u2019hui', toLocalISODate(r.end) >= toLocalISODate(new Date()))
}
// La grille démarre au lundi PRÉCÉDANT le début de période (comportement GitHub) :
// ex. 2026 démarre le lundi 29 déc. 2025 car le 1er janv. 2026 est un jeudi.
const today = new Date()
const yr = heatmapRange('year')
const qr = heatmapRange('quarter')
const yearStart = new Date(today.getFullYear(), 0, 1)
check('year: start = lundi du 1er janvier (\u00b16 jours)', (() => {
  const diff = (yearStart.getTime() - yr.start.getTime()) / 86400000
  return diff >= 0 && diff <= 6
})())
const q = Math.floor(today.getMonth() / 3) * 3
const quarterStart = new Date(today.getFullYear(), q, 1)
check('quarter: start = lundi du 1er du trimestre (\u00b16 jours)', (() => {
  const diff = (quarterStart.getTime() - qr.start.getTime()) / 86400000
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

console.log(fail === 0 ? '\u2705 heatmap: OK' : '\u274c ' + fail + ' \u00e9chec(s)')
process.exit(fail === 0 ? 0 : 1)
