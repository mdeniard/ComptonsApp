import { useEffect, useState } from 'react'
import { onSystemThemeChange, prefersDark, type EffectiveTheme } from '../lib/theme'
import { useStore } from '../store/useStore'

/**
 * Thème **effectif** actuellement appliqué (le choix `system` est résolu
 * selon l'appareil, en temps réel). Pour les rares styles qui ne peuvent
 * pas passer par le variant `dark:` de Tailwind (couleurs inline, ex.
 * l'anneau de sélection de la heatmap).
 */
export function useEffectiveTheme(): EffectiveTheme {
  const theme = useStore((s) => s.theme)
  const [sysDark, setSysDark] = useState(() => prefersDark())

  useEffect(() => onSystemThemeChange(() => setSysDark(prefersDark())), [])

  return theme === 'system' ? (sysDark ? 'dark' : 'light') : theme
}
