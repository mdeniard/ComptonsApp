import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import ErrorBoundary from './components/ErrorBoundary'
import { applyTheme, loadTheme } from './lib/theme'
import { useRegisterSW } from 'virtual:pwa-register/react'

// Thème appliqué AVANT le premier rendu (évite le flash de thème incorrect, M11).
applyTheme(loadTheme())

/** Enregistrement du service worker (PWA / hors ligne). */
function ServiceWorkerRegistrator() {
  useRegisterSW({
    immediate: true,
    onOfflineReady() {
      console.info('[Comptons] Application prête pour un usage hors ligne.')
    },
  })
  return null
}

// Premier lancement vide (revue v1.6+) : plus de données de démonstration —
// l'utilisateur crée sa première section depuis l'écran d'accueil.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* M12-A : jamais d'écran noir — une erreur de rendu affiche un écran FR. */}
    <ErrorBoundary>
      <App />
      <ServiceWorkerRegistrator />
    </ErrorBoundary>
  </StrictMode>,
)
