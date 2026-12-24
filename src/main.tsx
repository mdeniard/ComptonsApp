import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <ServiceWorkerRegistrator />
  </StrictMode>,
)
