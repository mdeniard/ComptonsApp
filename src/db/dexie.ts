/**
 * Couche de persistance locale (PLAN.md §3/§6-M2).
 *
 * IndexedDB via Dexie, 100 % local : aucun serveur, aucune donnée envoyée.
 * Le schéma est versionné (`.version(n)`) : toute évolution passe par une
 * nouvelle version + éventuelle migration (PLAN.md §7).
 */
import Dexie, { type Table } from 'dexie'
import { todayISO } from '../lib/dates.ts'
import type { Entry, Group, Section, SectionGoal } from '../types'

export class ComptonsDB extends Dexie {
  // 3e générique = type accepté par `add()` (sans `id`, auto-incrémenté par Dexie)
  sections!: Table<Section, number, Omit<Section, 'id'>>
  entries!: Table<Entry, number, Omit<Entry, 'id'>>
  groups!: Table<Group, number, Omit<Group, 'id'>>
  section_goals!: Table<SectionGoal, number, Omit<SectionGoal, 'id'>>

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

    // Version 3 — M13-C : table `section_goals` (historique des objectifs).
    // Migration **no-op** : nouvelle table vide ; les bases v1/v2 conservent
    // leurs repères par la règle de repli « aucune ligne → objectif courant
    // de la section » (pas de rétro-remplissage).
    this.version(3).stores({
      sections: '++id, sortIndex, archived',
      groups: '++id, sortIndex',
      section_goals: '++id, [sectionId+validFrom]',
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
  const id = await db.sections.add({ ...data, createdAt: now, updatedAt: now })
  // M13-C : 1ʳᵉ ligne d'historique des objectifs (validFrom = date de création).
  await db.section_goals.add({
    sectionId: id,
    goalDaily: data.goalDaily,
    goalWeekly: data.goalWeekly,
    goalMonthly: data.goalMonthly,
    validFrom: todayISO(),
    createdAt: now,
  })
  return id
}

const GOAL_KEYS = ['goalDaily', 'goalWeekly', 'goalMonthly'] as const

/** Met à jour une section (met aussi à jour `updatedAt`). */
export async function updateSection(
  id: number,
  changes: Partial<Omit<Section, 'id' | 'createdAt'>>,
): Promise<void> {
  const now = Date.now()
  await db.transaction('rw', db.sections, db.section_goals, async () => {
    const current = await db.sections.get(id)
    if (!current) return

    // 1. Mise à jour simple (les `undefined` sont ignorés par Dexie :
    //    unité/icône vides → conservées — comportement existant).
    await db.sections.update(id, { ...changes, updatedAt: now })

    // 2. M13-C : un objectif « effacé » (clé présente avec undefined) doit
    //    être réellement retiré de la section — `update()` ne le ferait pas
    //    (Dexie ignore les valeurs undefined → `modify` + `delete`).
    if (GOAL_KEYS.some((k) => k in changes && changes[k] === undefined)) {
      await db.sections.where(':id').equals(id).modify((s: Section) => {
        for (const k of GOAL_KEYS) {
          if (k in changes && changes[k] === undefined) delete s[k]
        }
        s.updatedAt = now
      })
    }

    // 3. M13-C : **changement** d'objectif (valeur différente, y compris
    //    effacé) → insertion d'une **nouvelle** ligne d'historique
    //    (snapshot complet, validFrom = aujourd'hui). Jamais de
    //    modification des lignes passées.
    const changed = GOAL_KEYS.some(
      (k) => (k in changes ? changes[k] : current[k]) !== current[k],
    )
    if (changed) {
      await db.section_goals.add({
        sectionId: id,
        goalDaily: 'goalDaily' in changes ? changes.goalDaily : current.goalDaily,
        goalWeekly: 'goalWeekly' in changes ? changes.goalWeekly : current.goalWeekly,
        goalMonthly: 'goalMonthly' in changes ? changes.goalMonthly : current.goalMonthly,
        validFrom: todayISO(),
        createdAt: now,
      })
    }
  })
}

/** Archive / déarchive une section. */
export function setSectionArchived(id: number, archived: boolean) {
  return db.sections.update(id, { archived, updatedAt: Date.now() })
}

/**
 * Supprime une section, ses entrées ET son historique d'objectifs
 * (cascade), dans une transaction.
 */
export async function deleteSection(id: number): Promise<void> {
  await db.transaction('rw', db.sections, db.entries, db.section_goals, async () => {
    await db.entries.where('sectionId').equals(id).delete()
    // NB : `Infinity` n'est pas une clé IndexedDB valide (nombres finis uniquement) —
    // bornes chaînes : `''` < toute date, `'\uffff'` > toute date ('YYYY-MM-DD').
    await db.section_goals
      .where('[sectionId+validFrom]')
      .between([id, ''], [id, '\uffff'], true, true)
      .delete()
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
/* Section goals (historique des objectifs, M13-C)                     */
/* ------------------------------------------------------------------ */

/**
 * Historique des objectifs d'une section, trié `validFrom` **croissant** —
 * requis par `goalOnDate` (`lib/goals.ts`). En cas de même `validFrom`
 * (création + changement d'objectif le même jour), le tie-break sur `id`
 * (ordre d'insertion) rend l'ordre **déterministe** : la ligne la plus
 * récente est la dernière. Bornes du `between` : `''` < toute date,
 * `'\uffff'` > toute date (`validFrom` = 'YYYY-MM-DD' ; `Infinity` n'est
 * pas une clé IndexedDB valide — nombres finis uniquement).
 */
export function listSectionGoals(sectionId: number): Promise<SectionGoal[]> {
  return db.section_goals
    .where('[sectionId+validFrom]')
    .between([sectionId, ''], [sectionId, '\uffff'], true, true)
    .toArray()
    .then((rows) =>
      rows.sort((a, b) =>
        a.validFrom === b.validFrom ? a.id - b.id : a.validFrom < b.validFrom ? -1 : 1,
      ),
    )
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

/* ------------------------------------------------------------------ */
/* Maintenance                                                         */
/* ------------------------------------------------------------------ */

/**
 * Vide TOUTES les tables de la base (réinitialisation de l'application —
 * Paramètres → Données). Un seul état de la base : vierge, comme au
 * premier lancement. Les réglages localStorage (thème, onboarding, …)
 * sont nettoyés par l'appelant.
 */
export async function resetApp(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear()
  })
}
