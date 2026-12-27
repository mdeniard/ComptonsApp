import { Component, Fragment, type ReactNode } from 'react'
import { fr } from '../i18n/fr'

interface Props {
  children: ReactNode
}

interface State {
  /** Erreur de rendu captée (null = OK). */
  error: Error | null
  /** Clé de remount : chaque « Réessayer » force un remontage propre. */
  retryKey: number
}

/**
 * Error boundary au sommet de l'app (PLAN.md §6-M12-A, revue v1).
 *
 * Une erreur de rendu n'affiche **jamais d'écran noir/blanc** : l'utilisateur
 * voit un écran FR avec un bouton « Réessayer » qui remonte la clé de
 * l'arbre enfant → remount propre de toute l'app.
 *
 * Le style réutilise la typo/spacing existants (pas de nouveau design).
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, retryKey: 0 }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error }
  }

  componentDidCatch(error: Error): void {
    console.error('[Comptons] Erreur de rendu :', error)
  }

  private handleRetry = (): void => {
    // Remount propre : nouvelle clé → tout l'arbre enfant est recréé.
    this.setState((s) => ({ error: null, retryKey: s.retryKey + 1 }))
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-dvh flex-col items-center justify-center overflow-y-auto bg-white px-6 py-10 text-center dark:bg-neutral-950">
          <div className="w-full max-w-md">
            <div className="text-6xl" aria-hidden="true">
              😵
            </div>
            <h1 className="mt-6 text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
              {fr.error.title}
            </h1>
            <p className="mt-2 text-neutral-500 dark:text-neutral-400">{fr.error.text}</p>
            <button
              type="button"
              onClick={this.handleRetry}
              className="mt-10 w-full rounded-2xl bg-accent py-3.5 text-base font-semibold text-white transition-colors hover:bg-accent-dark active:bg-accent-dark"
            >
              {fr.error.retry}
            </button>
          </div>
        </div>
      )
    }
    return <Fragment key={this.state.retryKey}>{this.props.children}</Fragment>
  }
}
