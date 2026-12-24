import EmptyState from '../components/EmptyState'
import { fr } from '../i18n/fr'

/**
 * Vue « Paramètres » (PLAN.md §5) — la gestion des sections (M4),
 * l'export/import (M9) et le prompt d'installation (M10) s'ajoutent ici.
 */
export default function SettingsView() {
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">{fr.settings.title}</h1>
      </header>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-400">
          {fr.settings.sections.title}
        </h2>
        <EmptyState emoji="🗂️" title={fr.settings.sections.empty} />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-400">
          {fr.settings.about.title}
        </h2>
        <div className="rounded-2xl bg-neutral-50 p-4">
          <p className="text-sm text-neutral-600">{fr.settings.about.text}</p>
          <p className="mt-2 text-xs text-neutral-400">Version 0.1.0</p>
        </div>
      </section>
    </div>
  )
}
