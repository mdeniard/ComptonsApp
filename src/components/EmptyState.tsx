interface EmptyStateProps {
  emoji?: string
  title: string
  text?: string
  actionLabel?: string
  onAction?: () => void
}

/** État vide réutilisable (liste sans élément, première visite…). */
export default function EmptyState({
  emoji,
  title,
  text,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 px-6 py-10 text-center dark:border-neutral-800 dark:bg-neutral-900">
      {emoji && (
        <div className="text-4xl" aria-hidden="true">
          {emoji}
        </div>
      )}
      <h2 className="text-base font-semibold text-neutral-800 dark:text-neutral-100">{title}</h2>
      {text && <p className="max-w-xs text-sm text-neutral-500 dark:text-neutral-400">{text}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-dark"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
