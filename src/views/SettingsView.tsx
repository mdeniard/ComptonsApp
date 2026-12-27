import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import BackupCard from '../components/BackupCard'
import EmptyState from '../components/EmptyState'
import GroupList from '../components/GroupList'
import SectionForm from '../components/SectionForm'
import { listSections, setSectionOrder } from '../db/dexie'
import { fr } from '../i18n/fr'
import { formatSectionValue } from '../lib/format'
import { useStore } from '../store/useStore'
import type { Section } from '../types'

type Editing = { id: number } | 'new' | null

/**
 * Vue « Paramètres » (PLAN.md §5, M4 + M9 + M11) :
 * gestion libre des sections (créer / éditer / archiver / supprimer / réordonner),
 * export / import des données (M9), apparence / dark mode (M11), à propos.
 */
export default function SettingsView() {
  const [editing, setEditing] = useState<Editing>(null)
  // M13-C : hint « objectif changé » affiché après enregistrement.
  const [goalHint, setGoalHint] = useState(false)

  // Toutes les sections (archivées comprises, en fin de liste), réactif.
  const sections = useLiveQuery(async () => {
    const all = await listSections(true)
    return [...all.filter((s) => !s.archived), ...all.filter((s) => s.archived)]
  }, [])

  async function move(id: number, dir: -1 | 1) {
    if (!sections) return
    const idx = sections.findIndex((s) => s.id === id)
    const j = idx + dir
    if (idx < 0 || j < 0 || j >= sections.length) return
    const ids = sections.map((s) => s.id)
    ;[ids[idx], ids[j]] = [ids[j], ids[idx]]
    await setSectionOrder(ids)
  }

  // Revue M4 n°2 : « descendre » la dernière section active l'échangeraient
  // avec la 1re archivée → aucun effet visible dans « Aujourd'hui ».
  const activeSections = sections?.filter((s) => !s.archived)
  const lastActiveId = activeSections && activeSections.length > 0
    ? activeSections[activeSections.length - 1].id
    : undefined

  // Vue « push » : formulaire de création / édition
  if (editing !== null) {
    const section =
      editing === 'new' ? undefined : sections?.find((s) => s.id === (editing as { id: number }).id)
    return (
      <div className="space-y-4">
        <SectionForm
          section={section}
          onDone={(goalChanged) => {
            setEditing(null)
            // M13-C : un objectif a changé → hint sur la liste des sections.
            if (goalChanged) setGoalHint(true)
          }}
        />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
          {fr.settings.title}
        </h1>
      </header>

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
            {fr.settings.sections.title}
          </h2>
          {sections !== undefined && sections.length > 0 && (
            <span className="text-xs text-neutral-400 dark:text-neutral-500">
              {fr.settings.sections.activeCount(
                sections.filter((s) => !s.archived).length,
              )}
            </span>
          )}
        </div>

        {/* M13-C : changement d'objectif → l'historique des repères est préservé */}
        {goalHint && (
          <div className="mb-3 flex items-start gap-2 rounded-2xl border border-sky-200 bg-sky-50 p-3 dark:border-sky-900 dark:bg-sky-900/30">
            <p className="flex-1 text-xs text-sky-800 dark:text-sky-300">
              {fr.sectionForm.goalChangedHint}
            </p>
            <button
              type="button"
              onClick={() => setGoalHint(false)}
              aria-label={fr.common.close}
              className="-mr-1 -mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sky-700 transition-colors active:bg-sky-100 dark:text-sky-300 dark:active:bg-sky-900/50"
            >
              ✕
            </button>
          </div>
        )}

        {sections === undefined ? (
          <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 p-6 text-center text-sm text-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-500">
            {fr.today.loading}
          </div>
        ) : sections.length === 0 ? (
          <EmptyState emoji="🗂️" title={fr.settings.sections.empty} />
        ) : (
          <ul className="space-y-2">
            {sections.map((s, i) => (
              <SectionRow
                key={s.id}
                section={s}
                isFirst={i === 0}
                isLast={i === sections.length - 1}
                canMoveDown={!s.archived ? s.id !== lastActiveId : true}
                onEdit={() => setEditing({ id: s.id })}
                onMove={async (dir) => {
                  await move(s.id, dir)
                }}
              />
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={() => setEditing('new')}
          className="mt-3 w-full rounded-2xl border border-dashed border-accent/40 bg-accent-soft/40 py-3 text-sm font-semibold text-accent-dark transition-colors active:bg-accent-soft dark:border-accent/40 dark:bg-accent/10 dark:text-accent dark:active:bg-accent/20"
        >
          + {fr.settings.sections.add}
        </button>
      </section>

      {/* M12-C : groupes de sections (après « Sections », avant « Données ») */}
      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
          {fr.groups.title}
        </h2>
        <GroupList />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
          {fr.data.title}
        </h2>
        <BackupCard />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
          {fr.appearance.title}
        </h2>
        <ThemePicker />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
          {fr.settings.about.title}
        </h2>
        <div className="rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900">
          <p className="text-sm text-neutral-600 dark:text-neutral-300">{fr.settings.about.text}</p>
          <p className="mt-2 text-xs text-neutral-400 dark:text-neutral-500">Version 0.1.0</p>
        </div>
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */

/** Choix du thème (M11, dark mode) : Système / Clair / Sombre. */
function ThemePicker() {
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)
  const options = ['system', 'light', 'dark'] as const

  return (
    <div className="rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900">
      <span className="mb-2 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
        {fr.appearance.label}
      </span>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={fr.appearance.label}>
        {options.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={theme === t}
            onClick={() => setTheme(t)}
            className={`rounded-xl border px-2 py-2 text-sm font-medium transition-colors ${
              theme === t
                ? 'border-accent bg-accent-soft text-accent-dark dark:border-accent dark:bg-accent/20 dark:text-accent'
                : 'border-neutral-200 text-neutral-600 active:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-400 dark:active:bg-neutral-800'
            }`}
          >
            {fr.appearance[t]}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-neutral-400 dark:text-neutral-500">{fr.appearance.hint}</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */

interface SectionRowProps {
  section: Section
  isFirst: boolean
  isLast: boolean
  /** Revue M4 n°2 : la dernière section active ne peut pas « descendre ». */
  canMoveDown: boolean
  onEdit: () => void
  onMove: (dir: -1 | 1) => Promise<void>
}

function SectionRow({ section, isFirst, isLast, canMoveDown, onEdit, onMove }: SectionRowProps) {
  return (
    <li
      className={`flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 ${
        section.archived ? 'opacity-60' : ''
      }`}
    >
      <button
        type="button"
        onClick={onEdit}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
        aria-label={`${fr.common.edit} : ${section.name}`}
      >
        <span className="text-2xl" aria-hidden="true">
          {section.icon ?? '🔢'}
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <span className="truncate font-semibold text-neutral-900 dark:text-neutral-100">
              {section.name}
            </span>
            {section.archived && (
              <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
                {fr.settings.sections.archived}
              </span>
            )}
          </span>
          <span className="block truncate text-xs text-neutral-400 dark:text-neutral-500">
            {fr.types[section.type]}
            {section.unit ? ` · ${section.unit}` : ''}
            {section.goalDaily != null &&
              ` · ${fr.today.goalLabel} : ${formatSectionValue(section.type, section.goalDaily, section.unit)}`}
          </span>
        </span>
      </button>

      <div className="flex flex-col gap-0.5">
        <button
          type="button"
          disabled={isFirst}
          onClick={() => void onMove(-1)}
          aria-label={fr.settings.sections.moveUp}
          className="flex h-6 w-8 items-center justify-center rounded text-neutral-400 transition-colors active:bg-neutral-100 disabled:opacity-30 dark:text-neutral-500 dark:active:bg-neutral-800"
        >
          ▲
        </button>
        <button
          type="button"
          disabled={isLast || !canMoveDown}
          onClick={() => void onMove(1)}
          aria-label={fr.settings.sections.moveDown}
          className="flex h-6 w-8 items-center justify-center rounded text-neutral-400 transition-colors active:bg-neutral-100 disabled:opacity-30 dark:text-neutral-500 dark:active:bg-neutral-800"
        >
          ▼
        </button>
      </div>
    </li>
  )
}
