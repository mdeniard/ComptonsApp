/**
 * Export / import de données (PLAN.md §4 `lib/exportImport.ts`, §6-M9).
 *
 * - **Export JSON** : backup complet (sections + entrées), format versionné.
 * - **Export CSV**  : les entrées, une ligne par entrée (séparateur « ; » —
 *   convention Excel en français — + BOM UTF-8 pour que Excel détecte l'encodage).
 * - **Import JSON** : validation stricte (structure, champs, clés étrangères)
 *   + mode **fusion** (upsert par id) ou **remplacement** (effacer puis restaurer).
 *
 * Les fonctions pures (`parseBackup`, `buildBackupText`, `toCSVText`) sont
 * testées sans DB dans `scripts/export-import-check.ts` ; les fonctions DB
 * (`buildBackupJSON`, `buildCSV`, `importBackup`) le sont dans `scripts/db-check.mjs`.
 *
 * NB : imports relatifs avec extension `.ts` explicite — résolus à la fois par
 * Vite et par Node (type-stripping, scripts/db-check.mjs).
 */
import { db } from '../db/dexie.ts'
import type { Entry, Group, Section, SectionGoal, SectionType } from '../types/index.ts'

/**
 * Version du format de backup (à monter à chaque évolution du schéma).
 * v2 (M12-C) : ajout des `groups` + `sections.groupId`.
 * v3 (M13-C) : ajout de `section_goals` (historique des objectifs).
 */
export const BACKUP_FORMAT_VERSION = 3

const APP_ID = 'comptons'
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/
const SECTION_TYPES: readonly SectionType[] = ['count', 'duration', 'quantity']

/** Backup complet (format d'export JSON). */
export interface ComptonsBackup {
  app: string
  version: number
  /** Date d'export (ISO 8601), '' si absente. */
  exportedAt: string
  /** M12-C : groupes (toujours présent après `parseBackup` — [] pour un v1). */
  groups: Group[]
  sections: Section[]
  /** M13-C : historique des objectifs ([] pour un v1/v2). */
  section_goals: SectionGoal[]
  entries: Entry[]
}

/* ------------------------------------------------------------------ */
/* Validation pure (sans DB)                                           */
/* ------------------------------------------------------------------ */

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}
const isStr = (v: unknown): v is string => typeof v === 'string'
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isBool = (v: unknown): v is boolean => typeof v === 'boolean'

function validateGroup(raw: unknown): Group {
  if (!isRecord(raw)) throw new Error('Un groupe du backup est illisible.')
  const { id, name, sortIndex, createdAt, updatedAt } = raw
  if (!isNum(id) || id <= 0) throw new Error('Un groupe du backup a un identifiant invalide.')
  if (!isStr(name) || name.trim() === '') throw new Error('Un groupe du backup a un nom invalide.')
  if (!isNum(sortIndex)) throw new Error('Un groupe du backup a un ordre d’affichage invalide.')
  if (!isNum(createdAt) || !isNum(updatedAt)) {
    throw new Error('Un groupe du backup a des horodatages invalides.')
  }
  const group: Group = { id, name: name.trim(), sortIndex, createdAt, updatedAt }
  if (raw.icon !== undefined) {
    if (!isStr(raw.icon)) throw new Error('Un groupe du backup a une icône illisible.')
    group.icon = raw.icon
  }
  return group
}

function validateSection(raw: unknown, groupIds: Set<number>): Section {
  if (!isRecord(raw)) throw new Error('Une section du backup est illisible.')
  const { id, name, type, sortIndex, archived, createdAt, updatedAt } = raw
  if (!isNum(id) || id <= 0) throw new Error('Une section du backup a un identifiant invalide.')
  if (!isStr(name) || name.trim() === '') throw new Error('Une section du backup a un nom invalide.')
  if (!SECTION_TYPES.includes(type as SectionType)) {
    throw new Error('Une section du backup a un type inconnu.')
  }
  if (!isNum(sortIndex)) throw new Error('Une section du backup a un ordre d’affichage invalide.')
  if (!isBool(archived)) throw new Error('Une section du backup a un état d’archivage invalide.')
  if (!isNum(createdAt) || !isNum(updatedAt)) {
    throw new Error('Une section du backup a des horodatages invalides.')
  }

  const section: Section = {
    id,
    name: name.trim(),
    type: type as SectionType,
    sortIndex,
    archived,
    createdAt,
    updatedAt,
  }
  for (const [key, present] of [
    ['unit', raw.unit],
    ['icon', raw.icon],
    ['color', raw.color],
  ] as const) {
    if (present === undefined) continue
    if (!isStr(present)) throw new Error(`Une section du backup a un champ « ${key} » illisible.`)
    section[key] = present
  }
  for (const goal of ['goalDaily', 'goalWeekly', 'goalMonthly'] as const) {
    const present = raw[goal]
    if (present === undefined) continue
    if (!isNum(present) || present < 0) {
      throw new Error('Une section du backup a un objectif invalide.')
    }
    section[goal] = present
  }
  // M12-C : `groupId` optionnel — s'il est présent, il doit référencer
  // un groupe du backup (pas de référence orpheline).
  if (raw.groupId !== undefined) {
    if (!isNum(raw.groupId) || raw.groupId <= 0 || !groupIds.has(raw.groupId)) {
      throw new Error('Une section du backup renvoie vers un groupe inexistant.')
    }
    section.groupId = raw.groupId
  }
  return section
}

function validateEntry(raw: unknown, sectionIds: Set<number>): Entry {
  if (!isRecord(raw)) throw new Error('Une entrée du backup est illisible.')
  const { id, sectionId, date, value, createdAt } = raw
  if (!isNum(id) || id <= 0) throw new Error('Une entrée du backup a un identifiant invalide.')
  if (!isNum(sectionId) || !sectionIds.has(sectionId)) {
    throw new Error('Une entrée du backup renvoie vers une section inexistante.')
  }
  if (!isStr(date) || !DATE_RE.test(date)) throw new Error('Une entrée du backup a une date invalide.')
  if (!isNum(value)) throw new Error('Une entrée du backup a une valeur invalide.')
  if (!isNum(createdAt)) throw new Error('Une entrée du backup a un horodatage invalide.')

  const entry: Entry = { id, sectionId, date, value, createdAt }
  if (raw.time !== undefined) {
    if (!isStr(raw.time) || !TIME_RE.test(raw.time)) {
      throw new Error('Une entrée du backup a un horaire invalide.')
    }
    entry.time = raw.time
  }
  if (raw.note !== undefined) {
    if (!isStr(raw.note)) throw new Error('Une entrée du backup a une note illisible.')
    entry.note = raw.note
  }
  return entry
}

function validateSectionGoal(raw: unknown, sectionIds: Set<number>): SectionGoal {
  if (!isRecord(raw)) throw new Error('Une ligne d’objectifs du backup est illisible.')
  const { id, sectionId, validFrom, createdAt } = raw
  if (!isNum(id) || id <= 0) {
    throw new Error('Une ligne d’objectifs du backup a un identifiant invalide.')
  }
  if (!isNum(sectionId) || !sectionIds.has(sectionId)) {
    throw new Error('Une ligne d’objectifs du backup renvoie vers une section inexistante.')
  }
  if (!isStr(validFrom) || !DATE_RE.test(validFrom)) {
    throw new Error('Une ligne d’objectifs du backup a une date de validité invalide.')
  }
  if (!isNum(createdAt)) {
    throw new Error('Une ligne d’objectifs du backup a un horodatage invalide.')
  }
  const goal: SectionGoal = { id, sectionId, validFrom, createdAt }
  for (const key of ['goalDaily', 'goalWeekly', 'goalMonthly'] as const) {
    const present = raw[key]
    if (present === undefined) continue
    if (!isNum(present) || present < 0) {
      throw new Error('Une ligne d’objectifs du backup a un objectif invalide.')
    }
    goal[key] = present
  }
  return goal
}

/**
 * Analyse et valide un backup JSON Comptons.
 * Jette une `Error` au message lisible (affiché tel quel à l'utilisateur)
 * si le fichier est invalide, incomplet ou ne provient pas de Comptons.
 */
export function parseBackup(text: string): ComptonsBackup {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Fichier illisible : JSON invalide.')
  }
  if (!isRecord(data)) throw new Error('Ce fichier n’est pas un backup Comptons.')
  if (data.app !== APP_ID) throw new Error('Ce fichier n’est pas un backup Comptons.')
  if (!isNum(data.version)) throw new Error('Version de backup inconnue.')
  if (data.version > BACKUP_FORMAT_VERSION) {
    throw new Error('Ce backup provient d’une version plus récente de l’app.')
  }
  if (!Array.isArray(data.sections) || !Array.isArray(data.entries)) {
    throw new Error('Backup incomplet : sections ou entrées manquantes.')
  }
  // M12-C : `groups` optionnel — un backup v1 n'en a pas (→ []).
  if (data.groups !== undefined && !Array.isArray(data.groups)) {
    throw new Error('Backup incomplet : groupes illisibles.')
  }
  // M13-C : `section_goals` optionnel — un backup v1/v2 n'en a pas (→ []).
  if (data.section_goals !== undefined && !Array.isArray(data.section_goals)) {
    throw new Error('Backup incomplet : historique des objectifs illisible.')
  }
  const groups = (data.groups ?? []).map(validateGroup)
  const groupIds = new Set(groups.map((g) => g.id))
  const sections = data.sections.map((s) => validateSection(s, groupIds))
  const sectionIds = new Set(sections.map((s) => s.id))
  const sectionGoals = (data.section_goals ?? []).map((g) => validateSectionGoal(g, sectionIds))
  const entries = data.entries.map((e) => validateEntry(e, sectionIds))
  return {
    app: APP_ID,
    version: data.version,
    exportedAt: isStr(data.exportedAt) ? data.exportedAt : '',
    groups,
    sections,
    section_goals: sectionGoals,
    entries,
  }
}

/* ------------------------------------------------------------------ */
/* Export                                                              */
/* ------------------------------------------------------------------ */

/** Backup JSON complet (chaîne prête à télécharger). */
export function buildBackupText(
  groups: Group[],
  sections: Section[],
  sectionGoals: SectionGoal[],
  entries: Entry[],
  exportedAt: string,
): string {
  const backup: ComptonsBackup = {
    app: APP_ID,
    version: BACKUP_FORMAT_VERSION,
    exportedAt,
    groups,
    sections,
    section_goals: sectionGoals,
    entries,
  }
  return JSON.stringify(backup, null, 2)
}

/** Backup JSON complet depuis la base (groupes + sections + objectifs + entrées). */
export async function buildBackupJSON(): Promise<string> {
  const [groups, sections, sectionGoals, entries] = await Promise.all([
    db.groups.toArray(),
    db.sections.toArray(),
    db.section_goals.toArray(),
    db.entries.toArray(),
  ])
  return buildBackupText(groups, sections, sectionGoals, entries, new Date().toISOString())
}

/** Échappe un champ CSV (séparateur « ; » — convention Excel FR). */
export function csvEscape(field: string): string {
  return /[;"\n\r]/.test(field) ? `"${field.replace(/"/g, '""')}"` : field
}

/**
 * CSV des entrées (une ligne par entrée), triées par date puis horaire.
 * BOM UTF-8 de tête pour Excel.
 */
export function toCSVText(sections: Section[], entries: Entry[]): string {
  const byId = new Map(sections.map((s) => [s.id, s]))
  const sorted = [...entries].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1
    const ta = a.time ?? '99:99'
    const tb = b.time ?? '99:99'
    if (ta !== tb) return ta < tb ? -1 : 1
    return a.id - b.id
  })
  const header = ['section', 'date', 'heure', 'valeur', 'type', 'unite', 'note']
  const rows = sorted.map((e) => {
    const s = byId.get(e.sectionId)
    return [
      s ? s.name : String(e.sectionId),
      e.date,
      e.time ?? '',
      String(e.value),
      s ? s.type : '',
      s ? s.unit ?? '' : '',
      e.note ?? '',
    ]
      .map(csvEscape)
      .join(';')
  })
  return '\uFEFF' + [header.join(';'), ...rows].join('\n')
}

/** CSV des entrées depuis la base. */
export async function buildCSV(): Promise<string> {
  const [sections, entries] = await Promise.all([db.sections.toArray(), db.entries.toArray()])
  return toCSVText(sections, entries)
}

/* ------------------------------------------------------------------ */
/* Import                                                              */
/* ------------------------------------------------------------------ */

/** Mode d'import : `merge` (upsert par id) ou `replace` (effacer puis restaurer). */
export type ImportMode = 'merge' | 'replace'

/** Résumé de l'import (pour le message de confirmation). */
export interface ImportSummary {
  groupsAdded: number
  groupsUpdated: number
  sectionsAdded: number
  sectionsUpdated: number
  goalsAdded: number
  goalsUpdated: number
  entriesAdded: number
  entriesUpdated: number
}

/**
 * Importe un backup **déjà validé** (dans une transaction unique).
 * - `merge`   : upsert des groupes/sections/objectifs/entrées par id
 *   (les données locales qui ne sont pas dans le backup sont conservées).
 * - `replace` : toute la base est effacée (y compris `groups` et
 *   `section_goals`) puis restaurée depuis le backup.
 *
 * Ordre de restauration : groupes → sections → objectifs → entrées
 * (toutes les FK sont valides au moment de chaque écriture).
 */
export async function importBackup(backup: ComptonsBackup, mode: ImportMode): Promise<ImportSummary> {
  const summary: ImportSummary = {
    groupsAdded: 0,
    groupsUpdated: 0,
    sectionsAdded: 0,
    sectionsUpdated: 0,
    goalsAdded: 0,
    goalsUpdated: 0,
    entriesAdded: 0,
    entriesUpdated: 0,
  }
  await db.transaction('rw', db.groups, db.sections, db.section_goals, db.entries, async () => {
    if (mode === 'replace') {
      summary.groupsAdded = backup.groups.length
      summary.sectionsAdded = backup.sections.length
      summary.goalsAdded = backup.section_goals.length
      summary.entriesAdded = backup.entries.length
      await db.groups.clear()
      await db.sections.clear()
      await db.section_goals.clear()
      await db.entries.clear()
    } else {
      const existingGroups = new Set(await db.groups.toCollection().keys())
      const existingSections = new Set(await db.sections.toCollection().keys())
      const existingGoals = new Set(await db.section_goals.toCollection().keys())
      const existingEntries = new Set(await db.entries.toCollection().keys())
      summary.groupsAdded = backup.groups.filter((g) => !existingGroups.has(g.id)).length
      summary.groupsUpdated = backup.groups.length - summary.groupsAdded
      summary.sectionsAdded = backup.sections.filter((s) => !existingSections.has(s.id)).length
      summary.sectionsUpdated = backup.sections.length - summary.sectionsAdded
      summary.goalsAdded = backup.section_goals.filter((g) => !existingGoals.has(g.id)).length
      summary.goalsUpdated = backup.section_goals.length - summary.goalsAdded
      summary.entriesAdded = backup.entries.filter((e) => !existingEntries.has(e.id)).length
      summary.entriesUpdated = backup.entries.length - summary.entriesAdded
    }
    await db.groups.bulkPut(backup.groups)
    await db.sections.bulkPut(backup.sections)
    await db.section_goals.bulkPut(backup.section_goals)
    await db.entries.bulkPut(backup.entries)
  })
  return summary
}
