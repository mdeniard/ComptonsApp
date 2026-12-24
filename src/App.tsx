import type { ReactNode } from 'react'
import InstallBanner from './components/InstallBanner'
import OfflineNotice from './components/OfflineNotice'
import TabBar from './components/TabBar'
import { useStore } from './store/useStore'
import SectionDetailView from './views/SectionDetailView'
import SettingsView from './views/SettingsView'
import TodayView from './views/TodayView'

/**
 * Coquille de l'app (PLAN.md §4/§5) :
 * contenu au centre (max-w-md, mobile-first) + barre d'onglets basse.
 * Le détail d'une section sera une vue « push » retournée par `selectedSectionId` (M5).
 */
function App() {
  const tab = useStore((s) => s.tab)
  const selectedSectionId = useStore((s) => s.selectedSectionId)

  let content: ReactNode
  if (selectedSectionId !== null) {
    content = <SectionDetailView sectionId={selectedSectionId} />
  } else {
    content = tab === 'today' ? <TodayView /> : <SettingsView />
  }

  return (
    <div className="mx-auto flex h-dvh max-w-md flex-col bg-white">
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
