import { useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  createGroup,
  deleteGroup,
  listGroups,
  listSections,
  setGroupOrder,
  updateGroup,
} from '../db/dexie'
import { fr } from '../i18n/fr'
import type { Group } from '../types'
import EmptyState from './EmptyState'
import { EMOJI_SUGGESTIONS } from './SectionForm'

/** Icône par défaut d'un nouveau groupe. */
const DEFAULT_GROUP_ICON = '📁'

/**
 * Groupes de sections (PLAN.md §6-M12-C) : liste des groupes (icône + nom),
 * création (mini-forme inline : nom + icône), renommage, changement
 * d'icône, réordonnancement (▲▼ comme les sections), suppression
 * (confirmation 2 taps si le groupe contient des sections).
 *
 * Design : réutilisation des styles existants (lignes « Paramètres »).
 */
export default function GroupList() {
  const groups = useLiveQuery(() => listGroups(), [])
  // Nombre de sections par groupe (confirmation de suppression).
  const sectionCounts = useLiveQuery(async () => {
    const all = await listSections(true)
    const map = new Map<number, number>()
    for (const s of all) {
      if (s.groupId != null) map.set(s.groupId, (map.get(s.groupId) ?? 0) + 1)
    }
    return map
  }, [])

  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function move(id: number, dir: -1 | 1) {
    if (!groups) return
    const idx = groups.findIndex((g) => g.id === id)
    const j = idx + dir
    if (idx < 0 || j < 0 || j >= groups.length) return
    const ids = groups.map((g) => g.id)
    ;[ids[idx], ids[j]] = [ids[j], ids[idx]]
    await setGroupOrder(ids)
  }

  function nextSortIndex(): number {
    return groups ? Math.max(-1, ...groups.map((g) => g.sortIndex)) + 1 : 0
  }

  return (
    <div className="space-y-2">
      {groups === undefined ? (
        <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 p-6 text-center text-sm text-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-500">
          {fr.today.loading}
        </div>
      ) : (
        <>
          {groups.length === 0 && !creating && (
            <EmptyState emoji="🗂️" title={fr.groups.empty} />
          )}

          {groups.length > 0 && (
            <ul className="space-y-2">
              {groups.map((g, i) => (
                <GroupRow
                  // key qui change en mode édition → remontage frais du formulaire
                  key={editingId === g.id ? `edit-${g.id}` : `row-${g.id}`}
                  group={g}
                  sectionCount={sectionCounts?.get(g.id) ?? 0}
                  isFirst={i === 0}
                  isLast={i === groups.length - 1}
                  isEditing={editingId === g.id}
                  confirmingDelete={deleteConfirmId === g.id}
                  onEdit={() => {
                    setEditingId(g.id)
                    setDeleteConfirmId(null)
                    setError(null)
                  }}
                  onCancelEdit={() => setEditingId(null)}
                  onSaveEdit={async (name, icon) => {
                    const trimmed = name.trim()
                    if (!trimmed) {
                      setError(fr.groups.nameRequired)
                      return
                    }
                    setError(null)
                    await updateGroup(g.id, { name: trimmed, icon: icon.trim() || DEFAULT_GROUP_ICON })
                    setEditingId(null)
                  }}
                  onMove={(dir) => void move(g.id, dir)}
                  onAskDelete={() => {
                    // Confirmation 2 taps uniquement si le groupe contient des sections.
                    const count = sectionCounts?.get(g.id) ?? 0
                    if (count > 0) setDeleteConfirmId(g.id)
                    else void deleteGroup(g.id)
                  }}
                  onConfirmDelete={async () => {
                    await deleteGroup(g.id)
                    setDeleteConfirmId(null)
                  }}
                  onCancelDelete={() => setDeleteConfirmId(null)}
                />
              ))}
            </ul>
          )}

          {creating ? (
            <CreateGroupForm
              onCancel={() => setCreating(false)}
              onCreate={async (name, icon) => {
                const trimmed = name.trim()
                if (!trimmed) {
                  setError(fr.groups.nameRequired)
                  return
                }
                setError(null)
                await createGroup({
                  name: trimmed,
                  icon: icon.trim() || DEFAULT_GROUP_ICON,
                  sortIndex: nextSortIndex(),
                })
                setCreating(false)
              }}
            />
          ) : (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="mt-1 w-full rounded-2xl border border-dashed border-accent/40 bg-accent-soft/40 py-3 text-sm font-semibold text-accent-dark transition-colors active:bg-accent-soft dark:border-accent/40 dark:bg-accent/10 dark:text-accent dark:active:bg-accent/20"
            >
              + {fr.groups.add}
            </button>
          )}
        </>
      )}

      {error && <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ */

function IconPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <span className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
        {fr.groups.icon}
      </span>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {EMOJI_SUGGESTIONS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={emoji}
            onClick={() => onChange(emoji)}
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg transition-colors ${
              value === emoji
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
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={fr.groups.icon}
        className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-1.5 text-center text-lg outline-none focus:border-accent dark:border-neutral-700"
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */

function CreateGroupForm({
  onCreate,
  onCancel,
}: {
  onCreate: (name: string, icon: string) => void
  onCancel: () => void
}) {
  const [name, setName] = useState('')
  const [icon, setIcon] = useState(DEFAULT_GROUP_ICON)

  return (
    <form
      className="space-y-3 rounded-2xl border border-accent/50 bg-white p-3 shadow-sm dark:border-accent/50 dark:bg-neutral-900"
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        onCreate(name, icon)
      }}
    >
      <div>
        <label
          htmlFor="new-group-name"
          className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
        >
          {fr.groups.name}
        </label>
        <input
          id="new-group-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={fr.groups.namePlaceholder}
          className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2 text-base outline-none focus:border-accent dark:border-neutral-700"
        />
      </div>
      <IconPicker value={icon} onChange={setIcon} />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-xl border border-neutral-200 py-2 text-sm font-semibold text-neutral-600 transition-colors active:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:active:bg-neutral-800"
        >
          {fr.common.cancel}
        </button>
        <button
          type="submit"
          className="flex-1 rounded-xl bg-accent py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-dark"
        >
          {fr.common.create}
        </button>
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ */

interface GroupRowProps {
  group: Group
  /** Nombre de sections du groupe (0 = suppression immédiate). */
  sectionCount: number
  isFirst: boolean
  isLast: boolean
  /** Ligne en mode édition (renommage + icône). */
  isEditing: boolean
  /** Confirmation de suppression affichée (2ᵉ tap pour valider). */
  confirmingDelete: boolean
  onEdit: () => void
  onCancelEdit: () => void
  onSaveEdit: (name: string, icon: string) => void
  onMove: (dir: -1 | 1) => void
  onAskDelete: () => void
  onConfirmDelete: () => void
  onCancelDelete: () => void
}

function GroupRow({
  group,
  sectionCount,
  isFirst,
  isLast,
  isEditing,
  confirmingDelete,
  onEdit,
  onCancelEdit,
  onSaveEdit,
  onMove,
  onAskDelete,
  onConfirmDelete,
  onCancelDelete,
}: GroupRowProps) {
  // États du formulaire d'édition (montage frais via la key du parent).
  const [name, setName] = useState(group.name)
  const [icon, setIcon] = useState(group.icon ?? DEFAULT_GROUP_ICON)

  return (
    <li className="rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      {isEditing ? (
        <form
          className="space-y-3 p-3"
          onSubmit={(e: FormEvent) => {
            e.preventDefault()
            onSaveEdit(name, icon)
          }}
        >
          <div>
            <label
              htmlFor={`group-name-${group.id}`}
              className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
            >
              {fr.groups.name}
            </label>
            <input
              id={`group-name-${group.id}`}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2 text-base outline-none focus:border-accent dark:border-neutral-700"
            />
          </div>
          <IconPicker value={icon} onChange={setIcon} />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onCancelEdit}
              className="flex-1 rounded-xl border border-neutral-200 py-2 text-sm font-semibold text-neutral-600 transition-colors active:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:active:bg-neutral-800"
            >
              {fr.common.cancel}
            </button>
            <button
              type="submit"
              className="flex-1 rounded-xl bg-accent py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-dark"
            >
              {fr.common.save}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex items-center gap-3 p-3">
          <button
            type="button"
            onClick={onEdit}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
            aria-label={`${fr.common.edit} : ${group.name}`}
          >
            <span className="text-2xl" aria-hidden="true">
              {group.icon ?? DEFAULT_GROUP_ICON}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold text-neutral-900 dark:text-neutral-100">
                {group.name}
              </span>
              <span className="block text-xs text-neutral-400 dark:text-neutral-500">
                {fr.data.sectionsCount(sectionCount)}
              </span>
            </span>
          </button>

          <div className="flex flex-col gap-0.5">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => onMove(-1)}
              aria-label={fr.groups.moveUp}
              className="flex h-6 w-8 items-center justify-center rounded text-neutral-400 transition-colors active:bg-neutral-100 disabled:opacity-30 dark:text-neutral-500 dark:active:bg-neutral-800"
            >
              ▲
            </button>
            <button
              type="button"
              disabled={isLast}
              onClick={() => onMove(1)}
              aria-label={fr.groups.moveDown}
              className="flex h-6 w-8 items-center justify-center rounded text-neutral-400 transition-colors active:bg-neutral-100 disabled:opacity-30 dark:text-neutral-500 dark:active:bg-neutral-800"
            >
              ▼
            </button>
          </div>

          <button
            type="button"
            onClick={onAskDelete}
            aria-label={fr.groups.delete}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-lg text-neutral-400 transition-colors active:bg-red-50 active:text-red-600 dark:text-neutral-500 dark:active:bg-red-900/30 dark:active:text-red-400"
          >
            🗑
          </button>
        </div>
      )}

      {confirmingDelete && !isEditing && (
        <div className="flex items-center gap-2 border-t border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-900/30">
          <button
            type="button"
            onClick={onConfirmDelete}
            className="flex-1 rounded-xl bg-red-600 px-3 py-2 text-sm font-semibold text-white transition-colors active:bg-red-500"
          >
            {fr.groups.deleteConfirm(sectionCount)}
          </button>
          <button
            type="button"
            onClick={onCancelDelete}
            className="rounded-xl border border-neutral-200 px-3 py-2 text-sm font-semibold text-neutral-600 transition-colors active:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:active:bg-neutral-800"
          >
            {fr.common.cancel}
          </button>
        </div>
      )}
    </li>
  )
}
