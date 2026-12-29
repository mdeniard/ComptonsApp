import { useState } from 'react'
import { parseISO } from 'date-fns'
import { fr } from '../i18n/fr'
import { nowHHmm } from '../lib/dates'
import type { Section } from '../types'
import NumberStepper from './NumberStepper'

export interface EntryFormData {
  /** Valeur en unité de base de la section (secondes pour `duration`). */
  value: number
  /** Date 'YYYY-MM-DD' (locale) — aujourd'hui ou une date passée (rattrapage, M17-G). */
  date: string
  /** Horaire 'HH:mm' (optionnel). */
  time?: string
  /** Note (optionnelle). */
  note?: string
}

interface EntryFormProps {
  section: Section
  /** Date par défaut de l'entrée, 'YYYY-MM-DD' (locale) — aujourd'hui. */
  initialDate: string
  onSave: (data: EntryFormData) => void
  onCancel: () => void
}

const shortDayFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

/**
 * Formulaire d'ajout d'une entrée : valeur (+ date + horaire + note) — PLAN.md §4.
 *
 * M17-G (rattrapage) : la **date** est modifiable (aujourd'hui ou passée —
 * pas d'avenir, on compte ce qui s'est passé) pour pouvoir compléter
 * l'historique. Par défaut = aujourd'hui, donc le cas courant est inchangé.
 *
 * Pour les sections `duration`, l'utilisateur saisit des **minutes**
 * (converties en secondes, l'unité de base stockée).
 */
export default function EntryForm({ section, initialDate, onSave, onCancel }: EntryFormProps) {
  const isDuration = section.type === 'duration'

  const [minutes, setMinutes] = useState(isDuration ? 5 : 1)
  const [value, setValue] = useState(!isDuration ? 1 : 0)
  const isCount = section.type === 'count'
  const [time, setTime] = useState(nowHHmm())
  const [note, setNote] = useState('')
  const [date, setDate] = useState(initialDate)

  // La valeur « de base » (celle qui sera stockée)
  const baseValue = isDuration ? minutes * 60 : value

  const step = 1
  const suffix = isDuration ? 'min' : section.unit ?? ''
  const valueId = `value-${section.id}`

  return (
    <form
      className="mt-4 space-y-3 border-t border-neutral-100 pt-4 dark:border-neutral-800"
      onSubmit={(e) => {
        e.preventDefault()
        if (baseValue <= 0) return
        // Garde-fou : date vide ou future → aujourd'hui (l'input `max`
        // devrait déjà empêcher l'avenir, mais on ne fait pas confiance).
        const d = !date || date > initialDate ? initialDate : date
        onSave({
          value: baseValue,
          date: d,
          time: time || undefined,
          note: note.trim() || undefined,
        })
      }}
    >
      <div>
        <label
          htmlFor={valueId}
          className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
        >
          {isDuration ? fr.today.form.durationLabel : fr.today.form.valueLabel}
        </label>
        <NumberStepper
          key={`value-${section.id}-${initialDate}`}
          id={valueId}
          value={isDuration ? minutes : value}
          onChange={(n) => (isDuration ? setMinutes(n) : setValue(n))}
          step={step}
          min={0}
          suffix={suffix}
        />
        {/* Valeurs rapides (rappel de revue M3) : éviter de tapoter +19 fois pour « 20 tractions ». */}
        {isCount && (
          <div className="mt-2 flex items-center gap-2">
            <span className="text-xs text-neutral-400 dark:text-neutral-500">
              {fr.today.form.quickValues}
            </span>
            {[5, 10, 20].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`+${n}`}
                onClick={() => setValue((v) => v + n)}
                className="rounded-full border border-neutral-200 px-3 py-1 text-sm font-medium text-neutral-600 transition-colors active:bg-accent-soft active:text-accent-dark dark:border-neutral-700 dark:text-neutral-300 dark:active:bg-accent/15 dark:active:text-accent"
              >
                +{n}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <div className="flex-1">
          <label
            htmlFor={`date-${section.id}`}
            className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
          >
            {fr.today.form.dateLabel}
          </label>
          <input
            id={`date-${section.id}`}
            type="date"
            value={date}
            max={initialDate}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-accent dark:border-neutral-700"
          />
        </div>
        <div className="w-32">
          <label
            htmlFor={`time-${section.id}`}
            className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
          >
            {fr.today.form.timeLabel}
          </label>
          <input
            id={`time-${section.id}`}
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-accent dark:border-neutral-700"
          />
        </div>
      </div>
      {date !== initialDate && (
        <p className="-mt-1 text-xs text-accent-dark dark:text-accent" aria-live="polite">
          {fr.today.form.dateHint(shortDayFormat.format(parseISO(date)))}
        </p>
      )}

      <div>
        <label
          htmlFor={`note-${section.id}`}
          className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
        >
          {fr.today.form.noteLabel}
        </label>
        <input
          id={`note-${section.id}`}
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-accent dark:border-neutral-700"
        />
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-xl border border-neutral-200 py-2.5 text-sm font-semibold text-neutral-600 transition-colors active:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:active:bg-neutral-800"
        >
          {fr.common.cancel}
        </button>
        <button
          type="submit"
          disabled={baseValue <= 0}
          className="flex-1 rounded-xl bg-accent py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-40"
        >
          {fr.common.save}
        </button>
      </div>
    </form>
  )
}
