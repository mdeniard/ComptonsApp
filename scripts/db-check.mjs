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
 *   8. M13-C : migration v2 → v3 (no-op, sans perte) + table `section_goals`
 *   9. M12-C : CRUD groupes (créer/renommer/icône/réordonner/supprimer)
 *      + détachement des sections à la suppression d'un groupe
 *   10. M9/M12-C/M13-C : export JSON v3 (groupes + objectifs) + import
 *       fusion/remplacement
 *   11. M13-C : historique des objectifs (goalOnDate, écritures, repères
 *       heatmap par date, cascade suppression)
 *   12. M13-C : compatibilité des imports (backups v1/v2 sans section_goals,
 *       rejets v3)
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
  // M13-C : historique des objectifs
  listSectionGoals,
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
  color: '#F77C34',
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
// (v3) : upgrade Dexie automatique, données intactes, tables créées.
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

const mig = new ComptonsDB(MIG_NAME) // montée v1 → v2 → v3 (no-op sur les données)
const migSections = await mig.sections.toArray()
const migEntries = await mig.entries.toArray()
check('migration : section conservée', migSections.length === 1 && migSections[0].name === 'Héritage' && migSections[0].archived === false)
check('migration : entrée conservée (note incluse)', migEntries.length === 1 && migEntries[0].note === 'ancienne' && migEntries[0].value === 7)
check('migration : section sans groupId (absent = sans groupe)', migSections[0].groupId === undefined)
check('migration : table groups créée et vide', (await mig.groups.count()) === 0)
check('migration : table section_goals créée et vide', (await mig.section_goals.count()) === 0)
await mig.close()

/* ------------------------------------------------------------------ */
console.log('\n8. M13-C : migration v2 → v3 (no-op, sans perte)')
// Une base v2 (avec groups) est montée par ComptonsDB (v3) : la table
// section_goals apparaît vide ; pas de rétro-remplissage (le repli
// « objectif courant » couvre l'affichage des jours passés).
const MIG3_NAME = 'comptons-migration-v3-test'
const v2db = new Dexie(MIG3_NAME)
v2db.version(2).stores({
  sections: '++id, sortIndex, archived',
  entries: '++id, sectionId, [sectionId+date], date',
  groups: '++id, sortIndex',
})
await v2db.groups.add({ name: 'Sport v2', icon: '🏋️', sortIndex: 0, createdAt: 1000, updatedAt: 1000 })
const mig3Sec = await v2db.sections.add({
  name: 'Héritage v2', type: 'count', unit: 'reps', sortIndex: 0, archived: false, groupId: 1, goalDaily: 25, createdAt: 1000, updatedAt: 1000,
})
await v2db.entries.add({ sectionId: mig3Sec, date: '2025-06-01', time: '10:00', value: 9, createdAt: 1000 })
await v2db.close()

const mig3 = new ComptonsDB(MIG3_NAME) // montée v2 → v3
const mig3Sections = await mig3.sections.toArray()
check('migration v2→v3 : section conservée (groupId + objectif inclus)', mig3Sections.length === 1 && mig3Sections[0].groupId === 1 && mig3Sections[0].goalDaily === 25)
check('migration v2→v3 : entrée + groupe conservés', (await mig3.entries.count()) === 1 && (await mig3.groups.get(1))?.name === 'Sport v2')
check('migration v2→v3 : table section_goals créée et vide (pas de rétro-remplissage)', (await mig3.section_goals.count()) === 0)
await mig3.close()

/* ------------------------------------------------------------------ */
console.log('\n9. M12-C : groupes (CRUD + détachement des sections)')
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
console.log('\n10. M9/M12-C/M13-C : export JSON v3 + import (fusion / remplacement)')
const exp = await import(join(here, '../src/lib/exportImport.ts'))
const { buildBackupText, parseBackup, importBackup, BACKUP_FORMAT_VERSION } = exp
const { todayISO, shiftDate } = await import(join(here, '../src/lib/dates.ts'))

// Round-trip : export de la base courante → validation (format v3)
const [grpDump, secDump, sgDump, entDump] = await Promise.all([
  db.groups.toArray(), db.sections.toArray(), db.section_goals.toArray(), db.entries.toArray(),
])
const backup = parseBackup(buildBackupText(grpDump, secDump, sgDump, entDump, new Date().toISOString()))
check('export : format v3 (BACKUP_FORMAT_VERSION = 3)', backup.version === BACKUP_FORMAT_VERSION && BACKUP_FORMAT_VERSION === 3)
check('export → parse : 1 groupe, 3 sections, 2 entrées', backup.groups.length === 1 && backup.sections.length === 3 && backup.entries.length === 2)
check('export → parse : historique des objectifs conservé (≥ 1 ligne/section, FK valides)', backup.section_goals.length >= 3 && backup.section_goals.every((g) => backup.sections.some((s) => s.id === g.sectionId)))

// — Fusion : 1 nouveau groupe + 1 section nouvelle attachée + 1 existante
//   (objectif modifié) + 2 lignes d'objectifs (1 pour la nouvelle section,
//   1 ajoutée à l'historique de « Tractions »)
const tractions = backup.sections.find((s) => s.name === 'Tractions')
const merged = {
  app: 'comptons',
  version: 3,
  exportedAt: '',
  groups: [{ id: 100, name: 'Importé', icon: '📦', sortIndex: 5, createdAt: 1, updatedAt: 1 }],
  sections: [
    { id: 42, name: 'Importée', type: 'count', sortIndex: 10, archived: false, createdAt: 1, updatedAt: 1, groupId: 100 },
    { ...tractions, goalDaily: 40 },
  ],
  section_goals: [
    { id: 900, sectionId: 42, goalDaily: 10, validFrom: '2026-01-01', createdAt: 1 },
    { id: 901, sectionId: tractions.id, goalDaily: 40, validFrom: '2026-01-05', createdAt: 1 },
  ],
  entries: backup.entries.map((e) => ({ ...e, value: e.value + 100 })),
}
const sum1 = await importBackup(merged, 'merge')
check('fusion v3 : 1 groupe ajouté, 0 mis à jour', sum1.groupsAdded === 1 && sum1.groupsUpdated === 0)
check('fusion : 1 section ajoutée, 1 mise à jour', sum1.sectionsAdded === 1 && sum1.sectionsUpdated === 1)
check('fusion v3 : 2 lignes d’objectifs ajoutées, 0 mises à jour', sum1.goalsAdded === 2 && sum1.goalsUpdated === 0)
check('fusion : 2 entrées mises à jour, 0 ajoutée', sum1.entriesUpdated === 2 && sum1.entriesAdded === 0)
check('fusion : groupe « Importé » présent', (await db.groups.get(100))?.name === 'Importé')
check('fusion : section « Importée » attachée au groupe', (await db.sections.get(42))?.groupId === 100)
check('fusion : 4 sections (3 + « Importée »)', (await db.sections.count()) === 4)
check('fusion : valeur mise à jour (+100)', (await db.entries.get(backup.entries[0].id))?.value === backup.entries[0].value + 100)
check('fusion : objectif de « Tractions » mis à jour', (await db.sections.get(tractions.id))?.goalDaily === 40)
check('fusion : historique d’objectifs restauré (section 42 + « Tractions »)', (await listSectionGoals(42)).length === 1 && (await listSectionGoals(tractions.id)).some((g) => g.id === 901 && g.goalDaily === 40))

// — Un backup v1 (sans `groups` ni `section_goals`) reste importable
const v1Text = JSON.stringify({
  app: 'comptons',
  version: 1,
  exportedAt: '',
  sections: [{ id: 50, name: 'V1', type: 'count', sortIndex: 11, archived: false, createdAt: 1, updatedAt: 1 }],
  entries: [],
})
const v1Backup = parseBackup(v1Text)
check('backup v1 : parse OK, groupes + objectifs normalisés à []', v1Backup.groups.length === 0 && v1Backup.section_goals.length === 0 && v1Backup.sections.length === 1)
const sumV1 = await importBackup(v1Backup, 'merge')
check('import v1 : 1 section ajoutée, 0 groupe, 0 objectif', sumV1.sectionsAdded === 1 && sumV1.groupsAdded === 0 && sumV1.goalsAdded === 0 && (await db.sections.get(50))?.name === 'V1')

// — Remplacement : 1 groupe + 1 section attachée + 1 objectif + 1 entrée
const small = {
  app: 'comptons',
  version: 3,
  exportedAt: '',
  groups: [{ id: 9, name: 'Seul groupe', icon: '🎯', sortIndex: 0, createdAt: 1, updatedAt: 1 }],
  sections: [{ id: 7, name: 'Seule', type: 'duration', sortIndex: 0, archived: false, createdAt: 1, updatedAt: 1, groupId: 9 }],
  section_goals: [{ id: 9, sectionId: 7, goalDaily: 60, validFrom: '2026-01-01', createdAt: 1 }],
  entries: [{ id: 70, sectionId: 7, date: today, time: '09:00', value: 120, createdAt: 1 }],
}
const sum2 = await importBackup(small, 'replace')
check('remplacement v3 : résumé (1/1/1/1 ajoutés, 0/0/0/0 mis à jour)', sum2.groupsAdded === 1 && sum2.sectionsAdded === 1 && sum2.goalsAdded === 1 && sum2.entriesAdded === 1 && sum2.groupsUpdated === 0 && sum2.sectionsUpdated === 0 && sum2.goalsUpdated === 0 && sum2.entriesUpdated === 0)
check('remplacement : base réduite à 1 groupe, 1 section, 1 objectif, 1 entrée', (await db.groups.count()) === 1 && (await db.sections.count()) === 1 && (await db.section_goals.count()) === 1 && (await db.entries.count()) === 1)
check('remplacement : FK section → groupe', (await db.sections.get(7))?.groupId === 9)
check('remplacement : FK objectif → section', (await listSectionGoals(7)).length === 1)
check('remplacement : FK entrée → section', (await db.entries.get(70))?.sectionId === 7)

/* ------------------------------------------------------------------ */
console.log('\n11. M13-C : historique des objectifs (le repère suit l’objectif du jour)')
const { goalOnDate } = await import(join(here, '../src/lib/goals.ts'))
const { buildHeatmapDays } = await import(join(here, '../src/lib/heatmap.ts'))
const t0 = todayISO()

// — goalOnDate : fonction pure (sans DB)
const line = (id, validFrom, goalDaily) => ({ id, sectionId: 1, goalDaily, validFrom, createdAt: 1 })
check('goalOnDate : aucune ligne → objectif courant', goalOnDate([], '2026-01-15', 30) === 30)
check('goalOnDate : ligne validFrom > D → objectif courant', goalOnDate([line(1, '2026-02-01', 40)], '2026-01-15', 30) === 30)
check('goalOnDate : ligne validFrom ≤ D → objectif de la ligne', goalOnDate([line(1, '2026-01-01', 40)], '2026-01-15', 30) === 40)
check('goalOnDate : lignes multiples → dernière ligne validFrom ≤ D', goalOnDate([line(1, '2026-01-01', 40), line(2, '2026-01-10', 50), line(3, '2026-02-01', 60)], '2026-01-15', 30) === 50)
check('goalOnDate : ligne sans goalDaily → objectif effacé (undefined)', goalOnDate([line(1, '2026-01-01', 40), line(2, '2026-01-10', undefined)], '2026-01-15', 30) === undefined)

// — Écritures : création / changement / sans changement / effacement
const gSecId = await createSection({ name: 'Objectifs', type: 'count', unit: 'reps', sortIndex: 50, archived: false, goalDaily: 20 })
let gHist = await listSectionGoals(gSecId)
check('createSection : 1ʳᵉ ligne d’objectifs (validFrom = aujourd’hui, snapshot)', gHist.length === 1 && gHist[0].validFrom === t0 && gHist[0].goalDaily === 20)

await updateSection(gSecId, { name: 'Objectifs', goalDaily: 30 })
gHist = await listSectionGoals(gSecId)
check('changement d’objectif : nouvelle ligne (validFrom = aujourd’hui)', gHist.length === 2 && gHist[1].validFrom === t0 && gHist[1].goalDaily === 30)
check('changement d’objectif : ligne passée inchangée', gHist[0].goalDaily === 20 && gHist[0].id < gHist[1].id)
check('changement d’objectif : la section garde son objectif courant', (await getSection(gSecId)).goalDaily === 30)

await updateSection(gSecId, { name: 'Objectifs bis' })
gHist = await listSectionGoals(gSecId)
check('sans changement d’objectif (renommage) : pas de nouvelle ligne', gHist.length === 2 && (await getSection(gSecId)).name === 'Objectifs bis')

await updateSection(gSecId, { goalDaily: undefined, goalWeekly: 100 })
gHist = await listSectionGoals(gSecId)
check('effacement d’objectif : propriété réellement retirée de la section', (await getSection(gSecId)).goalDaily === undefined)
check('effacement d’objectif : nouvelle ligne sans goalDaily (snapshot complet : weekly)', gHist.length === 3 && gHist[2].goalDaily === undefined && gHist[2].goalWeekly === 100)

await updateSection(gSecId, { goalDaily: 20 }) // objectif courant = 20

// — Repères heatmap : chaque jour est comparé à l’objectif **de l’époque**
// Lignes rétro-datées (directement, pour simuler des changements passés) :
//   -30 j → objectif 50 ; -10 j → objectif 30 ; courant (aujourd’hui) → 20
await db.section_goals.add({ sectionId: gSecId, goalDaily: 50, validFrom: shiftDate(t0, -30), createdAt: 1 })
await db.section_goals.add({ sectionId: gSecId, goalDaily: 30, validFrom: shiftDate(t0, -10), createdAt: 2 })
const dEra50a = shiftDate(t0, -20) // époque « 50 »
const dEra50b = shiftDate(t0, -15) // époque « 50 »
const dEra30 = shiftDate(t0, -5) // époque « 30 »
const totals = new Map([[dEra50a, 60], [dEra50b, 40], [dEra30, 25], [t0, 25]])
const gHistFull = await listSectionGoals(gSecId)
const gSecCurrent = (await getSection(gSecId)).goalDaily
const days = buildHeatmapDays(totals, (iso) => goalOnDate(gHistFull, iso, gSecCurrent), 'all', new Date(), shiftDate(t0, -30))
const byDate = Object.fromEntries(days.map((d) => [d.date, d]))
check('repères : jour passé (objectif 50 de l’époque) → 60 ≥ 50 → atteint', byDate[dEra50a]?.goalReached === true)
check('repères : jour passé (objectif 50 de l’époque) → 40 < 50 → non atteint', byDate[dEra50b]?.goalReached === false)
check('repères : jour passé (objectif 30 de l’époque) → 25 < 30 → non atteint (l’actuel 20 ne réévalue pas le passé)', byDate[dEra30]?.goalReached === false)
check('repères : aujourd’hui (objectif courant 20) → 25 ≥ 20 → atteint', byDate[t0]?.goalReached === true)

// — Cascade : supprimer la section supprime son historique d’objectifs
await deleteSection(gSecId)
check('deleteSection : historique d’objectifs supprimé (cascade)', (await db.section_goals.where('[sectionId+validFrom]').between([gSecId, ''], [gSecId, '\uffff'], true, true).count()) === 0 && (await getSection(gSecId)) === undefined)

/* ------------------------------------------------------------------ */
console.log('\n12. M13-C : backup v3 + compatibilité des imports v1/v2')
// — Round-trip v3 de la base courante (avec historique d’objectifs)
const [g3dump, s3dump, sg3dump, e3dump] = await Promise.all([db.groups.toArray(), db.sections.toArray(), db.section_goals.toArray(), db.entries.toArray()])
const backup3 = parseBackup(buildBackupText(g3dump, s3dump, sg3dump, e3dump, new Date().toISOString()))
check('round-trip v3 : version 3 + section_goals conservés (FK valides)', backup3.version === 3 && backup3.section_goals.length === sg3dump.length && sg3dump.length > 0 && backup3.section_goals.every((g) => backup3.sections.some((s) => s.id === g.sectionId)))

// — Un backup v2 (sans `section_goals`) reste importable : repli « objectif courant »
const v2Text = JSON.stringify({
  app: 'comptons',
  version: 2,
  exportedAt: '',
  groups: [],
  sections: [{ id: 60, name: 'V2', type: 'count', sortIndex: 20, archived: false, createdAt: 1, updatedAt: 1 }],
  entries: [],
})
const b2 = parseBackup(v2Text)
check('backup v2 (sans section_goals) : parse OK, section_goals = []', b2.version === 2 && b2.section_goals.length === 0)
const sumV2 = await importBackup(b2, 'merge')
check('import v2 : 1 section ajoutée, 0 ligne d’objectifs', sumV2.sectionsAdded === 1 && sumV2.goalsAdded === 0 && (await db.sections.get(60))?.name === 'V2')
check('section importée sans historique : 0 ligne (repli = objectif courant à l’affichage)', (await listSectionGoals(60)).length === 0)

// — Rejets v3
const sec7 = { id: 7, name: 'X', type: 'count', sortIndex: 0, archived: false, createdAt: 1, updatedAt: 1 }
const v3of = (over = {}) => JSON.stringify({ app: 'comptons', version: 3, exportedAt: '', groups: [], sections: [], entries: [], section_goals: [], ...over })
const reject3 = (text, name) => {
  let threw = false
  try {
    parseBackup(text)
  } catch {
    threw = true
  }
  check(name, threw)
}
check('v3 : ligne d’objectifs valide acceptée (FK section présente)', parseBackup(v3of({ sections: [sec7], section_goals: [{ id: 1, sectionId: 7, goalDaily: 5, validFrom: '2026-01-01', createdAt: 1 }] })).section_goals.length === 1)
reject3(v3of({ section_goals: [{ id: 1, sectionId: 999, goalDaily: 5, validFrom: '2026-01-01', createdAt: 1 }] }), 'rejet v3 : ligne d’objectifs → section inexistante')
reject3(v3of({ sections: [sec7], section_goals: [{ id: 1, sectionId: 7, goalDaily: 5, validFrom: '01/01/2026', createdAt: 1 }] }), 'rejet v3 : validFrom au format invalide')
reject3(v3of({ sections: [sec7], section_goals: [{ id: 1, sectionId: 7, goalDaily: -5, validFrom: '2026-01-01', createdAt: 1 }] }), 'rejet v3 : objectif négatif')
reject3(v3of({ sections: [sec7], section_goals: 'non' }), 'rejet v3 : section_goals non tableau')
await db.close()

/* ------------------------------------------------------------------ */
console.log(`\n${fail === 0 ? '✅' : '❌'} db-check : ${pass} OK, ${fail} échec(s)`)
process.exit(fail === 0 ? 0 : 1)
