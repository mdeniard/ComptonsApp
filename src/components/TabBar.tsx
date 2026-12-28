import type { ReactElement } from 'react'
import { fr } from '../i18n/fr'
import { useStore, type Tab } from '../store/useStore'

function IconToday({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <line x1="3.5" y1="10" x2="20.5" y2="10" />
      <line x1="8.5" y1="3" x2="8.5" y2="7" />
      <line x1="15.5" y1="3" x2="15.5" y2="7" />
      <circle cx="12" cy="15.2" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconSections({ className }: { className?: string }) {
  // M15-D : « sections » = deux cartes empilées (évoque les cartes de la vue).
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect x="3.5" y="3.5" width="17" height="7.5" rx="2.5" />
      <rect x="3.5" y="13" width="17" height="7.5" rx="2.5" />
      <circle cx="7" cy="7.25" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="7" cy="16.75" r="1.2" fill="currentColor" stroke="none" />
      <line x1="10.5" y1="7.25" x2="17" y2="7.25" />
      <line x1="10.5" y1="16.75" x2="17" y2="16.75" />
    </svg>
  )
}

function IconSettings({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17" x2="20" y2="17" />
      <circle cx="9" cy="7" r="2.2" fill="#fff" />
      <circle cx="15" cy="12" r="2.2" fill="#fff" />
      <circle cx="8" cy="17" r="2.2" fill="#fff" />
    </svg>
  )
}

const items: Array<{ id: Tab; label: string; Icon: (p: { className?: string }) => ReactElement }> = [
  { id: 'today', label: fr.tabs.today, Icon: IconToday },
  { id: 'sections', label: fr.tabs.sections, Icon: IconSections },
  { id: 'settings', label: fr.tabs.settings, Icon: IconSettings },
]

/** Barre d'onglets basse (PLAN.md §5, M15-D) : Aujourd'hui | Sections | Paramètres. */
export default function TabBar() {
  const tab = useStore((s) => s.tab)
  const goToday = useStore((s) => s.goToday)
  const goSections = useStore((s) => s.goSections)
  const goSettings = useStore((s) => s.goSettings)

  return (
    <nav
      aria-label={fr.a11y.mainNav}
      className="border-t border-neutral-200 bg-white/95 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/95"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.5rem)' }}
    >
      {/* M11 (accessibilité) : le conteneur porte le rôle tablist attendu. */}
      <div className="mx-auto flex max-w-md" role="tablist" aria-label={fr.a11y.mainNav}>
        {items.map(({ id, label, Icon }) => {
          const active = tab === id
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={
                active ? undefined : id === 'today' ? goToday : id === 'sections' ? goSections : goSettings
              }
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
                active
                  ? 'text-accent'
                  : 'text-neutral-400 hover:text-neutral-600 dark:text-neutral-500 dark:hover:text-neutral-300'
              }`}
            >
              <Icon className="h-6 w-6" />
              {label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
