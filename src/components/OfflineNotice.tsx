import { useEffect, useState } from 'react'
import { fr } from '../i18n/fr'

/**
 * Bandeau « hors ligne » (PLAN.md §6-M10) : réassurance discrète quand la
 * connexion est coupée — l'app continue de fonctionner (100 % local).
 */
export default function OfflineNotice() {
  const [online, setOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  if (online) return null

  return (
    <p
      role="status"
      className="mb-4 rounded-2xl bg-neutral-100 px-3 py-2.5 text-center text-xs font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
    >
      ⚡ {fr.pwa.offline}
    </p>
  )
}
