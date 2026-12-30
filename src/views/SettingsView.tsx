import BackupCard from '../components/BackupCard'
import { fr } from '../i18n/fr'
import { useStore } from '../store/useStore'

/**
 * Vue « Paramètres » (PLAN.md §5, M4 + M9 + M11) :
 * données (export / import), apparence / dark mode, à propos.
 *
 * M15-D : la gestion des sections et des groupes a été déplacée dans
 * la vue « Sections » dédiée (3ᵉ onglet de la barre basse) —
 * comportement identique, aucun changement de logique ici.
 */
export default function SettingsView() {
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
          {fr.settings.title}
        </h1>
      </header>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
          {fr.data.title}
        </h2>
        <BackupCard />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
          {fr.appearance.title}
        </h2>
        <ThemePicker />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
          {fr.settings.about.title}
        </h2>
        <div className="rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900">
          {/* M17-C : logo 3 barres d'histogramme (favicon.svg, asset pré-caché). */}
          <div className="mb-3 flex items-center gap-3">
            <img src="/favicon.svg" alt="" aria-hidden="true" className="h-12 w-12 rounded-xl" />
            <div>
              <p className="font-semibold text-neutral-900 dark:text-neutral-100">{fr.app.name}</p>
              <p className="text-xs text-neutral-400 dark:text-neutral-500">{fr.app.tagline}</p>
            </div>
          </div>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">{fr.settings.about.text}</p>
          <p className="mt-2 text-xs text-neutral-400 dark:text-neutral-500">
            Version 1.0.0 ·{' '}
            <a
              href={fr.settings.about.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-accent dark:hover:text-accent"
            >
              {fr.settings.about.openSource}
            </a>
          </p>
        </div>
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */

/** Choix du thème (M11, dark mode) : Système / Clair / Sombre. */
function ThemePicker() {
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)
  const options = ['system', 'light', 'dark'] as const

  return (
    <div className="rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900">
      <span className="mb-2 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
        {fr.appearance.label}
      </span>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={fr.appearance.label}>
        {options.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={theme === t}
            onClick={() => setTheme(t)}
            className={`rounded-xl border px-2 py-2 text-sm font-medium transition-colors ${
              theme === t
                ? 'border-accent bg-accent-soft text-accent-dark dark:border-accent dark:bg-accent/20 dark:text-accent'
                : 'border-neutral-200 text-neutral-600 active:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-400 dark:active:bg-neutral-800'
            }`}
          >
            {fr.appearance[t]}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-neutral-400 dark:text-neutral-500">{fr.appearance.hint}</p>
    </div>
  )
}
