import { useEffect, useState } from 'react'

/**
 * Horloge qui « tick » (timestamp ms courant), active uniquement quand
 * `active` est vrai — utilisée par le chronomètre global (M11).
 * Inactive hors chrono → aucun timer en arrière-plan au repos.
 */
export function useNow(active: boolean, intervalMs = 250): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!active) return
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(timer)
  }, [active, intervalMs])

  return now
}
