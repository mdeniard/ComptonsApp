import type { ReactNode } from 'react'

export type IconName = 'plus' | 'minus' | 'close' | 'back' | 'pencil'

/**
 * M17-A : icônes de boutons en SVG inline (stroke `currentColor`) —
 * les glyphes texte (`+`, `×`, `−`, `←`, `✎`, `✕`) n'étaient pas
 * centrés **visuellement** dans les boutons circulaires (le `+` est
 * dessiné sur l'axe mathématique de la police). Le SVG garantit un
 * centrage parfait, indépendant de la police.
 */

// Tracés (viewBox 24, style lucide : stroke round, 2 px).
const PATHS: Record<IconName, ReactNode> = {
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  back: <path d="M19 12H5M12 19l-7-7 7-7" />,
  pencil: <path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />,
}

interface IconProps {
  name: IconName
  /** Taille en px (carrée). */
  size?: number
  className?: string
}

export function Icon({ name, size = 20, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {PATHS[name]}
    </svg>
  )
}
