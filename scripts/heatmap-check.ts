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
  buildWeekGrid,
  intensityLevels,
  levelColor,
  weekIntensityLevels,
  goalMarkerColor,
  MAX_ALL_WEEKS,
  type WeekGrid,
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

/* ------------------------------------------------------------------ */
// 7. M14 : grille hebdomadaire (Année / Tout temps) — buildWeekGrid +
//    weekIntensityLevels. Dates de référence fixes (déterministe).
{
  const allWeeks = (g: WeekGrid) => g.blocks.flatMap((b) => b.weeks)
  const findWeek = (g: WeekGrid, ws: string) => allWeeks(g).find((w) => w.weekStart === ws)
  const levelOf = (g: WeekGrid, ws: string) => {
    const i = allWeeks(g).findIndex((w) => w.weekStart === ws)
    return weekIntensityLevels(g)[i]
  }

  // a) Année complète (2024, ref = 31 déc. 2024) : 2024 = année à 53
  //    semaines (1er janv. ET 30 déc. sont des lundis).
  const y2024 = buildWeekGrid(new Map(), () => undefined, 'year', new Date(2024, 11, 31))
  check('M14 année (2024) : 53 semaines (année à 53 sem.)', allWeeks(y2024).length === 53)
  check('M14 année (2024) : 1 bloc (2024)', y2024.blocks.length === 1 && y2024.blocks[0].year === 2024)
  check('M14 année (2024) : 12 lignes de mois', new Set(allWeeks(y2024).map((w) => w.month)).size === 12)
  check(
    'M14 année (2024) : ≤ 5 semaines par mois (une colonne de plus jamais sur 2 mois)',
    allWeeks(y2024).every((w) => w.weekIndexInMonth < 5) &&
      allWeeks(y2024).some((w) => w.weekIndexInMonth === 4),
  )
  check('M14 année (2024) : 1ʳᵉ semaine = lundi 1er janv. 2024', allWeeks(y2024)[0].weekStart === '2024-01-01')

  // b) Début d'année : la semaine contenant le 1er janvier (lundi du déc.
  //    précédent) est rangée sur la ligne Janvier du bloc de l'année ref.
  const y2026 = buildWeekGrid(new Map(), () => undefined, 'year', new Date(2026, 0, 15))
  check('M14 année (2026) : 3 semaines (29 déc. 2025, 5 janv., 12 janv.)', allWeeks(y2026).length === 3)
  check('M14 année (2026) : bloc = 2026 (pas 2025)', y2026.blocks.length === 1 && y2026.blocks[0].year === 2026)
  check('M14 année (2026) : semaine du lun. 29 déc. 2025 → ligne Janvier', findWeek(y2026, '2025-12-29')?.month === 0)
  check('M14 année (2026) : semaines de Janvier rangées col. 2 et 3', findWeek(y2026, '2026-01-05')?.weekIndexInMonth === 1 && findWeek(y2026, '2026-01-12')?.weekIndexInMonth === 2)

  // c) « Mois » non supporté (mode quotidien — buildHeatmapDays).
  let monthThrows = false
  try {
    buildWeekGrid(new Map(), () => undefined, 'month')
  } catch {
    monthThrows = true
  }
  check('M14 mois : buildWeekGrid lève (mode quotidien)', monthThrows)

  // d) Début en milieu d'année : semaines vides = niveau 0, pas d'erreur.
  const midYear = buildWeekGrid(
    new Map<string, number>([
      ['2024-06-17', 42],
    ]),
    () => undefined,
    'year',
    new Date(2024, 6, 1),
  )
  check('M14 milieu d\u2019année : semaine vide (1er janv. 2024) = niveau 0', levelOf(midYear, '2024-01-01') === 0)
  check('M14 milieu d\u2019année : semaine avec entrées (17 juin) = niveau max 4', levelOf(midYear, '2024-06-17') === 4)
  check(
    'M14 semaine : 7 jours (lun → dim), total = somme des jours',
    (() => {
      const w = findWeek(midYear, '2024-06-17')!
      return (
        w.days.length === 7 &&
        w.days[0].date === '2024-06-17' &&
        w.days[6].date === '2024-06-23' &&
        w.total === w.days.reduce((t, d) => t + d.total, 0)
      )
    })(),
  )

  // e) Changement d'objectif en milieu de semaine : anneau **par jour**,
  //    objectif de l'époque (M13-C). Époques : 10 (→ 4 mars), effacé
  //    (5 → 10 mars), 20 (≥ 11 mars).
  const goalResolver = (iso: string) => (iso < '2024-03-05' ? 10 : iso < '2024-03-11' ? undefined : 20)
  const goalWeeks = buildWeekGrid(
    new Map<string, number>([
      ['2024-03-04', 15], // lun. : époque 10 → 15 ≥ 10 ✓
      ['2024-03-11', 15], // lun. : époque 20 → 15 < 20 ✗ (aurait atteint l'ancien 10)
      ['2024-03-14', 25], // jeu. : époque 20 → 25 ≥ 20 ✓
    ]),
    goalResolver,
    'year',
    new Date(2024, 2, 25),
  )
  check('M14 objectif : sem. 1 (époque 10 puis effacée) = 1 jour atteint', findWeek(goalWeeks, '2024-03-04')?.goalDayCount === 1)
  check('M14 objectif : sem. 2 (effacée puis 20) = 1 jour atteint (objectif de l\u2019époque)', findWeek(goalWeeks, '2024-03-11')?.goalDayCount === 1)
  check('M14 objectif : semaine sans jour atteint = 0 (pas d\u2019anneau)', findWeek(goalWeeks, '2024-03-18')?.goalDayCount === 0)

  // f) « Tout temps » multi-années : blocs empilés, année courante
  //    complète jusqu'à la semaine en cours (aucune semaine future).
  const all2 = buildWeekGrid(new Map(), () => undefined, 'all', new Date(2026, 11, 15), '2025-01-06')
  check('M14 all : 2 blocs (2025, 2026) croissants', all2.blocks.length === 2 && all2.blocks[0].year === 2025 && all2.blocks[1].year === 2026)
  check('M14 all : 102 semaines (52 en 2025 + 50 en 2026)', allWeeks(all2).length === 102)
  check(
    'M14 all : bloc 2025 démarre au lun. 6 janv. 2025 (ligne Janvier)',
    all2.blocks[0].weeks[0].weekStart === '2025-01-06' && all2.blocks[0].weeks[0].month === 0,
  )
  check('M14 all : aucune semaine future (dernière = lun. 14 déc. 2026)', allWeeks(all2)[allWeeks(all2).length - 1]?.weekStart === '2026-12-14')

  // g) « Tout temps » plafonné (1ʳᵉ entrée > 3 ans) : ≤ 157 semaines.
  const allCapped = buildWeekGrid(new Map(), () => undefined, 'all', new Date(2026, 11, 15), '2010-01-01')
  check('M14 all : plafonné à 3 ans (≤ 157 semaines)', allWeeks(allCapped).length <= MAX_ALL_WEEKS + 1)
  check('M14 all : plafonné → plusieurs blocs annuels', allCapped.blocks.length >= 2)

  // h) « Tout temps » sans entrées = « Année » (fenêtre identique) ; le
  //    blocage par année peut splitter la semaine de frontière (2025 : 1
  //    semaine + 2026) — le nombre de semaines reste identique.
  const allEmpty = buildWeekGrid(new Map(), () => undefined, 'all', new Date(2026, 11, 15))
  const yearSame = buildWeekGrid(new Map(), () => undefined, 'year', new Date(2026, 11, 15))
  check(
    'M14 all (aucune entrée) = année : même nombre de semaines',
    allWeeks(allEmpty).length === allWeeks(yearSame).length && allWeeks(yearSame).length > 0,
  )

  // i) Intensité semaine : max → 4, max/2 → 2, vide → 0.
  const lvGrid = buildWeekGrid(
    new Map<string, number>([
      ['2024-05-06', 100],
      ['2024-05-13', 50],
    ]),
    () => undefined,
    'year',
    new Date(2024, 4, 31),
  )
  check('M14 niveaux : semaine max → 4', levelOf(lvGrid, '2024-05-06') === 4)
  check('M14 niveaux : max/2 → 2', levelOf(lvGrid, '2024-05-13') === 2)
  check('M14 niveaux : semaine vide → 0', levelOf(lvGrid, '2024-05-20') === 0)
}

console.log(fail === 0 ? '✅ heatmap: OK' : '❌ ' + fail + ' échec(s)')
process.exit(fail === 0 ? 0 : 1)
