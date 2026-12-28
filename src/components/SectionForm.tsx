import { useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  countEntriesForSection,
  createSection,
  deleteSection,
  listGroups,
  listSections,
  setSectionGroup,
  updateSection,
} from '../db/dexie'
import { useEffectiveTheme } from '../hooks/useTheme'
import { fr } from '../i18n/fr'
import type { Section, SectionType } from '../types'
import { Icon } from './Icon'

/** Palette de couleurs proposées (défaut = accent de l'app). */
export const COLOR_PALETTE = [
  '#10b981',
  '#0ea5e9',
  '#6366f1',
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
  '#f97316',
  '#64748b',
]

/** Émoticônes suggérées (choix libre possible via le champ texte). */
export const EMOJI_SUGGESTIONS = [
  '💪',
  '⏱️',
  '💧',
  '🔥',
  '🏃',
  '🧘',
  '📚',
  '💰',
  '🍎',
  '😴',
  '🎯',
  '📈',
]

/** Unité par défaut selon le type. */
function defaultUnitFor(type: SectionType): string {
  switch (type) {
    case 'count':
      return 'reps'
    case 'duration':
      return 'min'
    case 'quantity':
      return 'kcal'
  }
}

interface SectionFormProps {
  /** Section existante en mode édition ; undefined = création. */
  section?: Section
  /**
   * `goalChanged` = true quand un objectif a changé (édition) — M13-C :
   * l'app affiche alors le hint « le nouvel objectif s'applique à partir
   * d'aujourd'hui ».
   */
  onDone: (goalChanged?: boolean) => void
}

/**
 * Formulaire de création / édition de section (PLAN.md §5 « Paramètres », M4).
 *
 * Les objectifs des sections `duration` sont saisis en **minutes**
 * (convertis en secondes, l'unité de base stockée).
 */
export default function SectionForm({ section, onDone }: SectionFormProps) {
  const isEdit = section !== undefined
  const [name, setName] = useState(section?.name ?? '')
  const [type, setType] = useState<SectionType>(section?.type ?? 'count')
  const [unit, setUnit] = useState(section?.unit ?? defaultUnitFor(section?.type ?? 'count'))
  const [icon, setIcon] = useState(section?.icon ?? '🎯')
  const [color, setColor] = useState(section?.color ?? COLOR_PALETTE[0])

  // Objectifs saisis en minutes pour `duration`, en valeur directe sinon.
  const toForm = (goal?: number) =>
    goal === undefined ? '' : type === 'duration' ? String(Math.round(goal / 60)) : String(goal)
  const [goalDaily, setGoalDaily] = useState(section ? toForm(section.goalDaily) : '')
  const [goalWeekly, setGoalWeekly] = useState(section ? toForm(section.goalWeekly) : '')
  const [goalMonthly, setGoalMonthly] = useState(section ? toForm(section.goalMonthly) : '')
  const [archived, setArchived] = useState(section?.archived ?? false)
  // M12-C : groupe de la section (null = sans groupe, par défaut à la création).
  const [groupId, setGroupId] = useState<number | null>(section?.groupId ?? null)
  // Réactif : un groupe créé dans l'onglet « Groupes » apparaît ici en direct.
  const groups = useLiveQuery(() => listGroups(), [])

  const [confirmDelete, setConfirmDelete] = useState(false)
  const [entryCount, setEntryCount] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const goalSuffix = type === 'duration' ? fr.sectionForm.goalUnitMin : unit || ''

  function changeType(next: SectionType) {
    if (next === type) return
    // Si l'unité est la valeur par défaut de l'ancien type, on prend celle du nouveau.
    if (!unit || unit === defaultUnitFor(type)) {
      setUnit(defaultUnitFor(next))
    }
    setType(next)
  }

  function goalToBase(formValue: string): number | undefined {
    if (formValue.trim() === '') return undefined
    const n = Number(formValue)
    if (!Number.isFinite(n) || n <= 0) return undefined
    return type === 'duration' ? Math.round(n * 60) : n
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError(fr.sectionForm.nameRequired)
      return
    }
    setError(null)

    const data = {
      name: trimmed,
      type,
      unit: unit.trim() || undefined,
      icon: icon.trim() || undefined,
      color,
      goalDaily: goalToBase(goalDaily),
      goalWeekly: goalToBase(goalWeekly),
      goalMonthly: goalToBase(goalMonthly),
      archived,
    }

    if (isEdit && section) {
      // M13-C : un objectif « effacé » (champ vide) est signalé par
      // undefined — updateSection le retire réellement et enregistre
      // l'historique (chaque changement = nouvelle ligne).
      const goalChanged = (['goalDaily', 'goalWeekly', 'goalMonthly'] as const).some(
        (k) => data[k] !== section[k],
      )
      await updateSection(section.id, data)
      // M12-C : changement de groupe (null = sans groupe). `setSectionGroup`
      // retire la propriété dans ce cas (un `update` avec undefined ne
      // suffirait pas — Dexie ignore les valeurs undefined).
      if ((section.groupId ?? null) !== groupId) {
        await setSectionGroup(section.id, groupId)
      }
      onDone(goalChanged)
    } else {
      const all = await listSections(true)
      const nextSortIndex = all.length === 0 ? 0 : Math.max(...all.map((s) => s.sortIndex)) + 1
      await createSection({ ...data, sortIndex: nextSortIndex, groupId: groupId ?? undefined })
      onDone()
    }
  }

  async function onDelete() {
    if (!section) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      setEntryCount(await countEntriesForSection(section.id))
      return
    }
    await deleteSection(section.id) // cascade sur les entrées (M2)
    onDone()
  }

  const typeChanged = isEdit && section !== undefined && section.type !== type
  const isDark = useEffectiveTheme() === 'dark'

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3">
        <button
          type="button"
          aria-label={fr.a11y.back}
          onClick={() => onDone()}
          className="-ml-1 flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 transition-colors active:bg-neutral-100 dark:text-neutral-400 dark:active:bg-neutral-800"
        >
          {/* M17-A : SVG (glyphe texte « ← » non centré visuellement). */}
          <Icon name="back" size={20} />
        </button>
        <h1 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
          {isEdit ? fr.sectionForm.editTitle : fr.sectionForm.createTitle}
        </h1>
      </header>

      <form className="space-y-5" onSubmit={save}>
        {/* Nom */}
        <div>
          <label
            htmlFor="section-name"
            className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
          >
            {fr.sectionForm.nameLabel}
          </label>
          <input
            id="section-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={fr.sectionForm.namePlaceholder}
            className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2.5 text-base outline-none focus:border-accent dark:border-neutral-700"
          />
        </div>

        {/* Type */}
        <div>
          <span className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            {fr.sectionForm.typeLabel}
          </span>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={fr.sectionForm.typeLabel}>
            {(Object.keys(fr.types) as SectionType[]).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={type === t}
                onClick={() => changeType(t)}
                className={`rounded-xl border px-2 py-2.5 text-sm font-medium transition-colors ${
                  type === t
                    ? 'border-accent bg-accent-soft text-accent-dark dark:border-accent dark:bg-accent/20 dark:text-accent'
                    : 'border-neutral-200 text-neutral-600 active:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-400 dark:active:bg-neutral-800'
                }`}
              >
                {fr.types[t]}
              </button>
            ))}
          </div>
          {typeChanged && (
            <p className="mt-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
              {fr.sectionForm.typeChangeWarning}
            </p>
          )}
        </div>

        {/* Unité */}
        <div>
          <label
            htmlFor="section-unit"
            className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
          >
            {fr.sectionForm.unitLabel}
          </label>
          <input
            id="section-unit"
            type="text"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder={fr.sectionForm.unitPlaceholder}
            className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2.5 text-base outline-none focus:border-accent dark:border-neutral-700"
          />
        </div>

        {/* Icône */}
        <div>
          <span className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            {fr.sectionForm.iconLabel}
          </span>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {EMOJI_SUGGESTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={emoji}
                onClick={() => setIcon(emoji)}
                className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl transition-colors ${
                  icon === emoji
                    ? 'bg-accent-soft ring-2 ring-accent dark:bg-accent/20'
                    : 'bg-neutral-50 active:bg-neutral-100 dark:bg-neutral-800 dark:active:bg-neutral-700'
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            aria-label={fr.sectionForm.iconLabel}
            className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2 text-center text-lg outline-none focus:border-accent dark:border-neutral-700"
          />
        </div>

        {/* Couleur */}
        <div>
          <span className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            {fr.sectionForm.colorLabel}
          </span>
          <div className="flex flex-wrap gap-2">
            {COLOR_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`${fr.sectionForm.colorLabel} ${c}`}
                aria-pressed={color === c}
                onClick={() => setColor(c)}
                className="h-9 w-9 rounded-full transition-transform"
                style={{
                  background: c,
                  outline: color === c ? `2px solid ${isDark ? '#f5f5f5' : '#171717'}` : 'none',
                  outlineOffset: 2,
                  transform: color === c ? 'scale(1.08)' : undefined,
                }}
              />
            ))}
          </div>
        </div>

        {/* Groupe (M12-C) */}
        <div>
          <label
            htmlFor="section-group"
            className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
          >
            {fr.sectionForm.group}
          </label>
          <select
            id="section-group"
            value={groupId ?? ''}
            onChange={(e) => setGroupId(e.target.value === '' ? null : Number(e.target.value))}
            className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-base outline-none focus:border-accent dark:border-neutral-700 dark:bg-neutral-900"
          >
            <option value="">{fr.sectionForm.groupNone}</option>
            {(groups ?? []).map((g) => (
              <option key={g.id} value={g.id}>
                {g.icon ? `${g.icon} ` : ''}
                {g.name}
              </option>
            ))}
          </select>
        </div>

        {/* Objectifs */}
        <div>
          <span className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            {fr.sectionForm.goalsLabel}
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                [fr.sectionForm.goalDaily, goalDaily, setGoalDaily],
                [fr.sectionForm.goalWeekly, goalWeekly, setGoalWeekly],
                [fr.sectionForm.goalMonthly, goalMonthly, setGoalMonthly],
              ] as const
            ).map(([label, value, setter]) => (
              <div key={label}>
                <span className="mb-1 block text-xs text-neutral-500 dark:text-neutral-400">
                  {label}
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={value}
                  onChange={(e) => setter(e.target.value)}
                  placeholder="—"
                  aria-label={label}
                  className="w-full rounded-xl border border-neutral-200 bg-transparent px-2 py-2.5 text-center text-base outline-none focus:border-accent dark:border-neutral-700"
                />
                {goalSuffix && (
                  <span className="block pt-0.5 text-center text-[11px] text-neutral-400 dark:text-neutral-500">
                    {goalSuffix}
                  </span>
                )}
              </div>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-neutral-400 dark:text-neutral-500">
            {fr.sectionForm.goalNoGoal}
          </p>
        </div>

        {/* Archivage (édition uniquement) */}
        {isEdit && (
          <label className="flex items-start gap-3 rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800/60">
            <input
              type="checkbox"
              checked={archived}
              onChange={(e) => setArchived(e.target.checked)}
              className="mt-0.5 h-5 w-5 accent-accent"
            />
            <span>
              <span className="block text-sm font-medium text-neutral-800 dark:text-neutral-100">
                {fr.sectionForm.archivedLabel}
              </span>
              <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                {fr.sectionForm.archivedHint}
              </span>
            </span>
          </label>
        )}

        {error && <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onDone()}
            className="flex-1 rounded-xl border border-neutral-200 py-3 text-sm font-semibold text-neutral-600 transition-colors active:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:active:bg-neutral-800"
          >
            {fr.common.cancel}
          </button>
          <button
            type="submit"
            className="flex-1 rounded-xl bg-accent py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-dark"
          >
            {isEdit ? fr.common.save : fr.common.create}
          </button>
        </div>
      </form>

      {/* Suppression (édition uniquement) */}
      {isEdit && (
        <button
          type="button"
          onClick={() => void onDelete()}
          className={`w-full rounded-xl border py-3 text-sm font-semibold transition-colors ${
            confirmDelete
              ? 'border-red-600 bg-red-600 text-white'
              : 'border-red-200 text-red-600 active:bg-red-50 dark:border-red-900 dark:text-red-400 dark:active:bg-red-900/30'
          }`}
        >
          {confirmDelete
            ? fr.sectionForm.deleteConfirm(entryCount ?? 0)
            : fr.sectionForm.delete}
        </button>
      )}
    </div>
  )
}
