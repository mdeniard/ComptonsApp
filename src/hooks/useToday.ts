import { useEffect, useState } from 'react'
import { todayISO } from '../lib/dates'

/**
 * Date locale du jour ('YYYY-MM-DD'), **automatiquement mise à jour** :
 * - à minuit (timer jusqu'au passage au jour suivant),
 * - au retour au premier plan de l'onglet (`visibilitychange`).
 *
 * Traite la revue M3 « passe minuit » : une app ouverte au-delà de minuit
 * continuait d'afficher les totaux du jour précédent.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => todayISO())

  useEffect(() => {
    // Minuit dans moins de 24 h → on se réveille un peu avant.
    const midnight = new Date()
    midnight.setHours(24, 0, 0, 5) // +5 ms de marge : on est passé au jour suivant
    const timer = window.setTimeout(() => setToday(todayISO()), midnight.getTime() - Date.now())

    // Au retour au premier plan (bascule d'app, onglet réactivé…) :
    // re-calc immédiat (identique = pas de re-render, React balle sur Object.is).
    const onVisibility = () => {
      if (document.visibilityState === 'visible') setToday(todayISO())
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
    // Re-planifié à chaque changement de `today` (minuit suivant, etc.).
  }, [today])

  return today
}
