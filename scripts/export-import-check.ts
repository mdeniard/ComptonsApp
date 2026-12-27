/**
 * Tests export / import (M9) — fonctions pures de src/lib/exportImport.ts
 * (parseBackup, buildBackupText, toCSVText, csvEscape).
 * La partie DB (buildBackupJSON, buildCSV, importBackup) est testée dans
 * scripts/db-check.mjs.
 *
 * Bundle esbuild → Node. Usage : npm run export:check
 */
import {
  BACKUP_FORMAT_VERSION,
  buildBackupText,
  csvEscape,
  parseBackup,
  toCSVText,
} from '../src/lib/exportImport.ts'
import type { Entry, Group, Section, SectionGoal } from '../src/types/index.ts'

let fail = 0
const check = (name: string, cond: boolean) => {
  console.log((cond ? '  ✓ ' : '  ✗ ') + name)
  if (!cond) fail++
}

// M12-C : 1 groupe de référence ; la section 1 y est attachée.
const groups: Group[] = [
  { id: 1, name: 'Sport', icon: '🏋️', sortIndex: 0, createdAt: 1, updatedAt: 2 },
]
const sections: Section[] = [
  {
    id: 1,
    name: 'Tractions',
    type: 'count',
    unit: 'reps',
    icon: '💪',
    color: '#10b981',
    goalDaily: 30,
    sortIndex: 0,
    archived: false,
    groupId: 1,
    createdAt: 1,
    updatedAt: 2,
  },
  {
    id: 2,
    name: 'Eau',
    type: 'quantity',
    unit: 'cl',
    sortIndex: 1,
    archived: true,
    createdAt: 1,
    updatedAt: 2,
  },
]
const entries: Entry[] = [
  { id: 1, sectionId: 1, date: '2026-12-24', time: '07:15', value: 12, note: 'matin', createdAt: 3 },
  { id: 2, sectionId: 1, date: '2026-12-24', time: '18:30', value: 10, createdAt: 4 },
  { id: 3, sectionId: 2, date: '2026-12-01', value: 500, createdAt: 5 },
]
// M13-C : historique des objectifs (1 ligne/section + 1 ligne de « changement »).
const sectionGoals: SectionGoal[] = [
  { id: 1, sectionId: 1, goalDaily: 20, validFrom: '2026-12-01', createdAt: 6 },
  { id: 2, sectionId: 1, goalDaily: 30, goalWeekly: 210, validFrom: '2026-12-10', createdAt: 7 },
  { id: 3, sectionId: 2, validFrom: '2026-12-01', createdAt: 8 }, // snapshot sans goalDaily
]

// 1. Round-trip JSON v3 (export → validation)
{
  const text = buildBackupText(groups, sections, sectionGoals, entries, '2026-12-24T12:00:00.000Z')
  const b = parseBackup(text)
  check('round-trip : 1 groupe', b.groups.length === 1 && b.groups[0].name === 'Sport' && b.groups[0].icon === '🏋️')
  check('round-trip : 2 sections', b.sections.length === 2)
  check('round-trip : 3 entrées', b.entries.length === 3)
  check(
    'round-trip : version 3 + exportedAt',
    b.version === BACKUP_FORMAT_VERSION && BACKUP_FORMAT_VERSION === 3 && b.exportedAt === '2026-12-24T12:00:00.000Z',
  )
  check(
    'round-trip : champs optionnels conservés (groupe inclus)',
    b.sections[0].goalDaily === 30 && b.sections[0].icon === '💪' && b.sections[0].groupId === 1 && b.sections[1].groupId === undefined && b.entries[0].note === 'matin',
  )
  check(
    'round-trip : section_goals conservés (FK + validFrom + goals optionnels)',
    b.section_goals.length === 3 &&
      b.section_goals.every((g) => b.sections.some((s) => s.id === g.sectionId)) &&
      b.section_goals[1].goalWeekly === 210 &&
      b.section_goals[2].goalDaily === undefined &&
      b.section_goals[0].validFrom === '2026-12-01',
  )
}

// Helpers de construction de backups de test
const sec = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    id: 1,
    name: 'X',
    type: 'count',
    sortIndex: 0,
    archived: false,
    createdAt: 1,
    updatedAt: 2,
    ...over,
  })
const backupOf = (over: Record<string, unknown> = {}) =>
  JSON.stringify({ app: 'comptons', version: 2, exportedAt: '', groups: [], sections: [], entries: [], ...over })
const withSec = (s: string) => backupOf({ sections: [JSON.parse(s)] })
const withEntry = (e: string) => backupOf({ sections: [sec()], entries: [JSON.parse(e)] })

// 2. parseBackup rejette les fichiers invalides
{
  const reject = (text: string, name: string) => {
    let threw = false
    try {
      parseBackup(text)
    } catch {
      threw = true
    }
    check(name, threw)
  }

  reject('pas du json', 'rejet : JSON illisible')
  reject('{"app":"autre","version":1,"sections":[],"entries":[]}', 'rejet : autre application')
  reject(
    '{"app":"comptons","version":99,"sections":[],"entries":[]}',
    'rejet : version future',
  )
  reject('{"app":"comptons","version":1,"sections":[]}', 'rejet : entrées manquantes')
  reject(withSec(sec({ id: undefined, name: undefined })), 'rejet : section sans id')
  reject(withSec(sec({ name: '   ' })), 'rejet : nom vide')
  reject(withSec(sec({ type: 'weight' })), 'rejet : type inconnu')
  reject(withSec(sec({ archived: 'oui' })), 'rejet : archivé non booléen')
  reject(withEntry('{"id":1,"sectionId":99,"date":"2026-12-24","value":1,"createdAt":1}'), 'rejet : FK section inexistante')
  reject(withEntry('{"id":1,"sectionId":1,"date":"24/12/2026","value":1,"createdAt":1}'), 'rejet : date mal formée')
  reject(withEntry('{"id":1,"sectionId":1,"date":"2026-12-24","time":"25:99","value":1,"createdAt":1}'), 'rejet : horaire invalide')
  reject(withEntry('{"id":1,"sectionId":1,"date":"2026-12-24","value":"abc","createdAt":1}'), 'rejet : valeur non numérique')
  // M13-C : historique des objectifs
  const goalRow = (over: Record<string, unknown> = {}) =>
    JSON.stringify({ id: 1, sectionId: 1, goalDaily: 5, validFrom: '2026-01-01', createdAt: 1, ...over })
  const withGoal = (s: string) => backupOf({ sections: [JSON.parse(sec())], section_goals: [JSON.parse(s)] })
  reject(withGoal(goalRow({ sectionId: 99 })), 'rejet v3 : ligne d’objectifs → section inexistante')
  reject(withGoal(goalRow({ validFrom: '01/01/2026' })), 'rejet v3 : validFrom au format invalide')
  reject(withGoal(goalRow({ goalDaily: -5 })), 'rejet v3 : objectif négatif')
  reject(withGoal(goalRow({ createdAt: undefined })), 'rejet v3 : ligne d’objectifs sans horodatage')
  reject(backupOf({ section_goals: 'non' }), 'rejet v3 : section_goals non tableau')
}

// 3. parseBackup accepte un backup minimal (champs optionnels absents)
{
  const b = parseBackup(withSec(sec({ type: 'duration' })))
  check(
    'accepté : champs optionnels absents',
    b.sections[0].type === 'duration' && b.sections[0].unit === undefined,
  )
}

// 4. CSV
{
  const csv = toCSVText(sections, entries)
  const lines = csv.split('\n')
  check('csv : BOM UTF-8 de tête', csv.charCodeAt(0) === 0xfeff)
  check('csv : en-tête avec séparateur « ; »', lines[0].endsWith('section;date;heure;valeur;type;unite;note'))
  check('csv : 3 lignes de données', lines.length === 4)
  check('csv : tri chronologique (2026-12-01 en 1re ligne)', lines[1].startsWith('Eau;2026-12-01;'))
  check('csv : valeur + type + unité', lines[1] === 'Eau;2026-12-01;;500;quantity;cl;')
  check('csv : horaire + note', lines[2] === 'Tractions;2026-12-24;07:15;12;count;reps;matin')
  check('csv : sans entrée → en-tête seul', toCSVText(sections, []).split('\n').length === 1)
}

// 5. csvEscape
{
  check('escape : champ simple', csvEscape('abc') === 'abc')
  check('escape : point-virgule → guillemets', csvEscape('a;b') === '"a;b"')
  check('escape : guillemets doublés', csvEscape('a"b') === '"a""b"')
  check('escape : retour à la ligne → guillemets', csvEscape('a\nb') === '"a\nb"')
}

// 6. M12-C : groupes dans le backup (v2) + compatibilité v1
{
  const grp = (over: Record<string, unknown> = {}) =>
    JSON.stringify({ id: 1, name: 'Sport', icon: '🏋️', sortIndex: 0, createdAt: 1, updatedAt: 2, ...over })
  const secInGroup = (over: Record<string, unknown> = {}) =>
    JSON.stringify({ id: 1, name: 'X', type: 'count', sortIndex: 0, archived: false, createdAt: 1, updatedAt: 2, groupId: 1, ...over })
  const v2 = (over: Record<string, unknown> = {}) =>
    JSON.stringify({ app: 'comptons', version: 2, exportedAt: '', groups: [], sections: [], entries: [], ...over })
  const reject = (text: string, name: string) => {
    let threw = false
    try {
      parseBackup(text)
    } catch {
      threw = true
    }
    check(name, threw)
  }

  check('v2 : groupe valide accepté', parseBackup(v2({ groups: [JSON.parse(grp())] })).groups.length === 1)
  check(
    'v2 : section attachée à un groupe du backup',
    parseBackup(v2({ groups: [JSON.parse(grp())], sections: [JSON.parse(secInGroup())] }))
      .sections[0].groupId === 1,
  )
  reject(v2({ groups: [JSON.parse(grp({ id: undefined }))] }), 'rejet v2 : groupe sans id')
  reject(v2({ groups: [JSON.parse(grp({ name: '   ' }))] }), 'rejet v2 : groupe sans nom')
  reject(v2({ groups: [JSON.parse(grp({ sortIndex: 'a' }))] }), 'rejet v2 : groupe sortIndex invalide')
  reject(v2({ groups: [JSON.parse(grp({ createdAt: undefined }))] }), 'rejet v2 : groupe horodatages invalides')
  reject(v2({ groups: [JSON.parse(grp({ icon: 42 }))] }), 'rejet v2 : groupe icône non texte')
  reject(v2({ groups: 'non' }), 'rejet v2 : groupes non tableau')
  reject(v2({ sections: [JSON.parse(secInGroup())] }), 'rejet v2 : section → groupe inexistant')
  reject(v2({ sections: [JSON.parse(secInGroup({ groupId: 0 }))] }), 'rejet v2 : section → groupId nul')

  // Un backup v1 (sans la clé `groups`) reste importable : groupes = [].
  const b1 = parseBackup(JSON.stringify({ app: 'comptons', version: 1, exportedAt: '', sections: [], entries: [] }))
  check('v1 (sans groupes) toujours importable (groups = [])', b1.version === 1 && b1.groups.length === 0)
}

// 7. M13-C : section_goals v3 — validation stricte + compatibilité v1/v2
{
  const v3 = (over: Record<string, unknown> = {}) =>
    JSON.stringify({ app: 'comptons', version: 3, exportedAt: '', groups: [], sections: [], entries: [], section_goals: [], ...over })
  const secOk = { id: 7, name: 'X', type: 'count', sortIndex: 0, archived: false, createdAt: 1, updatedAt: 1 }

  const ok = parseBackup(
    v3({
      sections: [secOk],
      section_goals: [
        { id: 1, sectionId: 7, goalDaily: 5, goalWeekly: 35, goalMonthly: 140, validFrom: '2026-01-01', createdAt: 1 },
        { id: 2, sectionId: 7, validFrom: '2026-02-01', createdAt: 2 }, // snapshot sans objectifs
      ],
    }),
  )
  check('v3 : lignes d’objectifs valides acceptées (goals optionnels + snapshot nu)', ok.section_goals.length === 2 && ok.section_goals[1].goalDaily === undefined)

  // Un backup v2 (sans la clé `section_goals`) reste importable : section_goals = [].
  const b2 = parseBackup(JSON.stringify({ app: 'comptons', version: 2, exportedAt: '', groups: [], sections: [], entries: [] }))
  check('v2 (sans section_goals) toujours importable (section_goals = [])', b2.version === 2 && b2.section_goals.length === 0)

  // Un backup v1 (sans `groups` ni `section_goals`) : les deux normalisés à [].
  const b1 = parseBackup(JSON.stringify({ app: 'comptons', version: 1, exportedAt: '', sections: [], entries: [] }))
  check('v1 (sans groupes ni objectifs) importable (groups + section_goals = [])', b1.groups.length === 0 && b1.section_goals.length === 0)
}

console.log(fail === 0 ? '✅ export/import: OK' : '❌ ' + fail + ' échec(s)')
process.exit(fail === 0 ? 0 : 1)
