/**
 * Clés localStorage de l'app (M11) — centralisées pour éviter les
 * identifiants dupliqués / fautes de frappe.
 */
export const STORAGE_KEYS = {
  /** Données de démo insérées (M2). */
  seeded: 'comptons:seeded',
  /** Choix de thème : 'system' | 'light' | 'dark' (M11). */
  theme: 'comptons:theme',
  /** Onboarding déjà vu (M11). */
  onboarding: 'comptons:onboarded',
  /** Bannière d'installation masquée par l'utilisateur (M11, revue M10). */
  installDismissed: 'comptons:install-dismissed',
  /** M13-D : type de graphique du détail section : 'heatmap' | 'chart' (global). */
  chart: 'comptons:chart',
} as const
