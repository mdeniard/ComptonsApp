import { useLiveQuery } from 'dexie-react-hooks'
import EmptyState from '../components/EmptyState'
import SectionCard from '../components/SectionCard'
import { listGroups, listSections, db } from '../db/dexie'
import { useToday } from '../hooks/useToday'
import { fr } from '../i18n/fr'
import { useStore } from '../store/useStore'
import type { Group } from '../types'

const dayFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/**
 * Vue « Aujourd'hui » (PLAN.md §5, M3).
 *
 * Les lectures passent par `useLiveQuery` (dexie-react-hooks) : chaque
 * écriture dans IndexedDB (ajout d'entrée, seed, modification…) ré-exécute
 * automatiquement les requêtes et met à jour l'UI en direct.
 *
 * M11 (revue M3 « passe minuit ») : `useToday()` met à jour la date à minuit
 * et au retour au premier plan — le libellé du jour et les totaux ne
 * s'enlisent pas si l'app reste ouverte après minuit.
 */
export default function TodayView() {
  const goSections = useStore((s) => s.goSections)
  const today = useToday()
  const dateLabel = dayFormat.format(new Date(today + 'T00:00:00'))

  // Sections actives (non archivées), triées — réactif (seed inclus).
  const sections = useLiveQuery(() => listSections(), [])
  // M12-C : groupes (triés `sortIndex`) — sans groupe, la vue est
  // visuellement identique à la v1.
  const groups = useLiveQuery(() => listGroups(), [])

  // Totaux du jour par sectionId : une seule requête pour toutes les sections.
  const totalsBySection = useLiveQuery(async () => {
    const entries = await db.entries.where('date').equals(today).toArray()
    const map = new Map<number, number>()
    for (const e of entries) {
      map.set(e.sectionId, (map.get(e.sectionId) ?? 0) + e.value)
    }
    return map
  }, [today])

  const loading = sections === undefined || totalsBySection === undefined || groups === undefined

  // M12-C : sections sans groupe d'abord (ordre actuel), puis chaque groupe
  // (ordre `sortIndex`) avec son en-tête — les cartes sont inchangées.
  const active = sections ?? []
  const ungrouped = active.filter((s) => s.groupId == null)
  const byGroup = (group: Group) => active.filter((s) => s.groupId === group.id)
  const visibleGroups = (groups ?? []).filter((g) => byGroup(g).length > 0)

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
          {fr.app.name}
        </h1>
        <p className="mt-0.5 text-sm capitalize text-neutral-500 dark:text-neutral-400">{dateLabel}</p>
      </header>

      {loading ? (
        <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 p-6 text-center text-sm text-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-500">
          {fr.today.loading}
        </div>
      ) : sections.length === 0 ? (
        <EmptyState
          emoji="📊"
          title={fr.today.noSections.title}
          text={fr.today.noSections.text}
          actionLabel={fr.today.noSections.cta}
          onAction={goSections}
        />
      ) : (
        <div className="space-y-3">
          {ungrouped.map((section) => (
            <SectionCard
              key={section.id}
              section={section}
              dayTotal={totalsBySection.get(section.id) ?? 0}
            />
          ))}
          {visibleGroups.map((group) => (
            <div key={group.id}>
              <h2 className="mb-1.5 flex items-center gap-1.5 px-1 text-sm font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
                <span aria-hidden="true">{group.icon}</span>
                {group.name}
              </h2>
              <div className="space-y-3">
                {byGroup(group).map((section) => (
                  <SectionCard
                    key={section.id}
                    section={section}
                    dayTotal={totalsBySection.get(section.id) ?? 0}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
