import { useCallback, useEffect, useState } from 'react'

/**
 * Prompt d'installation PWA (PLAN.md §6-M10).
 *
 * - **Chrome / Edge / Android** : l'événement `beforeinstallprompt` permet
 *   de déclencher le prompt natif à la demande (on supprime le mini-infobar
 *   automatique pour proposer notre propre bouton « Installer »).
 * - **iOS** : pas d'API d'installation — on affiche des instructions
 *   manuelles (Partager → Sur l'écran d'accueil).
 * - **Installé** (plein écran / standalone) : plus rien à proposer.
 */

/** Événement « beforeinstallprompt » (non standard, non typé par le DOM). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

function getStandalone(): boolean {
  if (window.matchMedia('(display-mode: standalone)').matches) return true
  // iOS (< 16.4) expose `navigator.standalone`
  return (window.navigator as unknown as { standalone?: boolean }).standalone === true
}

/** L'app tourne-t-elle en plein écran (installée) ? */
function useIsStandalone(): boolean {
  const [standalone, setStandalone] = useState(() => getStandalone())
  useEffect(() => {
    const mq = window.matchMedia('(display-mode: standalone)')
    const onChange = () => setStandalone(getStandalone())
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return standalone
}

/** Détection iOS (iPhone/iPad ; iPadOS 13+ se fait passer pour un Mac tactile). */
function getIsIOS(): boolean {
  if (/iPad|iPhone|iPod/.test(navigator.userAgent)) return true
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
}

export function useInstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)
  const standalone = useIsStandalone()

  useEffect(() => {
    function onBeforePrompt(e: Event) {
      e.preventDefault() // on gère la suggestion nous-mêmes (bouton « Installer »)
      setDeferred(e as BeforeInstallPromptEvent)
    }
    function onInstalled() {
      setInstalled(true)
      setDeferred(null)
    }
    window.addEventListener('beforeinstallprompt', onBeforePrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforePrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = useCallback(async () => {
    if (!deferred) return
    await deferred.prompt()
    const choice = await deferred.userChoice
    if (choice.outcome === 'accepted') setDeferred(null)
  }, [deferred])

  const isStandalone = standalone || installed
  return {
    /** Déjà installé → ne rien proposer. */
    isStandalone,
    /** iOS → instructions manuelles. */
    isIOS: getIsIOS(),
    /** Chrome/Android : le prompt natif est dispo. */
    canPrompt: deferred !== null && !isStandalone,
    install,
  }
}
