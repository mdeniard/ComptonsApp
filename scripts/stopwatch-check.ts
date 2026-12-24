/**
 * Tests chronomètre global (M11, revue M7) — fonctions pures de
 * src/lib/stopwatch.ts. Bundle esbuild → Node. Usage : npm run stopwatch:check
 */
import {
  pauseStopwatch,
  resumeStopwatch,
  startStopwatch,
  stopwatchElapsedMs,
  stopStopwatch,
} from '../src/lib/stopwatch.ts'

let fail = 0
const check = (name: string, cond: boolean) => {
  console.log((cond ? '  ✓ ' : '  ✗ ') + name)
  if (!cond) fail++
}

const T0 = 1_000_000

// 1. Démarrage
{
  const sw = startStopwatch(1, T0)
  check('start : en cours depuis T0', sw.runningSince === T0 && sw.accumulatedMs === 0)
  check('start : 0 s écoulées au départ', stopwatchElapsedMs(sw, T0) === 0)
  check('start : 30 s écoulées à T0+30 s', stopwatchElapsedMs(sw, T0 + 30_000) === 30_000)
}

// 2. Pause : fige le temps
{
  const sw = startStopwatch(1, T0)
  const paused = pauseStopwatch(sw, T0 + 10_000)
  check('pause : 10 s figées', paused.accumulatedMs === 10_000 && paused.runningSince === null)
  check('pause : le temps ne coule plus', stopwatchElapsedMs(paused, T0 + 100_000) === 10_000)
  check('pause : no-op si déjà en pause', pauseStopwatch(paused, T0 + 200_000) === paused)
}

// 3. Reprise : accumule sans perte
{
  const sw = startStopwatch(1, T0)
  const paused = pauseStopwatch(sw, T0 + 10_000)
  const resumed = resumeStopwatch(paused, T0 + 60_000)
  check('reprise : relance le comptage', resumed.runningSince === T0 + 60_000 && resumed.accumulatedMs === 10_000)
  check('reprise : 45 s totales à T0+95 s (10 + 35)', stopwatchElapsedMs(resumed, T0 + 95_000) === 45_000)
  check('reprise : no-op si déjà en cours', resumeStopwatch(resumed, T0 + 96_000) === resumed)
}

// 4. Stop : arrondi aux secondes
{
  const sw = startStopwatch(1, T0)
  check('stop : < 0,5 s → 0 s (ignoré ensuite)', stopStopwatch(sw, T0 + 499) === 0)
  check('stop : 1 s pile', stopStopwatch(sw, T0 + 1000) === 1)
  check('stop : 1,4 s → 1 s', stopStopwatch(sw, T0 + 1499) === 1)
  check('stop : 1,5 s → 2 s', stopStopwatch(sw, T0 + 1500) === 2)
}

// 5. Stop pendant une pause : utilise le temps figé
{
  const sw = startStopwatch(1, T0)
  const paused = pauseStopwatch(sw, T0 + 1000)
  check('stop en pause : 1 s (indépendant de now)', stopStopwatch(paused, T0 + 999_999) === 1)
}

// 6. Horloge qui recule (NTP) : jamais d'écoulé négatif
{
  const sw = startStopwatch(1, T0)
  check('horloge en arrière : 0 s (pas négatif)', stopwatchElapsedMs(sw, T0 - 5000) === 0)
}

// 7. Survie « application fermée » : l'état est des horodatages,
//    recalculables bien plus tard (base du chrono global).
{
  const sw = startStopwatch(3, T0) // ex. pause à T0+2 h après réouverture
  const paused = pauseStopwatch(sw, T0 + 7200_000)
  check('reprise après fermeture : 2 h conservées', stopStopwatch(paused, T0 + 7200_000 + 1000) === 7200)
}

console.log(fail === 0 ? '✅ stopwatch: OK' : '❌ ' + fail + ' échec(s)')
process.exit(fail === 0 ? 0 : 1)
