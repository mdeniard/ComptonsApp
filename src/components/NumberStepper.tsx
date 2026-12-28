import { fr } from '../i18n/fr'
import { Icon } from './Icon'

interface NumberStepperProps {
  value: number
  onChange: (value: number) => void
  /** Pas d'incrément (1 pour un compteur, 60 = 1 min pour une durée…). */
  step?: number
  min?: number
  /** Unité affichée à droite du champ. */
  suffix?: string
  /** Id du champ (pour l'associer à un <label htmlFor>, accessibilité M11). */
  id?: string
  /** aria-label du champ (quand il n'y a pas de label associé). */
  ariaLabel?: string
}

/** Incrément / décrément rapide autour d'un champ numérique (PLAN.md §4). */
export default function NumberStepper({
  value,
  onChange,
  step = 1,
  min = 0,
  suffix,
  id,
  ariaLabel,
}: NumberStepperProps) {
  const clamp = (n: number) => (Number.isFinite(n) ? Math.max(min, n) : min)

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={fr.a11y.decrement}
        onClick={() => onChange(clamp(value - step))}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 text-neutral-600 transition-colors active:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:active:bg-neutral-700"
      >
        {/* M17-A : SVG (glyphe texte « − » non centré visuellement). */}
        <Icon name="minus" size={18} />
      </button>
      <input
        id={id}
        aria-label={ariaLabel}
        type="number"
        inputMode="decimal"
        min={min}
        step={step}
        value={Number.isFinite(value) ? value : ''}
        onChange={(e) => {
          const n = Number(e.target.value)
          if (e.target.value !== '' && Number.isFinite(n)) onChange(clamp(n))
        }}
        className="w-24 rounded-xl border border-neutral-200 bg-transparent px-2 py-2 text-center text-lg font-semibold text-neutral-900 outline-none focus:border-accent dark:border-neutral-700 dark:text-neutral-100"
      />
      <button
        type="button"
        aria-label={fr.a11y.increment}
        onClick={() => onChange(clamp(value + step))}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 text-neutral-600 transition-colors active:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:active:bg-neutral-700"
      >
        {/* M17-A : SVG (glyphe texte « + » non centré visuellement). */}
        <Icon name="plus" size={18} />
      </button>
      {suffix && <span className="text-sm text-neutral-500 dark:text-neutral-400">{suffix}</span>}
    </div>
  )
}
