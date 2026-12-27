/**
 * Tests de la logique courbe (M13-D) — fonctions pures de src/lib/chart.ts
 * (buildChartData, chartHasData, chartHasGoal).
 *
 * Bundle esbuild → Node. Usage : npm run chart:check
 */
import { buildChartData, chartHasData, chartHasGoal } from '../src/lib/chart'
import { dayOfWeekMondayBased, shiftDate, toLocalISODate, todayISO } from '../src/lib/dates'
import { heatmapRange } from '../src/lib/heatmap'

let fail = 0
const check = (name: string, cond: boolean) => {
  console.log((cond ? '  ✓ ' : '  ✗ ') + name)
  if (!cond) fail++
}

const today = todayISO()

// 1. Fenêtre = même que la heatmap (alignée lundi, multiple de 7)
{
  const pts = buildChartData(new Map(), () => 30, 'year')
  check('year : longueur multiple de 7', pts.length % 7 === 0)
  check('year : 52-53 semaines', pts.length >= 52 * 7 && pts.length <= 53 * 7)
  check('year : 1er point = lundi', dayOfWeekMondayBased(new Date(pts[0].date + 'T00:00:00')) === 0)
  check('year : même fenêtre que heatmapRange', (() => {
    const r = heatmapRange('year')
    return pts[0].date === toLocalISODate(r.start) && pts[pts.length - 1].date === toLocalISODate(r.end)
  })())
  const m = buildChartData(new Map(), () => 30, 'month')
  check('month : longueur multiple de 7', m.length % 7 === 0 && m.length <= 6 * 7)
}

// 2. Totaux journaliers : jour avec entrées = somme, jour sans = 0
{
  const d1 = shiftDate(today, -10)
  const d2 = shiftDate(today, -9)
  const totals = new Map<string, number>([[d1, 12], [d2, 8], [shiftDate(today, -300), 999]])
  const pts = buildChartData(totals, () => undefined, 'all', new Date(), d1)
  const byDate = Object.fromEntries(pts.map((p) => [p.date, p]))
  check('totaux : jour avec entrées = somme du jour', byDate[d1]?.total === 12 && byDate[d2]?.total === 8)
  check('totaux : jour sans entrée = 0', byDate[shiftDate(today, -8)]?.total === 0)
  check('totaux : hors fenêtre ignorés (pas de crash, pas de débordement)', !byDate[shiftDate(today, -300)] && pts.length <= 157 * 7)
  check('données : période avec entrées → chartHasData = true', chartHasData(pts) === true) // d1/d2 ont des entrées
  check('état vide : période sans entrée', chartHasData(buildChartData(new Map(), () => 30, 'month')) === false)
}

// 3. Ligne d'objectif en escalier (M13-C) : valeur de l'époque, null si absent
{
  // 3 époques : objectif 50 (→ -10 j), effacé (-10 j → -5 j), objectif 20 (depuis -5 j)
  const resolver = (iso: string) =>
    iso < shiftDate(today, -10) ? 50 : iso < shiftDate(today, -5) ? undefined : 20
  const pts = buildChartData(new Map(), resolver, 'all', new Date(), shiftDate(today, -20))
  const byDate = Object.fromEntries(pts.map((p) => [p.date, p]))
  check('objectif : époque 50 → 50', byDate[shiftDate(today, -15)]?.goal === 50)
  check('objectif : époque effacée → null', byDate[shiftDate(today, -8)]?.goal === null)
  check('objectif : époque courante 20 → 20', byDate[shiftDate(today, -3)]?.goal === 20 && byDate[today]?.goal === 20)
  check('objectif : ligne affichable (au moins un jour avec objectif)', chartHasGoal(pts) === true)
  check('objectif : aucune ligne → non affichable', chartHasGoal(buildChartData(new Map(), () => undefined, 'month')) === false)
}

// 4. « Tout temps » : fenêtre bornée par la 1ʳᵉ entrée (comme la heatmap)
{
  const recent = shiftDate(today, -14)
  const pts = buildChartData(new Map(), () => 10, 'all', new Date(), recent)
  check('all (1ʳᵉ entrée il y a 2 sem.) : fenêtre compacte', pts.length >= 7 && pts.length <= 4 * 7)
  check('all (aucune entrée) = année', buildChartData(new Map(), () => 10, 'all').length === buildChartData(new Map(), () => 10, 'year').length)
}

console.log(fail === 0 ? '✅ chart: OK' : '❌ ' + fail + ' échec(s)')
process.exit(fail === 0 ? 0 : 1)
