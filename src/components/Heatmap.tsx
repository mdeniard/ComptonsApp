import { useMemo } from 'react'
import { parseISO } from 'date-fns'
import { useEffectiveTheme } from '../hooks/useTheme'
import { fr } from '../i18n/fr'
import {
  goalMarkerColor,
  intensityLevels,
  levelColor,
  type HeatmapDay,
} from '../lib/heatmap'
import type { Section } from '../types'
import { formatSectionValue } from '../lib/format'

const CELL = 11 // px, taille d'un carré
const GAP = 3 // px, espace entre carrés
const DAY_LABEL_W = 30 // px, largeur de la colonne d'étiquettes de jours

/** Étiquettes de jours affichées (lun, mer, ven, dim) — style GitHub. */
const DAY_LABELS: Record<number, string> = { 0: 'Lun', 2: 'Mer', 4: 'Ven', 6: 'Dim' }

const shortDayFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })

interface HeatmapProps {
  /** Jours de la grille (du lundi le plus ancien au dimanche de la semaine en cours). */
  days: HeatmapDay[]
  /** Section (couleur de base + format des valeurs). */
  section: Section
  /** Jour sélectionné (tap) — null si aucun. */
  selectedDate?: string | null
  onSelect?: (date: string | null) => void
}

/**
 * Heatmap type GitHub (PLAN.md §4/§5, M5) :
 * colonnes = semaines, lignes = jours (lundi en haut), intensité = valeur / max
 * de la période visible, anneau sombre = objectif du jour atteint.
 */
export default function Heatmap({ days, section, selectedDate, onSelect }: HeatmapProps) {
  const levels = useMemo(() => intensityLevels(days), [days])
  const base = section.color ?? '#10b981'

  // Semaines (colonnes) : chunks de 7 jours (la grille commence un lundi).
  const weeks = useMemo(() => {
    const w: HeatmapDay[][] = []
    for (let i = 0; i < days.length; i += 7) {
      w.push(days.slice(i, i + 7))
    }
    return w
  }, [days])

  // Étiquettes de mois : au 1er lundi dont le mois diffère du lundi précédent.
  const monthLabels = useMemo(() => {
    const out: Array<{ weekIndex: number; label: string }> = []
    let prevMonth = -1
    weeks.forEach((week, wi) => {
      const first = week[0]
      const m = parseISO(first.date).getMonth()
      if (m !== prevMonth) {
        out.push({
          weekIndex: wi,
          label: new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(
            parseISO(first.date),
          ),
        })
        prevMonth = m
      }
    })
    return out
  }, [weeks])

  const gridTemplate = `repeat(${weeks.length}, ${CELL}px)`
  const goalRing = goalMarkerColor(base)
  // M11 (dark mode) : l'anneau de sélection suit le thème (couleur inline).
  const isDark = useEffectiveTheme() === 'dark'
  const selectionRing = isDark ? '#f5f5f5' : '#171717'

  return (
    <div className="overflow-x-auto pb-1" style={{ WebkitOverflowScrolling: 'touch' }}>
      <div className="relative" style={{ minWidth: 'max-content' }}>
        {/* Étiquettes de mois */}
        <div className="relative h-4" style={{ marginLeft: DAY_LABEL_W }}>
          {monthLabels.map((l) => (
            <span
              key={l.weekIndex}
              className="absolute top-0 text-[10px] capitalize text-neutral-400 dark:text-neutral-500"
              style={{ left: l.weekIndex * (CELL + GAP) }}
            >
              {l.label}
            </span>
          ))}
        </div>

        <div className="flex" style={{ gap: GAP }}>
          {/* Étiquettes de jours (lundi en haut) */}
          <div
            className="flex flex-col text-[9px] leading-none text-neutral-400 dark:text-neutral-500"
            style={{ width: DAY_LABEL_W - 6, gap: GAP }}
          >
            {Array.from({ length: 7 }, (_, row) => (
              <span key={row} style={{ height: CELL }} className="flex items-center">
                {DAY_LABELS[row] ?? ''}
              </span>
            ))}
          </div>

          {/* Grille de carrés */}
          <div
            className="grid"
            style={{
              gridTemplateColumns: gridTemplate,
              gridTemplateRows: `repeat(7, ${CELL}px)`,
              gridAutoFlow: 'column', // chaque semaine = une colonne
              gap: GAP,
            }}
            role="grid"
            aria-label={fr.heatmap.gridLabel}
          >
            {weeks.map((week, wi) =>
              week.map((day, row) => {
                const level = levels[wi * 7 + row]
                const isSelected = selectedDate === day.date
                if (day.inFuture) {
                  return <span key={day.date} aria-hidden="true" />
                }
                return (
                  <button
                    key={day.date}
                    type="button"
                    role="gridcell"
                    aria-label={`${shortDayFormat.format(parseISO(day.date))} : ${
                      day.total > 0 ? formatSectionValue(section.type, day.total, section.unit) : '0'
                    }${day.goalReached ? ` (${fr.heatmap.goalReached})` : ''}`}
                    title={`${shortDayFormat.format(parseISO(day.date))} : ${
                      day.total > 0 ? formatSectionValue(section.type, day.total, section.unit) : '0'
                    }`}
                    onClick={() => onSelect?.(isSelected ? null : day.date)}
                    className={`relative rounded-[3px] transition-transform ${
                      level === 0 ? 'bg-neutral-200 dark:bg-neutral-800' : ''
                    }`}
                    style={{
                      width: CELL,
                      height: CELL,
                      // Niveau 0 : couleur via classe (s'adapte au thème).
                      ...(level > 0 ? { background: levelColor(level, base) } : {}),
                      boxShadow: isSelected
                        ? `inset 0 0 0 1.5px ${selectionRing}`
                        : day.goalReached
                          ? `inset 0 0 0 1.5px ${goalRing}`
                          : undefined,
                      transform: isSelected ? 'scale(1.25)' : undefined,
                      zIndex: isSelected ? 1 : undefined,
                    }}
                  />
                )
              }),
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
