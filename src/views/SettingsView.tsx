import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import BackupCard from '../components/BackupCard'
import EmptyState from '../components/EmptyState'
import SectionForm from '../components/SectionForm'
import { listSections, setSectionOrder } from '../db/dexie'
import { fr } from '../i18n/fr'
import { formatSectionValue } from '../lib/format'
import type { Section } from '../types'

type Editing = { id: number } | 'new' | null

/**
 * Vue « Paramètres » (PLAN.md §5, M4 + M9) :
 * gestion libre des sections (créer / éditer / archiver / supprimer / réordonner),
 * export / import des données (M9), à propos.
 */
export default function SettingsView() {
  const [editing, setEditing] = useState<Editing>(null)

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

  // Vue « push » : formulaire de création / édition
  if (editing !== null) {
    const section =
      editing === 'new' ? undefined : sections?.find((s) => s.id === (editing as { id: number }).id)
    return (
      <div className="space-y-4">
        <SectionForm section={section} onDone={() => setEditing(null)} />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">{fr.settings.title}</h1>
      </header>

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-400">
            {fr.settings.sections.title}
          </h2>
          {sections !== undefined && sections.length > 0 && (
            <span className="text-xs text-neutral-400">
              {fr.settings.sections.activeCount(
                sections.filter((s) => !s.archived).length,
              )}
            </span>
          )}
        </div>

        {sections === undefined ? (
          <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 p-6 text-center text-sm text-neutral-400">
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
          className="mt-3 w-full rounded-2xl border border-dashed border-accent/40 bg-accent-soft/40 py-3 text-sm font-semibold text-accent-dark transition-colors active:bg-accent-soft"
        >
          + {fr.settings.sections.add}
        </button>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-400">
          {fr.data.title}
        </h2>
        <BackupCard />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-400">
          {fr.settings.about.title}
        </h2>
        <div className="rounded-2xl bg-neutral-50 p-4">
          <p className="text-sm text-neutral-600">{fr.settings.about.text}</p>
          <p className="mt-2 text-xs text-neutral-400">Version 0.1.0</p>
        </div>
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */

interface SectionRowProps {
  section: Section
  isFirst: boolean
  isLast: boolean
  onEdit: () => void
  onMove: (dir: -1 | 1) => Promise<void>
}

function SectionRow({ section, isFirst, isLast, onEdit, onMove }: SectionRowProps) {
  return (
    <li
      className={`flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm ${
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
            <span className="truncate font-semibold text-neutral-900">{section.name}</span>
            {section.archived && (
              <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-500">
                {fr.settings.sections.archived}
              </span>
            )}
          </span>
          <span className="block truncate text-xs text-neutral-400">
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
          className="flex h-6 w-8 items-center justify-center rounded text-neutral-400 transition-colors active:bg-neutral-100 disabled:opacity-30"
        >
          ▲
        </button>
        <button
          type="button"
          disabled={isLast}
          onClick={() => void onMove(1)}
          aria-label={fr.settings.sections.moveDown}
          className="flex h-6 w-8 items-center justify-center rounded text-neutral-400 transition-colors active:bg-neutral-100 disabled:opacity-30"
        >
          ▼
        </button>
      </div>
    </li>
  )
}
