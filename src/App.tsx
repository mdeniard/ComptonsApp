import { useEffect, useState, type ReactNode } from 'react'
import InstallBanner from './components/InstallBanner'
import OfflineNotice from './components/OfflineNotice'
import Onboarding from './components/Onboarding'
import TabBar from './components/TabBar'
import { applyTheme, onSystemThemeChange } from './lib/theme'
import { STORAGE_KEYS } from './lib/storage'
import { useStore } from './store/useStore'
import SectionDetailView from './views/SectionDetailView'
import SectionsView from './views/SectionsView'
import SettingsView from './views/SettingsView'
import TodayView from './views/TodayView'

/**
 * Coquille de l'app (PLAN.md §4/§5) :
 * contenu au centre (max-w-md, mobile-first) + barre d'onglets basse.
 * Le détail d'une section est une vue « push » retournée par `selectedSectionId` (M5).
 */
function App() {
  const tab = useStore((s) => s.tab)
  const selectedSectionId = useStore((s) => s.selectedSectionId)
  const [onboarded, setOnboarded] = useState(
    () => localStorage.getItem(STORAGE_KEYS.onboarding) === '1',
  )

  // M11 — thème « Système » : suit les changements de l'appareil en temps réel.
  useEffect(
    () =>
      onSystemThemeChange(() => {
        if (useStore.getState().theme === 'system') applyTheme('system')
      }),
    [],
  )

  // M11 — onboarding au 1er lancement (affiché une seule fois).
  if (!onboarded) {
    return (
      <Onboarding
        onDone={() => {
          localStorage.setItem(STORAGE_KEYS.onboarding, '1')
          setOnboarded(true)
        }}
      />
    )
  }

  let content: ReactNode
  if (selectedSectionId !== null) {
    content = <SectionDetailView sectionId={selectedSectionId} />
  } else if (tab === 'today') {
    content = <TodayView />
  } else if (tab === 'sections') {
    content = <SectionsView />
  } else {
    content = <SettingsView />
  }

  return (
    <div className="mx-auto flex h-dvh max-w-md flex-col bg-white dark:bg-neutral-950">
      <main
        className="flex-1 overflow-y-auto px-4 pb-6"
        style={{ paddingTop: 'max(env(safe-area-inset-top), 1rem)' }}
      >
        {/* M10 : réassurance hors ligne + suggestion d'installation */}
        <OfflineNotice />
        <InstallBanner />
        {content}
      </main>
      <TabBar />
    </div>
  )
}

export default App
