/**
 * Tests des agrégats de statistiques (M8) — fonctions pures de
 * src/lib/aggregate.ts.
 *
 * Bundle esbuild → Node (les imports relatifs sans extension sont résolus
 * par esbuild). Usage : npm run aggregate:check
 */
import { computeStats, computeStreak, sumBetween } from '../src/lib/aggregate'
import { shiftDate, todayISO } from '../src/lib/dates'

let fail = 0
const check = (name: string, cond: boolean) => {
  console.log((cond ? '  ✓ ' : '  ✗ ') + name)
  if (!cond) fail++
}

// Dates dynamiques (le test reste valide quelle que soit la date du jour).
const today = todayISO()
const d1 = shiftDate(today, -1) // hier
const d2 = shiftDate(today, -2)
const d3 = shiftDate(today, -3)
const d4 = shiftDate(today, -4)

// 1. computeStats
{
  const m = new Map([
    [d3, 10],
    [d2, 20],
    [d1, 0], // jour sans valeur : exclu des jours actifs
    [today, 5],
  ])
  const s = computeStats(m)
  check('stats: total = somme des jours actifs', s.total === 35)
  check('stats: jours actifs = 3 (jour à 0 exclu)', s.activeDays === 3)
  check('stats: moyenne par jour actif = 35/3', s.average != null && Math.abs(s.average - 35 / 3) < 1e-9)
  check('stats: record = 20 (' + d2 + ')', s.record?.value === 20 && s.record?.date === d2)
}
{
  const s = computeStats(new Map())
  check('stats vide: total 0', s.total === 0)
  check('stats vide: moyenne null', s.average === null)
  check('stats vide: record null', s.record === null)
  check('stats vide: 0 jour actif', s.activeDays === 0)
}

// 2. computeStreak
{
  check(
    'streak: aujourd’hui + 2 jours avant = 3',
    computeStreak(new Set([today, d1, d2]), today) === 3,
  )
  check(
    'streak: aujourd’hui vide → compte depuis hier',
    computeStreak(new Set([d1, d2]), today) === 2,
  )
  check(
    'streak: aujourd’hui et hier vides = 0',
    computeStreak(new Set([d2, d3]), today) === 0,
  )
  check(
    'streak: trou dans la série → s’arrête au trou',
    computeStreak(new Set([today, d1, d3]), today) === 2,
  )
  check('streak: aucune entrée = 0', computeStreak(new Set(), today) === 0)
  check('streak: seulement aujourd’hui = 1', computeStreak(new Set([today]), today) === 1)
}

// 3. sumBetween
{
  const m = new Map([
    [d4, 1],
    [d3, 2],
    [d2, 3],
    [d1, 4],
    [today, 5],
  ])
  check('sumBetween: [hier, aujourd’hui] = 9', sumBetween(m, d1, today) === 9)
  check('sumBetween: bornes incluses', sumBetween(m, d3, d1) === 2 + 3 + 4)
  check(
    'sumBetween: intervalle sans jour = 0',
    sumBetween(m, shiftDate(today, -40), shiftDate(today, -36)) === 0,
  )
  check('sumBetween: toute la période = total', sumBetween(m, d4, today) === 15)
}

// 4. « Tout temps » (M12-B) : stats all time = agrégat en mémoire de
//    l'historique COMPLET (comme SectionDetailView en mode 'all' : la même
//    boucle Map qu'un useLiveQuery applique au tableau entries chargé).
{
  // Simule un historique de 400 semaines (≈ 3 ans et 4 mois > plafond heatmap)
  const entries: { date: string; value: number }[] = []
  let total = 0
  let activeDays = 0
  let record = { value: 0, date: '' }
  for (let i = 400 * 7; i >= 0; i -= 7) {
    // un jour actif par semaine, valeurs 1..10 (positives, comme de vraies entrées)
    const value = (i / 7) % 10 + 1
    const date = shiftDate(today, -i)
    entries.push({ date, value })
    total += value
    activeDays++
    if (value > record.value) record = { value, date } // 1er max rencontré (plus ancien)
  }
  // même boucle que la vue (agrégat en mémoire, zéro requête DB)
  const totalsByDate = new Map<string, number>()
  for (const e of entries) totalsByDate.set(e.date, (totalsByDate.get(e.date) ?? 0) + e.value)
  const s = computeStats(totalsByDate)
  check('all time: total = somme de l’historique complet', s.total === total)
  check('all time: jours actifs = nombre de jours semés', s.activeDays === activeDays)
  check('all time: moyenne = total / jours actifs', s.average != null && Math.abs(s.average - total / activeDays) < 1e-9)
  check('all time: record = 1er jour max rencontré (comportement > strict)', s.record?.value === record.value && s.record?.date === record.date)
  // la série reste all time (propriété de l'historique, pas de la fenêtre)
  check('all time: streak = 1 (un jour actif/semaine, pas de continuité)', computeStreak(new Set(entries.map((e) => e.date)), today) === 1)
}

console.log(fail === 0 ? '✅ aggregate: OK' : '❌ ' + fail + ' échec(s)')
process.exit(fail === 0 ? 0 : 1)
