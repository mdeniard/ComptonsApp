import { Fragment, useMemo } from 'react'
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

const CELL = 14 // px, taille d'un carré (M13-B : plus tap-friendly que 11 px)
const GAP = 3 // px, espace entre carrés
const GUTTER_W = 30 // px, colonne d'étiquettes (date du lundi de chaque semaine)

const shortDayFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })
const longMonthFormat = new Intl.DateTimeFormat('fr-FR', { month: 'long' })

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
 * Heatmap **verticale** (PLAN.md §6-M13-B, ergonomie mobile) :
 * 7 colonnes (Lun → Dim), une ligne par semaine, chronologie du **haut
 * (passé) vers le bas (semaine courante)** — direction naturelle du scroll
 * mobile, **aucun scroll horizontal** (~150 px de large).
 *
 * Même langage visuel que l'ancienne grille : intensité = valeur / max de
 * la période visible (4 niveaux), anneau sombre = objectif du jour atteint,
 * sélection au tap (+ échelle 1.25), légende (dehors, inchangée).
 */
export default function Heatmap({ days, section, selectedDate, onSelect }: HeatmapProps) {
  const levels = useMemo(() => intensityLevels(days), [days])
  const base = section.color ?? '#10b981'

  // Semaines (lignes) : chunks de 7 jours (la grille commence un lundi).
  const weeks = useMemo(() => {
    const w: HeatmapDay[][] = []
    for (let i = 0; i < days.length; i += 7) {
      w.push(days.slice(i, i + 7))
    }
    return w
  }, [days])

  // Séparateurs de mois : le mois du 1er jour de la semaine diffère de
  // celui de la semaine précédente → ligne de séparation + libellé.
  // Le 1er mois de la fenêtre est toujours étiqueté (sans ligne au-dessus).
  const monthSeparators = useMemo(() => {
    const out: Array<{ weekIndex: number; label: string; first: boolean }> = []
    let prevMonth = -1
    weeks.forEach((week, wi) => {
      const m = parseISO(week[0].date).getMonth()
      if (m !== prevMonth) {
        out.push({
          weekIndex: wi,
          label: longMonthFormat.format(parseISO(week[0].date)),
          first: prevMonth === -1,
        })
        prevMonth = m
      }
    })
    return out
  }, [weeks])

  const separatorByWeek = useMemo(() => {
    const map = new Map<number, { label: string; first: boolean }>()
    for (const s of monthSeparators) map.set(s.weekIndex, s)
    return map
  }, [monthSeparators])

  const goalRing = goalMarkerColor(base)
  // M11 (dark mode) : l'anneau de sélection suit le thème (couleur inline).
  const isDark = useEffectiveTheme() === 'dark'
  const selectionRing = isDark ? '#f5f5f5' : '#171717'

  return (
    <div>
      {/* Entête de colonnes : L M M J V S D, alignée sur la grille */}
      <div className="flex items-center" style={{ gap: GAP }} aria-hidden="true">
        <span className="shrink-0" style={{ width: GUTTER_W }} />
        {fr.heatmap.days.map((letter, i) => (
          <span
            key={i}
            className="shrink-0 text-center text-[9px] leading-none text-neutral-400 dark:text-neutral-500"
            style={{ width: CELL }}
          >
            {letter}
          </span>
        ))}
      </div>

      {/* Grille : 1 ligne par semaine (haut = passé, bas = semaine courante) */}
      <div
        className="mt-1 grid"
        style={{ gridTemplateColumns: `${GUTTER_W}px repeat(7, ${CELL}px)`, gap: GAP }}
        role="grid"
        aria-label={fr.heatmap.gridLabel}
      >
        {weeks.map((week, wi) => {
          const separator = separatorByWeek.get(wi)
          return (
            <Fragment key={week[0].date}>
              {separator && (
                <div
                  key={`sep-${wi}`}
                  className="flex items-center gap-1.5 pt-0.5"
                  style={{ gridColumn: '1 / -1', paddingLeft: GUTTER_W + GAP }}
                >
                  <span className="text-[10px] capitalize leading-none text-neutral-400 dark:text-neutral-500">
                    {separator.label}
                  </span>
                  {!separator.first && (
                    <span className="h-px min-w-0 flex-1 bg-neutral-200 dark:bg-neutral-700" />
                  )}
                </div>
              )}

              {/* Étiquette de la semaine : date du lundi (alignée sur la colonne) */}
              <span
                className="flex items-center text-[9px] leading-none text-neutral-400 dark:text-neutral-500"
                style={{ width: GUTTER_W }}
                aria-hidden="true"
              >
                {parseISO(week[0].date).getDate()}
              </span>

              {/* Les 7 jours de la semaine (Lun → Dim) */}
              {week.map((day, di) => {
                const level = levels[wi * 7 + di]
                const isSelected = selectedDate === day.date
                if (day.inFuture) {
                  return (
                    <span
                      key={day.date}
                      aria-hidden="true"
                      style={{ width: CELL, height: CELL }}
                    />
                  )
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
                    className={`relative rounded-[4px] transition-transform ${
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
              })}
            </Fragment>
          )
        })}
      </div>
    </div>
  )
}
