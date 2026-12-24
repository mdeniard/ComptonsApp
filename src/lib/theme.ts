/**
 * Thème de l'app (PLAN.md §6-M11, dark mode) — logique sans React.
 *
 * Trois choix : `system` (suit l'appareil, défaut), `light`, `dark`.
 * Le thème effectif est appliqué sur `<html data-theme="light|dark">` ;
 * Tailwind v4 y raccorde le variant `dark:` (`@custom-variant` dans
 * src/index.css). La couleur des chrome de navigateur (meta theme-color)
 * suit le thème.
 */

/** Choix de thème de l'utilisateur. */
export type Theme = 'system' | 'light' | 'dark'
/** Thème effectif appliqué (le choix `system` est résolu). */
export type EffectiveTheme = 'light' | 'dark'

import { STORAGE_KEYS } from './storage'

/** Thème choisi (persisté) — défaut `system`. */
export function loadTheme(): Theme {
  const v = localStorage.getItem(STORAGE_KEYS.theme)
  return v === 'light' || v === 'dark' || v === 'system' ? v : 'system'
}

/** Persiste le thème choisi. */
export function saveTheme(theme: Theme): void {
  localStorage.setItem(STORAGE_KEYS.theme, theme)
}

/** L'appareil préfère-t-il le thème sombre ? */
export function prefersDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/** Résout le choix en thème effectif. */
export function resolveTheme(theme: Theme): EffectiveTheme {
  if (theme === 'system') return prefersDark() ? 'dark' : 'light'
  return theme
}

/** Applique le thème sur le document (attribut + meta theme-color). */
export function applyTheme(theme: Theme): void {
  const effective = resolveTheme(theme)
  document.documentElement.dataset.theme = effective
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', effective === 'dark' ? '#0a0a0a' : '#10b981')
}

/**
 * S'abonne aux changements de thème système de l'appareil.
 * Retourne une fonction de désabonnement.
 */
export function onSystemThemeChange(callback: () => void): () => void {
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener('change', callback)
  return () => mq.removeEventListener('change', callback)
}
