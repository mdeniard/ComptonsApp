import { fr } from '../i18n/fr'

interface OnboardingProps {
  /** L'utilisateur a terminé l'accueil (→ le drapeau est persisté). */
  onDone: () => void
}

function Feature({ emoji, title, text }: { emoji: string; title: string; text: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <span className="text-2xl" aria-hidden="true">
        {emoji}
      </span>
      <div>
        <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{title}</p>
        <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">{text}</p>
      </div>
    </div>
  )
}

/**
 * Écran d'accueil au 1er lancement (PLAN.md §6-M11 « Onboarding / first-run ») :
 * présent concis de l'app + bouton de démarrage. Affiché une seule fois
 * (drapeau localStorage, géré par App).
 */
export default function Onboarding({ onDone }: OnboardingProps) {
  return (
    <div className="flex h-dvh flex-col items-center justify-center overflow-y-auto bg-white px-6 py-10 text-center dark:bg-neutral-950">
      <div className="w-full max-w-md">
        {/* M17-C : logo 3 barres d'histogramme (favicon.svg, asset pré-caché) à la place de l'emoji 📊. */}
        <img
          src="/favicon.svg"
          alt=""
          aria-hidden="true"
          className="mx-auto h-24 w-24 rounded-3xl shadow-lg"
        />
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
          {fr.onboarding.title}
        </h1>
        <p className="mt-2 text-neutral-500 dark:text-neutral-400">{fr.onboarding.subtitle}</p>

        <div className="mt-8 space-y-3 text-left">
          <Feature
            emoji="📊"
            title={fr.onboarding.featureSections}
            text={fr.onboarding.featureSectionsText}
          />
          <Feature
            emoji="📈"
            title={fr.onboarding.featureProgress}
            text={fr.onboarding.featureProgressText}
          />
          <Feature
            emoji="🔒"
            title={fr.onboarding.featurePrivate}
            text={fr.onboarding.featurePrivateText}
          />
        </div>

        <button
          type="button"
          onClick={onDone}
          className="mt-10 w-full rounded-2xl bg-accent py-3.5 text-base font-semibold text-white transition-colors hover:bg-accent-dark"
        >
          {fr.onboarding.cta}
        </button>
      </div>
    </div>
  )
}
