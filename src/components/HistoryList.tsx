import { useMemo, useState } from 'react'
import { parseISO } from 'date-fns'
import { deleteEntry, updateEntry } from '../db/dexie'
import { fr } from '../i18n/fr'
import { shiftDate, todayISO } from '../lib/dates'
import { formatSectionValue } from '../lib/format'
import type { Entry, Section } from '../types'
import EntryEditForm from './EntryEditForm'

const longDayFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
})

interface HistoryListProps {
  section: Section
  /** Toutes les entrées de la section, de la plus récente à la plus ancienne. */
  entries: Entry[]
}

/**
 * Historique des entrées d'une section (PLAN.md §6-M6) :
 * liste chronologique **groupée par jour**, édition / suppression d'une entrée.
 */
export default function HistoryList({ section, entries }: HistoryListProps) {
  const [editingId, setEditingId] = useState<number | null>(null)
  const [confirmId, setConfirmId] = useState<number | null>(null)

  // Groupement par jour (l'ordre des entrées est déjà décroissant).
  // Revue M6 n°1 : à l'intérieur d'un jour, tri par horaire croissant
  // (ordre chronologique de la journée) quand l'horaire existe.
  const groups = useMemo(() => {
    const map = new Map<string, Entry[]>()
    for (const e of entries) {
      const list = map.get(e.date)
      if (list) list.push(e)
      else map.set(e.date, [e])
    }
    for (const list of map.values()) {
      list.sort((a, b) => {
        const ta = a.time ?? '99:99'
        const tb = b.time ?? '99:99'
        if (ta !== tb) return ta < tb ? -1 : 1
        return a.id - b.id
      })
    }
    return [...map.entries()]
  }, [entries])

  if (entries.length === 0) {
    return <p className="py-4 text-center text-sm text-neutral-400">{fr.history.empty}</p>
  }

  const today = todayISO()
  const yesterday = shiftDate(today, -1)

  return (
    <div className="space-y-4">
      {groups.map(([date, dayEntries]) => {
        const dayTotal = dayEntries.reduce((t, e) => t + e.value, 0)
        return (
          <div key={date}>
            <div className="mb-1 flex items-baseline justify-between">
              <h3 className="text-sm font-semibold text-neutral-700">
                {date === today
                  ? fr.history.today
                  : date === yesterday
                    ? fr.history.yesterday
                    : longDayFormat.format(parseISO(date))}
              </h3>
              <span className="text-xs text-neutral-400">
                {formatSectionValue(section.type, dayTotal, section.unit)}
              </span>
            </div>
            <ul className="divide-y divide-neutral-100">
              {dayEntries.map((e) => (
                <li key={e.id}>
                  {editingId === e.id ? (
                    <EntryEditForm
                      section={section}
                      entry={e}
                      onSave={(data) => {
                        void updateEntry(e.id, data)
                        setEditingId(null)
                      }}
                      onCancel={() => setEditingId(null)}
                    />
                  ) : (
                    <div className="flex items-center gap-2 py-2">
                      <span className="w-12 shrink-0 text-xs text-neutral-400">
                        {e.time ?? fr.history.noTime}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-neutral-800">
                        {formatSectionValue(section.type, e.value, section.unit)}
                        {e.note && (
                          <span className="ml-1.5 font-normal italic text-neutral-400">
                            — {e.note}
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        aria-label={fr.history.edit}
                        onClick={() => {
                          setEditingId(e.id)
                          setConfirmId(null)
                        }}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-400 transition-colors active:bg-neutral-100"
                      >
                        ✎
                      </button>
                      {confirmId === e.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            void deleteEntry(e.id)
                            setConfirmId(null)
                          }}
                          className="shrink-0 rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          {fr.history.deleteConfirm}
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-label={fr.history.delete}
                          onClick={() => setConfirmId(e.id)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-400 transition-colors active:bg-red-50"
                        >
                          🗑
                        </button>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
