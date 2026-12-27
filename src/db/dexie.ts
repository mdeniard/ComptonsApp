/**
 * Couche de persistance locale (PLAN.md §3/§6-M2).
 *
 * IndexedDB via Dexie, 100 % local : aucun serveur, aucune donnée envoyée.
 * Le schéma est versionné (`.version(n)`) : toute évolution passe par une
 * nouvelle version + éventuelle migration (PLAN.md §7).
 */
import Dexie, { type Table } from 'dexie'
import type { Entry, Group, Section } from '../types'

export class ComptonsDB extends Dexie {
  // 3e générique = type accepté par `add()` (sans `id`, auto-incrémenté par Dexie)
  sections!: Table<Section, number, Omit<Section, 'id'>>
  entries!: Table<Entry, number, Omit<Entry, 'id'>>
  groups!: Table<Group, number, Omit<Group, 'id'>>

  constructor(name = 'comptons') {
    super(name)

    // Version 1 — schéma initial (PLAN.md §3 « Index Dexie »)
    this.version(1).stores({
      // ++id = auto-incrément (numérique, voir types/index.ts)
      sections: '++id, sortIndex, archived',
      entries: '++id, sectionId, [sectionId+date], date',
    })

    // Version 2 — M12-C : table `groups` (PLAN.md §6-M12-C).
    // Migration **no-op** sur les données existantes : nouvelle table vide,
    // `sections.groupId` absent = sans groupe (aucune donnée à migrer).
    // (`entries` est héritée de la v1 — les `.stores()` s'accumulent.)
    this.version(2).stores({
      sections: '++id, sortIndex, archived',
      groups: '++id, sortIndex',
    })
  }
}

/** Instance unique de la base pour toute l'app. */
export const db = new ComptonsDB()

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

/**
 * Liste les sections (non archivées par défaut), triées sur `sortIndex`.
 * Le nombre de sections est petit (< 100) : le filtre s'effectue côté mémoire.
 */
export async function listSections(includeArchived = false): Promise<Section[]> {
  const all = await db.sections.orderBy('sortIndex').toArray()
  return includeArchived ? all : all.filter((s) => !s.archived)
}

export function getSection(id: number) {
  return db.sections.get(id)
}

/** Crée une section ; renvoie son id. */
export async function createSection(
  data: Omit<Section, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<number> {
  const now = Date.now()
  return db.sections.add({ ...data, createdAt: now, updatedAt: now })
}

/** Met à jour une section (met aussi à jour `updatedAt`). */
export async function updateSection(
  id: number,
  changes: Partial<Omit<Section, 'id' | 'createdAt'>>,
): Promise<void> {
  await db.sections.update(id, { ...changes, updatedAt: Date.now() })
}

/** Archive / déarchive une section. */
export function setSectionArchived(id: number, archived: boolean) {
  return db.sections.update(id, { archived, updatedAt: Date.now() })
}

/**
 * Supprime une section ET ses entrées (cascade), dans une transaction.
 */
export async function deleteSection(id: number): Promise<void> {
  await db.transaction('rw', db.sections, db.entries, async () => {
    await db.entries.where('sectionId').equals(id).delete()
    await db.sections.delete(id)
  })
}

/**
 * Réordonne les sections : reçoit la liste des ids dans le nouvel ordre.
 * (Utilisé par le glisser-déposer du M4.)
 */
export async function setSectionOrder(idsInOrder: number[]): Promise<void> {
  await db.transaction('rw', db.sections, async () => {
    await Promise.all(
      idsInOrder.map((id, index) => db.sections.update(id, { sortIndex: index })),
    )
  })
}

/* ------------------------------------------------------------------ */
/* Groups (M12-C)                                                      */
/* ------------------------------------------------------------------ */

/** Liste les groupes, triés sur `sortIndex`. */
export function listGroups(): Promise<Group[]> {
  return db.groups.orderBy('sortIndex').toArray()
}

/** Crée un groupe ; renvoie son id. */
export async function createGroup(
  data: Omit<Group, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<number> {
  const now = Date.now()
  return db.groups.add({ ...data, createdAt: now, updatedAt: now })
}

/** Met à jour un groupe (met aussi à jour `updatedAt`). */
export async function updateGroup(
  id: number,
  changes: Partial<Omit<Group, 'id' | 'createdAt'>>,
): Promise<void> {
  await db.groups.update(id, { ...changes, updatedAt: Date.now() })
}

/** Réordonne les groupes : reçoit la liste des ids dans le nouvel ordre. */
export async function setGroupOrder(idsInOrder: number[]): Promise<void> {
  await db.transaction('rw', db.groups, async () => {
    await Promise.all(
      idsInOrder.map((id, index) => db.groups.update(id, { sortIndex: index })),
    )
  })
}

/**
 * Supprime un groupe (transaction, PLAN.md §6-M12-C) : les sections du
 * groupe passent « sans groupe » (propriété `groupId` retirée), puis le
 * groupe est supprimé — pas de référence orpheline, pas de cascade sur
 * les sections (elles restent intactes).
 */
export async function deleteGroup(id: number): Promise<void> {
  await db.transaction('rw', db.groups, db.sections, async () => {
    await detachSectionsFromGroup(id)
    await db.groups.delete(id)
  })
}

/**
 * Attache une section à un groupe, ou la détache (`groupId = null` →
 * retrait de la propriété : **absente = sans groupe**, cohérent avec la
 * migration v1 → v2). NB : `update()` avec `undefined` ne supprime pas la
 * propriété (Dexie), d'où le `modify` + `delete` ici.
 */
export async function setSectionGroup(sectionId: number, groupId: number | null): Promise<void> {
  if (groupId == null) {
    await db.sections.where(':id').equals(sectionId).modify((s: Section) => {
      delete s.groupId
      s.updatedAt = Date.now()
    })
  } else {
    await db.sections.update(sectionId, { groupId, updatedAt: Date.now() })
  }
}

/** Retire la propriété `groupId` de toutes les sections d'un groupe. */
async function detachSectionsFromGroup(groupId: number): Promise<void> {
  const members = await db.sections.filter((s) => s.groupId === groupId).toArray()
  await Promise.all(
    members.map((s) =>
      db.sections.where(':id').equals(s.id).modify((sec: Section) => {
        delete sec.groupId
        sec.updatedAt = Date.now()
      }),
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Entries                                                             */
/* ------------------------------------------------------------------ */

/** Ajoute une entrée ; renvoie son id. */
export async function addEntry(
  data: Omit<Entry, 'id' | 'createdAt'>,
): Promise<number> {
  return db.entries.add({ ...data, createdAt: Date.now() })
}

/** Met à jour une entrée. */
export function updateEntry(id: number, changes: Partial<Omit<Entry, 'id' | 'createdAt'>>) {
  return db.entries.update(id, changes)
}

/** Supprime une entrée. */
export function deleteEntry(id: number) {
  return db.entries.delete(id)
}

/**
 * Entrées d'une section sur une période [from, to] inclus (dates 'YYYY-MM-DD').
 * Utilise l'index composé `[sectionId+date]` (PLAN.md §7 « Performance »).
 */
export function entriesForSectionRange(sectionId: number, from: string, to: string) {
  return db.entries
    .where('[sectionId+date]')
    .between([sectionId, from], [sectionId, to], true, true)
    .toArray()
}

/** Entrées d'une section pour un jour précis (vue « Aujourd'hui », M3). */
export function entriesForSectionAndDate(sectionId: number, date: string) {
  return db.entries.where('[sectionId+date]').equals([sectionId, date]).toArray()
}

/** Compteur d'entrées d'une section (diagnostic / états vides). */
export function countEntriesForSection(sectionId: number) {
  return db.entries.where('sectionId').equals(sectionId).count()
}
