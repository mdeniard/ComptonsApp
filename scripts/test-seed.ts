/**
 * Fixture de données pour `render:check` (et tout futur check qui a besoin
 * de sections + historique déterministes).
 *
 * Origine : c'était le seed de démonstration M2, chargé au premier lancement
 * de l'app (`src/db/seed.ts`). Supprimé du runtime à la demande de
 * l'utilisateur (revue v1.6+) : **le premier lancement démarre vide** —
 * l'app ne crée plus aucune section d'exemple.
 *
 * La génération est **déterministe** (PRNG à graine fixe) : mêmes données à
 * chaque exécution du check, ce qui facilite le test.
 *
 * Usage : importé par scripts/render-check.tsx (bundler esbuild).
 */
import { createSection, db } from '../src/db/dexie'
import { dateAndTimeToMs, shiftDate, todayISO } from '../src/lib/dates'
import type { Entry, Section } from '../src/types'

/** PRNG déterministe (mulberry32). */
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type EntryDraft = Omit<Entry, 'id' | 'createdAt'>

interface DemoSectionSpec {
  section: Omit<Section, 'id' | 'createdAt' | 'updatedAt'>
  /** Génère les entrées démo de la section pour un jour donné. */
  genEntries: (
    rnd: () => number,
    dateISO: string,
    sectionId: number,
    push: (e: EntryDraft) => void,
  ) => void
}

const DEMO_SECTIONS: DemoSectionSpec[] = [
  {
    section: {
      name: 'Tractions',
      type: 'count',
      unit: 'reps',
      icon: '💪',
      color: '#F77C34',
      goalDaily: 30,
      goalWeekly: 200,
      goalMonthly: 800,
      sortIndex: 0,
      archived: false,
    },
    genEntries: (rnd, date, sectionId, push) => {
      if (rnd() > 0.72) return // ~72 % des jours
      const twoSessions = rnd() < 0.35
      const times = twoSessions ? ['07:15', '18:30'] : [rnd() < 0.5 ? '07:15' : '18:30']
      for (const time of times) {
        push({ sectionId, date, time, value: 6 + Math.round(rnd() * 14) }) // 6 → 20 reps
      }
    },
  },
  {
    section: {
      name: 'Gainage',
      type: 'duration',
      unit: 'min',
      icon: '⏱️',
      color: '#0ea5e9',
      goalDaily: 5 * 60, // 5 min (stocké en secondes)
      goalWeekly: 25 * 60,
      goalMonthly: 90 * 60,
      sortIndex: 1,
      archived: false,
    },
    genEntries: (rnd, date, sectionId, push) => {
      if (rnd() > 0.6) return
      push({ sectionId, date, time: '19:00', value: 60 + Math.round(rnd() * 240) }) // 1 → 5 min
    },
  },
  {
    section: {
      name: 'Eau',
      type: 'quantity',
      unit: 'cl',
      icon: '💧',
      color: '#6366f1',
      goalDaily: 1500,
      goalWeekly: 10000,
      goalMonthly: 40000,
      sortIndex: 2,
      archived: false,
    },
    genEntries: (rnd, date, sectionId, push) => {
      if (rnd() > 0.9) return
      const times = ['08:00', '11:30', '15:00', '18:30']
      const glasses = 2 + Math.floor(rnd() * 3) // 2 → 4 verres
      for (let i = 0; i < glasses; i++) {
        push({ sectionId, date, time: times[i], value: 250 })
      }
    },
  },
]

const HISTORY_DAYS = 60

/**
 * Crée les 3 sections de test + 60 jours d'entrées déterministes,
 * si la base est vierge.
 * @returns true si des données de test ont été créées.
 */
export async function seedIfEmpty(): Promise<boolean> {
  const existing = await db.sections.count()
  if (existing > 0) return false

  const rnd = mulberry32(20261224)
  const today = todayISO()

  // M13-C : `section_goals` est dans le scope — `createSection` insère la
  // 1ʳᵉ ligne d'historique des objectifs (une opération ne peut toucher que
  // les tables de la transaction courante).
  await db.transaction('rw', db.sections, db.entries, db.section_goals, async () => {
    // 1) création des sections
    const sectionIds: number[] = []
    for (const spec of DEMO_SECTIONS) {
      sectionIds.push(await createSection(spec.section))
    }

    // 2) entrées sur les 60 derniers jours (du plus ancien au plus récent)
    const allEntries: Omit<Entry, 'id'>[] = []
    for (let i = HISTORY_DAYS - 1; i >= 0; i--) {
      const date = shiftDate(today, -i)
      DEMO_SECTIONS.forEach((spec, idx) => {
        const sectionId = sectionIds[idx]
        spec.genEntries(rnd, date, sectionId, (e) => {
          allEntries.push({ ...e, createdAt: dateAndTimeToMs(date, e.time ?? '09:00') })
        })
      })
    }
    if (allEntries.length > 0) {
      await db.entries.bulkAdd(allEntries)
    }
  })

  console.info(
    `[render:check] Données de test chargées : ${DEMO_SECTIONS.length} sections, ~${HISTORY_DAYS} jours d'historique.`,
  )
  return true
}
