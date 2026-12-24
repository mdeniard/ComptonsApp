import { fr } from '../i18n/fr'

interface ProgressBarProps {
  /** Valeur courante (unité de base de la section). */
  value: number
  /** Objectif (0 ou undefined = pas de jauge). */
  max: number
  /** Couleur de la barre (couleur de la section). */
  color?: string
}

/** Jauge de progression (vue Aujourd'hui, objectifs — PLAN.md §4/§5). */
export default function ProgressBar({ value, max, color = '#10b981' }: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  const reached = max > 0 && value >= max

  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800"
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemax={max}
      aria-valuetext={reached ? fr.a11y.goalReached : `${pct} %`}
    >
      <div
        className="h-full rounded-full transition-[width] duration-300"
        style={{ width: `${pct}%`, background: reached ? '#059669' : color }}
      />
    </div>
  )
}
