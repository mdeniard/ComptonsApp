/**
 * Types du domaine (PLAN.md §3 — Modèle de données).
 *
 * Décision : `id` numérique auto-incrémenté (`++id` dans Dexie), conformément
 * à la section « Index Dexie » du plan — plus simple qu'un uuid et suffisant
 * pour une app monoprofile locale.
 */

/** Type de valeur d'une section. */
export type SectionType = 'count' | 'duration' | 'quantity'

/**
 * Une section = un tracker défini par l'utilisateur
 * (« Tractions », « Gainage », « Calories »…).
 */
export interface Section {
  /** Clé primaire (auto-incrément Dexie). */
  id: number
  /** Nom libre, ex. « Tractions ». */
  name: string
  /** Type de valeur suivie. */
  type: SectionType
  /** Unité d'affichage : « reps », « min », « kcal », « h »… */
  unit?: string
  /** Icône (emoji). */
  icon?: string
  /** Couleur (hex) pour heatmap / cartes. */
  color?: string
  /** Cible / jour (en unité de base de la section). */
  goalDaily?: number
  /** Cible / semaine. */
  goalWeekly?: number
  /** Cible / mois. */
  goalMonthly?: number
  /** Ordre d'affichage. */
  sortIndex: number
  /** Archivée ? */
  archived: boolean
  /** Création (ms depuis l'époque). */
  createdAt: number
  /** Dernière modification (ms). */
  updatedAt: number
}

/**
 * Une entrée = un relevé dans une section.
 *
 * Règle d'agrégation : le total journalier d'une section = somme des `value`
 * de ses entrées du jour (plusieurs entrées par jour possibles).
 */
export interface Entry {
  /** Clé primaire (auto-incrément Dexie). */
  id: number
  /** FK → sections.id */
  sectionId: number
  /** Date locale au format 'YYYY-MM-DD' (jamais d'UTC). */
  date: string
  /** Horaire 'HH:mm' (optionnel). */
  time?: string
  /** Quantité, en unité de base de la section (secondes pour `duration`). */
  value: number
  /** Note optionnelle. */
  note?: string
  /** Création (ms depuis l'époque). */
  createdAt: number
}
