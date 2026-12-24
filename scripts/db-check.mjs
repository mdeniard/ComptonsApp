/**
 * Test d'acceptation M2 — couche données (PLAN.md §6).
 *
 * Exécute le CODE RÉEL de src/db/dexie.ts sous Node, sur une IndexedDB en
 * mémoire (fake-indexeddb), et vérifie :
 *   1. CRUD sections (créer / lire / mettre à jour / archiver / réordonner / supprimer)
 *   2. CRUD entrées (ajouter plusieurs entrées/jour, lire, modifier, supprimer)
 *   3. Cascade : supprimer une section supprime ses entrées
 *   4. Persistance : « relancer l'app » (nouvelle instance) sans perte de données
 *   5. Index : l'index composé [sectionId+date] est utilisé et fonctionnel
 *
 * Usage : npm run db:check   (exit 0 = OK, 1 = échec)
 */
import 'fake-indexeddb/auto'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const mod = await import(join(here, '../src/db/dexie.ts'))
const {
  ComptonsDB,
  db,
  listSections,
  getSection,
  createSection,
  updateSection,
  setSectionArchived,
  deleteSection,
  setSectionOrder,
  addEntry,
  updateEntry,
  deleteEntry,
  entriesForSectionRange,
  entriesForSectionAndDate,
} = mod

let pass = 0
let fail = 0
function check(name, cond) {
  if (cond) {
    pass++
    console.log(`  ✓ ${name}`)
  } else {
    fail++
    console.error(`  ✗ ${name}`)
  }
}

/* ------------------------------------------------------------------ */
console.log('\n1. Sections : création / lecture / tri')
const idTractions = await createSection({
  name: 'Tractions',
  type: 'count',
  unit: 'reps',
  icon: '💪',
  color: '#10b981',
  goalDaily: 30,
  sortIndex: 0,
  archived: false,
})
const idGainage = await createSection({
  name: 'Gainage',
  type: 'duration',
  unit: 'min',
  sortIndex: 1,
  archived: false,
})
const idEau = await createSection({
  name: 'Eau',
  type: 'quantity',
  unit: 'cl',
  sortIndex: 2,
  archived: false,
})
check('3 sections créées avec id auto-incrémentés', [idTractions, idGainage, idEau].every((id) => Number.isInteger(id)))

let sections = await listSections()
check('listSections : 3 sections triées par sortIndex', sections.length === 3 && sections[0].name === 'Tractions' && sections[2].name === 'Eau')
check('createdAt/updatedAt peuplés', sections.every((s) => s.createdAt > 0 && s.updatedAt >= s.createdAt))

const g = await getSection(idGainage)
check('getSection trouve la bonne section', g?.name === 'Gainage' && g.type === 'duration')

/* ------------------------------------------------------------------ */
console.log('\n2. Sections : mise à jour / archive / réordonnancement')
await updateSection(idGainage, { name: 'Gainage planche', goalDaily: 6 * 60 })
const g2 = await getSection(idGainage)
check('updateSection renomme + change l’objectif', g2.name === 'Gainage planche' && g2.goalDaily === 360)
check('updatedAt rafraîchi par la mise à jour', g2.updatedAt >= g.createdAt)

await setSectionArchived(idEau, true)
sections = await listSections()
check('section archivée masquée par défaut', sections.length === 2 && !sections.some((s) => s.id === idEau))
check('listSections(true) inclut les archivées', (await listSections(true)).some((s) => s.id === idEau && s.archived))

await setSectionOrder([idEau, idTractions, idGainage])
sections = await listSections(true)
check('réordonnancement appliqué', sections.map((s) => s.id).join(',') === [idEau, idTractions, idGainage].join(','))

/* ------------------------------------------------------------------ */
console.log('\n3. Entrées : CRUD + agrégation du jour')
const today = new Date().toISOString().slice(0, 10) // (approx. locale suffisante pour le test)
const e1 = await addEntry({ sectionId: idTractions, date: today, time: '07:15', value: 12 })
const e2 = await addEntry({ sectionId: idTractions, date: today, time: '18:30', value: 10 })
const e3 = await addEntry({ sectionId: idTractions, date: '2026-12-01', time: '12:00', value: 20, note: 'série de 4' })
check('3 entrées ajoutées', [e1, e2, e3].every((id) => Number.isInteger(id)))

const dayEntries = await entriesForSectionAndDate(idTractions, today)
check('entriesForSectionAndDate : 2 entrées du jour', dayEntries.length === 2)
check('total du jour = somme des valeurs', dayEntries.reduce((t, e) => t + e.value, 0) === 22)

const range = await entriesForSectionRange(idTractions, '2026-12-01', today)
check('entriesForSectionRange : 3 entrées sur la période', range.length === 3)
check('index composé [sectionId+date] : requête directe', (await db.entries.where('[sectionId+date]').equals([idTractions, today]).count()) === 2)

await updateEntry(e3, { value: 25, note: 'record' })
const e3b = await db.entries.get(e3)
check('updateEntry modifie valeur + note', e3b.value === 25 && e3b.note === 'record')

await deleteEntry(e2)
check('deleteEntry supprime l’entrée', (await db.entries.get(e2)) === undefined)

/* ------------------------------------------------------------------ */
console.log('\n4. Cascade : suppression d’une section')
const idTemp = await createSection({ name: 'Temporaire', type: 'count', sortIndex: 9, archived: false })
await addEntry({ sectionId: idTemp, date: today, value: 5 })
check('section temporaire avec 1 entrée', (await db.entries.where('sectionId').equals(idTemp).count()) === 1)
await deleteSection(idTemp)
check('section supprimée', (await db.sections.get(idTemp)) === undefined)
check('ses entrées supprimées en cascade', (await db.entries.where('sectionId').equals(idTemp).count()) === 0)

/* ------------------------------------------------------------------ */
console.log('\n5. M6 : requête historique (sectionId, ordre inverse)')
const hist = await db.entries.where('sectionId').equals(idTractions).reverse().toArray()
check('historique : 2 entrées restantes', hist.length === 2)
check('historique : plus récente en premier', hist[0].id === e3 && hist[1].id === e1)

/* ------------------------------------------------------------------ */
console.log('\n6. Persistance : « relancer l’app » sans perte')
await db.close()
const db2 = new ComptonsDB()
const afterRestart = await db2.sections.orderBy('sortIndex').toArray()
check('sections survivent à la réouverture', afterRestart.length === 3)
check('entrées survivent à la réouverture', (await db2.entries.count()) === 2)
const tAfter = afterRestart.find((s) => s.name === 'Tractions')
check('données intactes après réouverture', tAfter !== undefined && (await db2.entries.where('sectionId').equals(tAfter.id).count()) === 2)
await db2.close()

/* ------------------------------------------------------------------ */
console.log('\n7. M9 : export JSON + import (fusion / remplacement)')
const exp = await import(join(here, '../src/lib/exportImport.ts'))
const { buildBackupText, parseBackup, importBackup } = exp
await db.open() // réouverture de l'instance après le test « relance » (§6)

// Round-trip : export de la base courante → validation
const [secDump, entDump] = await Promise.all([db.sections.toArray(), db.entries.toArray()])
const backup = parseBackup(buildBackupText(secDump, entDump, new Date().toISOString()))
check('export → parse : 3 sections, 2 entrées', backup.sections.length === 3 && backup.entries.length === 2)

// — Fusion : 1 section nouvelle + 1 existante (objectif modifié) + entrées modifiées
const tractions = backup.sections.find((s) => s.name === 'Tractions')
const merged = {
  app: 'comptons',
  version: 1,
  exportedAt: '',
  sections: [
    { id: 42, name: 'Importée', type: 'count', sortIndex: 10, archived: false, createdAt: 1, updatedAt: 1 },
    { ...tractions, goalDaily: 40 },
  ],
  entries: backup.entries.map((e) => ({ ...e, value: e.value + 100 })),
}
const sum1 = await importBackup(merged, 'merge')
check('fusion : 1 section ajoutée, 1 mise à jour', sum1.sectionsAdded === 1 && sum1.sectionsUpdated === 1)
check('fusion : 2 entrées mises à jour, 0 ajoutée', sum1.entriesUpdated === 2 && sum1.entriesAdded === 0)
check('fusion : 4 sections (3 + « Importée »)', (await db.sections.count()) === 4)
check('fusion : valeur mise à jour (+100)', (await db.entries.get(backup.entries[0].id))?.value === backup.entries[0].value + 100)
check('fusion : section « Importée » présente', (await db.sections.get(42))?.name === 'Importée')
check('fusion : objectif de « Tractions » mis à jour', (await db.sections.get(tractions.id))?.goalDaily === 40)

// — Remplacement : 1 section + 1 entrée seulement
const small = {
  app: 'comptons',
  version: 1,
  exportedAt: '',
  sections: [{ id: 7, name: 'Seule', type: 'duration', sortIndex: 0, archived: false, createdAt: 1, updatedAt: 1 }],
  entries: [{ id: 70, sectionId: 7, date: today, time: '09:00', value: 120, createdAt: 1 }],
}
const sum2 = await importBackup(small, 'replace')
check('remplacement : résumé (1/1 ajoutée, 0/0 mise à jour)', sum2.sectionsAdded === 1 && sum2.entriesAdded === 1 && sum2.sectionsUpdated === 0 && sum2.entriesUpdated === 0)
check('remplacement : base réduite à 1 section, 1 entrée', (await db.sections.count()) === 1 && (await db.entries.count()) === 1)
check('remplacement : FK entrée → section', (await db.entries.get(70))?.sectionId === 7)
await db.close()

/* ------------------------------------------------------------------ */
console.log(`\n${fail === 0 ? '✅' : '❌'} db-check : ${pass} OK, ${fail} échec(s)`)
process.exit(fail === 0 ? 0 : 1)
