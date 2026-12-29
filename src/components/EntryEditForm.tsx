import { useState } from 'react'
import { parseISO } from 'date-fns'
import { fr } from '../i18n/fr'
import { todayISO } from '../lib/dates'
import type { Entry, Section } from '../types'
import NumberStepper from './NumberStepper'

interface EntryEditFormProps {
  section: Section
  entry: Entry
  /** Renvoie les champs modifiés (valeur en unité de base, date, horaire, note). */
  onSave: (data: { value: number; date: string; time?: string; note?: string }) => void
  onCancel: () => void
}

const shortDayFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

/**
 * Formulaire d'édition d'une entrée existante (PLAN.md §6-M6).
 *
 * M17-G (rattrapage) : la **date** est modifiable (aujourd'hui ou passée)
 * — permet de corriger une entrée saisie au mauvais jour.
 *
 * Pour les sections `duration` : saisie **min + sec** (rappel de revue M3 —
 * précision sub-minute ; le stockage est en secondes, unité de base).
 */
export default function EntryEditForm({ section, entry, onSave, onCancel }: EntryEditFormProps) {
  const isDuration = section.type === 'duration'
  const today = todayISO()

  const [value, setValue] = useState(entry.value)
  const [minutes, setMinutes] = useState(isDuration ? Math.floor(entry.value / 60) : 0)
  const [seconds, setSeconds] = useState(isDuration ? entry.value % 60 : 0)
  const [time, setTime] = useState(entry.time ?? '')
  const [note, setNote] = useState(entry.note ?? '')
  const [date, setDate] = useState(entry.date)

  const baseValue = isDuration ? minutes * 60 + seconds : value

  return (
    <form
      className="space-y-3 rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800/60"
      onSubmit={(e) => {
        e.preventDefault()
        if (baseValue < 0) return
        // Garde-fou : date vide ou future → la date d'origine.
        const d = !date || date > today ? entry.date : date
        onSave({ value: baseValue, date: d, time: time || undefined, note: note.trim() || undefined })
      }}
    >
      <div>
        <span className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
          {fr.history.editForm.valueLabel}
        </span>
        {isDuration ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <NumberStepper
              value={minutes}
              onChange={setMinutes}
              min={0}
              suffix={fr.history.editForm.minutes}
              ariaLabel={fr.history.editForm.minutesLabel}
            />
            <NumberStepper
              value={seconds}
              onChange={(n) => setSeconds(Math.min(59, n))}
              min={0}
              step={5}
              suffix={fr.history.editForm.seconds}
              ariaLabel={fr.history.editForm.secondsLabel}
            />
          </div>
        ) : (
          <NumberStepper
            value={value}
            onChange={setValue}
            min={0}
            suffix={section.unit ?? ''}
            ariaLabel={fr.history.editForm.valueLabel}
          />
        )}
      </div>

      <div className="flex gap-3">
        <div className="flex-1">
          <label
            htmlFor={`edit-date-${entry.id}`}
            className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
          >
            {fr.history.editForm.dateLabel}
          </label>
          <input
            id={`edit-date-${entry.id}`}
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-accent dark:border-neutral-700"
          />
        </div>
        <div className="w-32">
          <label
            htmlFor={`edit-time-${entry.id}`}
            className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
          >
            {fr.today.form.timeLabel}
          </label>
          <input
            id={`edit-time-${entry.id}`}
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-accent dark:border-neutral-700"
          />
        </div>
      </div>
      {date !== entry.date && (
        <p className="-mt-1 text-xs text-accent-dark dark:text-accent" aria-live="polite">
          {fr.history.editForm.dateHint(shortDayFormat.format(parseISO(date)))}
        </p>
      )}

      <div>
        <label
          htmlFor={`edit-note-${entry.id}`}
          className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
        >
          {fr.today.form.noteLabel}
        </label>
        <input
          id={`edit-note-${entry.id}`}
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-accent dark:border-neutral-700"
        />
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-xl border border-neutral-200 py-2 text-sm font-semibold text-neutral-600 transition-colors active:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:active:bg-neutral-700"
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
  )
}
