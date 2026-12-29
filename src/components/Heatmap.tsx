import { Fragment, useMemo } from 'react'
import { parseISO } from 'date-fns'
import { useEffectiveTheme } from '../hooks/useTheme'
import { fr } from '../i18n/fr'
import {
  goalMarkerColor,
  intensityLevels,
  levelColor,
  weekIntensityLevels,
  type HeatmapDay,
  type WeekCell,
  type WeekGrid,
} from '../lib/heatmap'
import type { Section } from '../types'
import { formatSectionValue } from '../lib/format'

const CELL = 20 // px, taille d'un carré (M16-B : 14 → 20, tap-friendly ; M13-B : 11 → 14)
const GAP = 4 // px, espace entre carrés (M16-B : 3 → 4)
const GUTTER_W = 30 // px, colonne d'étiquettes (lundi / mois)
const WEEK_COLS = 5 // M15-B : colonnes fixes du mode hebdo (max de lundis par mois = 5)

const shortDayFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })
const longMonthFormat = new Intl.DateTimeFormat('fr-FR', { month: 'long' })
const shortMonthFormat = new Intl.DateTimeFormat('fr-FR', { month: 'short' })

interface HeatmapProps {
  /** Jours de la grille (mode quotidien, période « Mois »). */
  days: HeatmapDay[]
  /** Grille hebdomadaire (M14, périodes « Année » / « Tout temps ») — si
   *  fournie, la heatmap est rendue **par semaine** (1 case = 1 semaine). */
  weekGrid?: WeekGrid | null
  /** Section (couleur de base + format des valeurs). */
  section: Section
  /** Jour sélectionné (tap) — null si aucun (mode Mois). */
  selectedDate?: string | null
  /** Semaine sélectionnée (tap) — lundi ISO, null si aucun (M14). */
  selectedWeek?: string | null
  onSelect?: (date: string | null) => void
  onSelectWeek?: (weekStart: string | null) => void
}

/**
 * Heatmap — PLAN.md §6 :
 * - **Mois** (M13-B) : grille verticale **quotidienne**, 7 colonnes Lun→Dim ;
 * - **Année / Tout temps** (M14) : grille **hebdomadaire** « year at a
 *   glance » — 12 lignes Jan→Déc, 1 case = 1 semaine (lundi→dimanche),
 *   blocs empilés par année en « Tout temps ».
 *
 * Même langage visuel : intensité = valeur / max de la période visible
 * (4 niveaux), anneau sombre = objectif atteint (du jour / de la semaine),
 * sélection au tap (+ échelle 1.25). Légende (dehors) : voir SectionDetailView.
 */
export default function Heatmap({
  days,
  weekGrid,
  section,
  selectedDate,
  selectedWeek,
  onSelect,
  onSelectWeek,
}: HeatmapProps) {
  if (weekGrid) {
    return (
      <WeeklyGrid
        grid={weekGrid}
        section={section}
        selectedWeek={selectedWeek}
        onSelectWeek={onSelectWeek}
      />
    )
  }
  return <DailyGrid days={days} section={section} selectedDate={selectedDate} onSelect={onSelect} />
}

/* ------------------------------------------------------------------ */
/* Mode quotidien — M13-B (inchangé)                                   */
/* ------------------------------------------------------------------ */

function DailyGrid({
  days,
  section,
  selectedDate,
  onSelect,
}: {
  days: HeatmapDay[]
  section: Section
  selectedDate?: string | null
  onSelect?: (date: string | null) => void
}) {
  const levels = useMemo(() => intensityLevels(days), [days])
  const base = section.color ?? '#F77C34'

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
    // M16-C : grille centrée dans la carte (les cases de 20 px laissent une
    // zone vide à droite si la grille reste collée à gauche).
    <div className="mx-auto w-fit">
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

/* ------------------------------------------------------------------ */
/* Mode hebdomadaire — M14 (Année / Tout temps)                         */
/* ------------------------------------------------------------------ */

/**
 * Grille hebdomadaire « year at a glance » (M14) : 12 lignes Jan→Déc
 * (étiquetées), 1 case = 1 semaine rangée **dans le mois de son lundi**
 * (colonne = sa position parmi les semaines de ce mois — un mois avec une
 * semaine de plus n'ajoute une colonne que sur sa ligne). ≈ 200 px de haut,
 * zéro scroll horizontal. En « Tout temps » : un bloc par année, empilés,
 * chacun précédé de son libellé.
 */
function WeeklyGrid({
  grid,
  section,
  selectedWeek,
  onSelectWeek,
}: {
  grid: WeekGrid
  section: Section
  selectedWeek?: string | null
  onSelectWeek?: (weekStart: string | null) => void
}) {
  const base = section.color ?? '#F77C34'
  const goalRing = goalMarkerColor(base)
  const isDark = useEffectiveTheme() === 'dark'
  const selectionRing = isDark ? '#f5f5f5' : '#171717'

  // Intensité par semaine (clé = lundi ISO) — max calculé sur l'ensemble
  // des semaines de la grille (tous blocs confondus).
  const levelByWeek = useMemo(() => {
    const levels = weekIntensityLevels(grid)
    const m = new Map<string, number>()
    let i = 0
    for (const b of grid.blocks) {
      for (const w of b.weeks) m.set(w.weekStart, levels[i++])
    }
    return m
  }, [grid])

  // M15-B : chaque ligne de mois est rendue sur **5 colonnes fixes**
  // (max de lundis par mois = 5) → rectangle strict 12×5 par année
  // (bord droit régulier). Les semaines manquantes = cases vides neutres
  // (non interactives, aria-hidden).
  const rowsByBlock = useMemo(
    () =>
      grid.blocks.map((block) => {
        const byMonth = new Map<number, WeekCell[]>()
        for (const w of block.weeks) {
          const list = byMonth.get(w.month)
          if (list) list.push(w)
          else byMonth.set(w.month, [w])
        }
        return { block, rows: [...byMonth.entries()].sort((a, b) => a[0] - b[0]) }
      }),
    [grid],
  )

  return (
    // M16-C : blocs centrés dans la carte (idem grille quotidienne).
    <div className="mx-auto w-fit space-y-3">
      {rowsByBlock.map(({ block, rows }) => (
        <Fragment key={block.year}>
          {/* Libellé d'année (« Tout temps » : blocs empilés par année). */}
          {grid.blocks.length > 1 && (
            <p className="text-[10px] font-medium uppercase leading-none tracking-wide text-neutral-400 dark:text-neutral-500">
              {block.year}
            </p>
          )}
          <div
            className="grid"
            style={{ gridTemplateColumns: `${GUTTER_W}px repeat(${WEEK_COLS}, ${CELL}px)`, gap: GAP }}
            role="grid"
            aria-label={fr.heatmap.gridLabel}
          >
            {rows.map(([month, weeks]) => (
              <Fragment key={month}>
                {/* Étiquette du mois (ligne) */}
                <span
                  className="hm-month flex items-center text-[9px] leading-none text-neutral-400 dark:text-neutral-500"
                  style={{ width: GUTTER_W }}
                  aria-hidden="true"
                >
                  {shortMonthFormat.format(new Date(block.year, month, 1))}
                </span>
                {/* Les semaines du mois (colonne = position dans le mois) */}
                {weeks.map((w) => {
                  const level = levelByWeek.get(w.weekStart) ?? 0
                  const isSelected = selectedWeek === w.weekStart
                  const label = `${fr.heatmap.weekOf} ${shortDayFormat.format(parseISO(w.weekStart))}`
                  return (
                    <button
                      key={w.weekStart}
                      type="button"
                      role="gridcell"
                      aria-label={`${label} : ${
                        w.total > 0 ? formatSectionValue(section.type, w.total, section.unit) : '0'
                      }${w.goalDayCount > 0 ? ` (${fr.heatmap.weekGoalLegend})` : ''}`}
                      title={label}
                      onClick={() => onSelectWeek?.(isSelected ? null : w.weekStart)}
                      className={`relative rounded-[4px] transition-transform ${
                        level === 0 ? 'bg-neutral-200 dark:bg-neutral-800' : ''
                      }`}
                      style={{
                        width: CELL,
                        height: CELL,
                        ...(level > 0 ? { background: levelColor(level, base) } : {}),
                        boxShadow: isSelected
                          ? `inset 0 0 0 1.5px ${selectionRing}`
                          : w.goalDayCount > 0
                            ? `inset 0 0 0 1.5px ${goalRing}`
                            : undefined,
                        transform: isSelected ? 'scale(1.25)' : undefined,
                        zIndex: isSelected ? 1 : undefined,
                      }}
                    />
                  )
                })}
                {/* M15-B : semaines manquantes du mois → cases vides neutres
                    (non interactives, non focusables) pour le rectangle 12×5. */}
                {weeks.length < WEEK_COLS &&
                  Array.from({ length: WEEK_COLS - weeks.length }, (_, i) => (
                    <span
                      key={`hm-empty-${i}`}
                      className="hm-empty rounded-[4px] bg-neutral-200 dark:bg-neutral-800"
                      style={{ width: CELL, height: CELL }}
                      aria-hidden="true"
                    />
                  ))}
              </Fragment>
            ))}
          </div>
        </Fragment>
      ))}
    </div>
  )
}
