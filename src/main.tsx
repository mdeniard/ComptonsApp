import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { seedIfEmpty } from './db/seed'
import { useRegisterSW } from 'virtual:pwa-register/react'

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

// Données de démonstration au premier lancement (M2) — non bloquant.
void seedIfEmpty()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <ServiceWorkerRegistrator />
  </StrictMode>,
)
