import EmptyState from '../components/EmptyState'
import { fr } from '../i18n/fr'
import { useStore } from '../store/useStore'

const dateLabel = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
}).format(new Date())

/** Vue « Aujourd'hui » (PLAN.md §5) — les totaux par section arrivent au M3. */
export default function TodayView() {
  const goSettings = useStore((s) => s.goSettings)

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">{fr.app.name}</h1>
        <p className="mt-0.5 text-sm capitalize text-neutral-500">{dateLabel}</p>
      </header>

      <EmptyState
        emoji="📊"
        title={fr.today.noSections.title}
        text={fr.today.noSections.text}
        actionLabel={fr.today.noSections.cta}
        onAction={goSettings}
      />
    </div>
  )
}
