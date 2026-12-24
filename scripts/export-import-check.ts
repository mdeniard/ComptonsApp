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
import type { Entry, Section } from '../src/types/index.ts'

let fail = 0
const check = (name: string, cond: boolean) => {
  console.log((cond ? '  ✓ ' : '  ✗ ') + name)
  if (!cond) fail++
}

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

// 1. Round-trip JSON (export → validation)
{
  const text = buildBackupText(sections, entries, '2026-12-24T12:00:00.000Z')
  const b = parseBackup(text)
  check('round-trip : 2 sections', b.sections.length === 2)
  check('round-trip : 3 entrées', b.entries.length === 3)
  check(
    'round-trip : version + exportedAt',
    b.version === BACKUP_FORMAT_VERSION && b.exportedAt === '2026-12-24T12:00:00.000Z',
  )
  check(
    'round-trip : champs optionnels conservés',
    b.sections[0].goalDaily === 30 && b.sections[0].icon === '💪' && b.entries[0].note === 'matin',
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
  JSON.stringify({ app: 'comptons', version: 1, exportedAt: '', sections: [], entries: [], ...over })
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

console.log(fail === 0 ? '✅ export/import: OK' : '❌ ' + fail + ' échec(s)')
process.exit(fail === 0 ? 0 : 1)
