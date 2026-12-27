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
 *   7. M12-C : migration v1 → v2 (no-op, sans perte) + table `groups`
 *   8. M12-C : CRUD groupes (créer/renommer/icône/réordonner/supprimer)
 *      + détachement des sections à la suppression d'un groupe
 *   9. M9/M12-C : export JSON v2 (groupes) + import fusion/remplacement,
 *      backup v1 toujours importable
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
  // M12-C : groupes
  listGroups,
  createGroup,
  updateGroup,
  setGroupOrder,
  deleteGroup,
  setSectionGroup,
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
console.log('\n7. M12-C : migration v1 → v2 (no-op, sans perte)')
// Une base « ancienne » (schéma v1 uniquement) est montée par ComptonsDB
// (v2) : upgrade Dexie automatique, données intactes, table groups créée.
const { default: Dexie } = await import('dexie')
const MIG_NAME = 'comptons-migration-test'
const v1 = new Dexie(MIG_NAME)
v1.version(1).stores({
  sections: '++id, sortIndex, archived',
  entries: '++id, sectionId, [sectionId+date], date',
})
const migSectionId = await v1.sections.add({
  name: 'Héritage', type: 'count', unit: 'reps', sortIndex: 0, archived: false, createdAt: 1000, updatedAt: 1000,
})
await v1.entries.add({ sectionId: migSectionId, date: '2025-06-01', time: '10:00', value: 7, note: 'ancienne', createdAt: 1000 })
await v1.close()

const mig = new ComptonsDB(MIG_NAME) // montée v1 → v2 (no-op sur les données)
const migSections = await mig.sections.toArray()
const migEntries = await mig.entries.toArray()
check('migration : section conservée', migSections.length === 1 && migSections[0].name === 'Héritage' && migSections[0].archived === false)
check('migration : entrée conservée (note incluse)', migEntries.length === 1 && migEntries[0].note === 'ancienne' && migEntries[0].value === 7)
check('migration : section sans groupId (absent = sans groupe)', migSections[0].groupId === undefined)
check('migration : table groups créée et vide', (await mig.groups.count()) === 0)
await mig.close()

/* ------------------------------------------------------------------ */
console.log('\n8. M12-C : groupes (CRUD + détachement des sections)')
await db.open() // réouverture de l'instance après le test « relance » (§6)
const gSport = await createGroup({ name: 'Sport', icon: '🏋️', sortIndex: 0 })
const gAlim = await createGroup({ name: 'Alimentation', icon: '🍎', sortIndex: 1 })
check('2 groupes créés (id auto-incrémentés)', [gSport, gAlim].every((id) => Number.isInteger(id)))
let groups = await listGroups()
check('listGroups : 2 groupes triés par sortIndex', groups.length === 2 && groups[0].name === 'Sport' && groups[1].name === 'Alimentation')
check('horodatages groupes peuplés', groups.every((g) => g.createdAt > 0 && g.updatedAt >= g.createdAt))

await updateGroup(gAlim, { name: 'Alim', icon: '🥦' })
const alim = await db.groups.get(gAlim)
check('updateGroup : renommé + icône changée', alim.name === 'Alim' && alim.icon === '🥦')

await setGroupOrder([gAlim, gSport])
groups = await listGroups()
check('setGroupOrder : réordonné (Alim → Sport)', groups[0].id === gAlim && groups[1].id === gSport)

// Affectation / détachement d'une section
await setSectionGroup(idTractions, gSport)
check('setSectionGroup : section attachée au groupe', (await getSection(idTractions)).groupId === gSport)
await setSectionGroup(idTractions, null)
check('setSectionGroup(null) : propriété retirée (absent = sans groupe)', (await getSection(idTractions)).groupId === undefined)

// Suppression d'un groupe : ses sections restent intactes, sans groupe
await setSectionGroup(idTractions, gSport)
await setSectionGroup(idGainage, gSport)
const nEntriesBefore = await db.entries.where('sectionId').equals(idTractions).count()
await deleteGroup(gSport)
check('deleteGroup : groupe supprimé', (await db.groups.get(gSport)) === undefined)
check('deleteGroup : sections intactes et détachées', (await getSection(idTractions)).groupId === undefined && (await getSection(idGainage)).groupId === undefined && (await getSection(idTractions)).name === 'Tractions')
check('deleteGroup : entrées des sections intactes', (await db.entries.where('sectionId').equals(idTractions).count()) === nEntriesBefore)

/* ------------------------------------------------------------------ */
console.log('\n9. M9/M12-C : export JSON + import (fusion / remplacement) avec groupes')
const exp = await import(join(here, '../src/lib/exportImport.ts'))
const { buildBackupText, parseBackup, importBackup, BACKUP_FORMAT_VERSION } = exp

// Round-trip : export de la base courante → validation (format v2)
const [grpDump, secDump, entDump] = await Promise.all([db.groups.toArray(), db.sections.toArray(), db.entries.toArray()])
const backup = parseBackup(buildBackupText(grpDump, secDump, entDump, new Date().toISOString()))
check('export : format v2 (BACKUP_FORMAT_VERSION = 2)', backup.version === BACKUP_FORMAT_VERSION && BACKUP_FORMAT_VERSION === 2)
check('export → parse : 1 groupe, 3 sections, 2 entrées', backup.groups.length === 1 && backup.sections.length === 3 && backup.entries.length === 2)

// — Fusion : 1 nouveau groupe + 1 section nouvelle attachée + 1 existante (objectif modifié)
const tractions = backup.sections.find((s) => s.name === 'Tractions')
const merged = {
  app: 'comptons',
  version: 2,
  exportedAt: '',
  groups: [{ id: 100, name: 'Importé', icon: '📦', sortIndex: 5, createdAt: 1, updatedAt: 1 }],
  sections: [
    { id: 42, name: 'Importée', type: 'count', sortIndex: 10, archived: false, createdAt: 1, updatedAt: 1, groupId: 100 },
    { ...tractions, goalDaily: 40 },
  ],
  entries: backup.entries.map((e) => ({ ...e, value: e.value + 100 })),
}
const sum1 = await importBackup(merged, 'merge')
check('fusion v2 : 1 groupe ajouté, 0 mis à jour', sum1.groupsAdded === 1 && sum1.groupsUpdated === 0)
check('fusion : 1 section ajoutée, 1 mise à jour', sum1.sectionsAdded === 1 && sum1.sectionsUpdated === 1)
check('fusion : 2 entrées mises à jour, 0 ajoutée', sum1.entriesUpdated === 2 && sum1.entriesAdded === 0)
check('fusion : groupe « Importé » présent', (await db.groups.get(100))?.name === 'Importé')
check('fusion : section « Importée » attachée au groupe', (await db.sections.get(42))?.groupId === 100)
check('fusion : 4 sections (3 + « Importée »)', (await db.sections.count()) === 4)
check('fusion : valeur mise à jour (+100)', (await db.entries.get(backup.entries[0].id))?.value === backup.entries[0].value + 100)
check('fusion : objectif de « Tractions » mis à jour', (await db.sections.get(tractions.id))?.goalDaily === 40)

// — Un backup v1 (sans `groups`) reste importable (sections → sans groupe)
const v1Text = JSON.stringify({
  app: 'comptons',
  version: 1,
  exportedAt: '',
  sections: [{ id: 50, name: 'V1', type: 'count', sortIndex: 11, archived: false, createdAt: 1, updatedAt: 1 }],
  entries: [],
})
const v1Backup = parseBackup(v1Text)
check('backup v1 : parse OK, groupes normalisés à []', v1Backup.groups.length === 0 && v1Backup.sections.length === 1)
const sumV1 = await importBackup(v1Backup, 'merge')
check('import v1 : 1 section ajoutée, 0 groupe', sumV1.sectionsAdded === 1 && sumV1.groupsAdded === 0 && (await db.sections.get(50))?.name === 'V1')

// — Remplacement : 1 groupe + 1 section attachée + 1 entrée seulement
const small = {
  app: 'comptons',
  version: 2,
  exportedAt: '',
  groups: [{ id: 9, name: 'Seul groupe', icon: '🎯', sortIndex: 0, createdAt: 1, updatedAt: 1 }],
  sections: [{ id: 7, name: 'Seule', type: 'duration', sortIndex: 0, archived: false, createdAt: 1, updatedAt: 1, groupId: 9 }],
  entries: [{ id: 70, sectionId: 7, date: today, time: '09:00', value: 120, createdAt: 1 }],
}
const sum2 = await importBackup(small, 'replace')
check('remplacement v2 : résumé (1 groupe / 1 section / 1 entrée ajoutés)', sum2.groupsAdded === 1 && sum2.sectionsAdded === 1 && sum2.entriesAdded === 1 && sum2.groupsUpdated === 0 && sum2.sectionsUpdated === 0 && sum2.entriesUpdated === 0)
check('remplacement : base réduite à 1 groupe, 1 section, 1 entrée', (await db.groups.count()) === 1 && (await db.sections.count()) === 1 && (await db.entries.count()) === 1)
check('remplacement : FK section → groupe', (await db.sections.get(7))?.groupId === 9)
check('remplacement : FK entrée → section', (await db.entries.get(70))?.sectionId === 7)
await db.close()

/* ------------------------------------------------------------------ */
console.log(`\n${fail === 0 ? '✅' : '❌'} db-check : ${pass} OK, ${fail} échec(s)`)
process.exit(fail === 0 ? 0 : 1)
