import { useState } from 'react'
import { fr } from '../i18n/fr'
import { useInstallPrompt } from '../hooks/useInstallPrompt'
import { STORAGE_KEYS } from '../lib/storage'
import { Icon } from './Icon'

/** Icône « Partager » façon iOS (pour les instructions d'installation). */
function ShareIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 12v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6" />
      <path d="M12 14V3" />
      <path d="M8.5 6.5 12 3l3.5 3.5" />
    </svg>
  )
}

/**
 * Suggestion d'installation (PLAN.md §6-M10, §7 « Spécificités iOS PWA ») :
 * - Chrome/Android : bouton « Installer » (prompt natif via beforeinstallprompt)
 * - iOS : instructions manuelles (Partager → Sur l'écran d'accueil)
 * Invisible si l'app est déjà en plein écran (installée), ou masquée.
 *
 * M11 (revue M10) : le masquage est persisté (localStorage) — la suggestion
 * n'est pas re-proposée à chaque rechargement.
 */
export default function InstallBanner() {
  const { isStandalone, isIOS, canPrompt, install } = useInstallPrompt()
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(STORAGE_KEYS.installDismissed) === '1',
  )

  // Rien à proposer : déjà installé, masqué, ou navigateur sans API d'install
  // et non iOS (ex. Firefox de bureau).
  if (isStandalone || dismissed || !(canPrompt || isIOS)) return null

  function dismiss() {
    localStorage.setItem(STORAGE_KEYS.installDismissed, '1')
    setDismissed(true)
  }

  return (
    <div className="mb-4 flex items-start gap-3 rounded-2xl border border-accent/30 bg-accent-soft/50 p-3 dark:border-accent/40 dark:bg-accent/10">
      <span className="text-2xl" aria-hidden="true">
        📲
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
          {fr.pwa.installTitle}
        </p>
        {isIOS && !canPrompt ? (
          <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-300">
            {fr.pwa.iosStep1}
            <ShareIcon className="mx-1 inline-block h-3.5 w-3.5 align-[-2px] text-neutral-500" />
            , {fr.pwa.iosStep2}
          </p>
        ) : (
          <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-300">
            {fr.pwa.installText}
          </p>
        )}
        {canPrompt && (
          <button
            type="button"
            onClick={() => void install()}
            className="mt-2 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-dark"
          >
            {fr.pwa.install}
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label={fr.pwa.dismiss}
        onClick={dismiss}
        className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-400 transition-colors active:bg-white dark:text-neutral-500 dark:active:bg-neutral-800"
      >
        {/* M17-A : SVG (glyphe texte « × » non centré visuellement). */}
        <Icon name="close" size={16} />
      </button>
    </div>
  )
}
