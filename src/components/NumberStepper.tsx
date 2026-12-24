import { fr } from '../i18n/fr'

interface NumberStepperProps {
  value: number
  onChange: (value: number) => void
  /** Pas d'incrément (1 pour un compteur, 60 = 1 min pour une durée…). */
  step?: number
  min?: number
  /** Unité affichée à droite du champ. */
  suffix?: string
}

/** Incrément / décrément rapide autour d'un champ numérique (PLAN.md §4). */
export default function NumberStepper({
  value,
  onChange,
  step = 1,
  min = 0,
  suffix,
}: NumberStepperProps) {
  const clamp = (n: number) => (Number.isFinite(n) ? Math.max(min, n) : min)

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={fr.a11y.decrement}
        onClick={() => onChange(clamp(value - step))}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 text-xl text-neutral-600 transition-colors active:bg-neutral-100"
      >
        −
      </button>
      <input
        type="number"
        inputMode="decimal"
        min={min}
        step={step}
        value={Number.isFinite(value) ? value : ''}
        onChange={(e) => {
          const n = Number(e.target.value)
          if (e.target.value !== '' && Number.isFinite(n)) onChange(clamp(n))
        }}
        className="w-24 rounded-xl border border-neutral-200 px-2 py-2 text-center text-lg font-semibold text-neutral-900 outline-none focus:border-accent"
      />
      <button
        type="button"
        aria-label={fr.a11y.increment}
        onClick={() => onChange(clamp(value + step))}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 text-xl text-neutral-600 transition-colors active:bg-neutral-100"
      >
        +
      </button>
      {suffix && <span className="text-sm text-neutral-500">{suffix}</span>}
    </div>
  )
}
