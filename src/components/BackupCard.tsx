import { useRef, useState, type ChangeEvent } from 'react'
import { db, resetApp } from '../db/dexie'
import { fr } from '../i18n/fr'
import { todayISO } from '../lib/dates'
import { STORAGE_KEYS } from '../lib/storage'
import {
  buildBackupJSON,
  buildCSV,
  importBackup,
  parseBackup,
  type ComptonsBackup,
  type ImportMode,
} from '../lib/exportImport'
import { useStore } from '../store/useStore'

const exportedDateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' })

/**
 * Carte « Données » (paramètres, PLAN.md §6-M9) :
 * export JSON (backup complet), export CSV (entrées),
 * import JSON avec validation (fusion / remplacement).
 */
export default function BackupCard() {
  const fileRef = useRef<HTMLInputElement>(null)
  const goToday = useStore((s) => s.goToday)
  const [pending, setPending] = useState<ComptonsBackup | null>(null)
  const [mode, setMode] = useState<ImportMode>('merge')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // Réinitialisation (danger zone) : confirmation 2 taps (comme la
  // suppression de groupe), puis base + réglages effacés.
  const [resetConfirm, setResetConfirm] = useState(false)
  const [resetBusy, setResetBusy] = useState(false)

  function download(filename: string, content: string, mime: string) {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function onExportJSON() {
    const text = await buildBackupJSON()
    download(`comptons-backup-${todayISO()}.json`, text, 'application/json')
  }

  async function onExportCSV() {
    const text = await buildCSV()
    download(`comptons-entrees-${todayISO()}.csv`, text, 'text/csv;charset=utf-8')
  }

  async function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // permet de réimporter le même fichier
    if (!file) return
    try {
      const backup = parseBackup(await file.text())
      setPending(backup)
      setMode('merge')
      setError(null)
      setSuccess(null)
    } catch (err) {
      setPending(null)
      setSuccess(null)
      setError(err instanceof Error ? err.message : fr.data.fileReadError)
    }
  }

  async function onConfirmImport() {
    if (!pending || busy) return
    setBusy(true)
    try {
      const s = await importBackup(pending, mode)
      // M12-C : les groupes n'apparaissent que s'ils sont concernés.
      const counts: string[] = []
      if (s.groupsAdded + s.groupsUpdated > 0) {
        counts.push(fr.data.groupsCount(s.groupsAdded + s.groupsUpdated))
      }
      counts.push(fr.data.sectionsCount(s.sectionsAdded + s.sectionsUpdated))
      counts.push(fr.data.entriesCount(s.entriesAdded + s.entriesUpdated))
      setSuccess(fr.data.importSuccess(counts.join(', ')))
      setPending(null)
    } catch {
      setError(fr.data.importFailed)
    } finally {
      setBusy(false)
    }
  }

  async function onConfirmReset() {
    if (resetBusy) return
    setResetBusy(true)
    try {
      await resetApp()
      // Réglages de l'app effacés aussi : l'écran d'accueil se réaffiche
      // au prochain chargement (comportement « premier lancement »).
      for (const key of Object.values(STORAGE_KEYS)) localStorage.removeItem(key)
      setResetConfirm(false)
      setSuccess(fr.data.resetDone)
      // Retour à « Aujourd'hui » : l'état vide est la confirmation visible.
      goToday()
      // Garde-fou : si des résidus restaient (panne partielle), ils sont
      // signalés dans la console (pas de ré-essaie automatique).
      const rest = await Promise.all(db.tables.map((t) => t.count()))
      if (rest.some((n) => n > 0)) {
        console.error('[Comptons] Réinitialisation incomplète :', rest)
      }
    } finally {
      setResetBusy(false)
    }
  }

  const exportedDate =
    pending && !Number.isNaN(Date.parse(pending.exportedAt))
      ? exportedDateFormat.format(new Date(pending.exportedAt))
      : null

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      {/* Export */}
      <div className="grid grid-cols-1 gap-2">
        <button
          type="button"
          onClick={() => void onExportJSON()}
          className="w-full rounded-xl bg-accent-soft px-3 py-2.5 text-left text-sm font-semibold text-accent-dark transition-colors active:bg-accent active:text-white dark:bg-accent/15 dark:text-accent dark:active:bg-accent dark:active:text-white"
        >
          ⬇ {fr.data.exportJson}
        </button>
        <button
          type="button"
          onClick={() => void onExportCSV()}
          className="w-full rounded-xl bg-neutral-100 px-3 py-2.5 text-left text-sm font-semibold text-neutral-700 transition-colors active:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:active:bg-neutral-700"
        >
          ⬇ {fr.data.exportCsv}
        </button>
      </div>
      <p className="mt-2 text-xs text-neutral-400 dark:text-neutral-500">{fr.data.exportHint}</p>

      <div className="my-3 border-t border-neutral-100 dark:border-neutral-800" />

      {/* Import */}
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => void onFileChange(e)}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="w-full rounded-xl bg-neutral-100 px-3 py-2.5 text-left text-sm font-semibold text-neutral-700 transition-colors active:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:active:bg-neutral-700"
      >
        ⬆ {fr.data.importBtn}
      </button>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
          {success}
        </p>
      )}

      {pending && (
        <div className="mt-3 space-y-3 rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800/60">
          <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            {fr.data.importReview}
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {pending.groups.length > 0 && `${fr.data.groupsCount(pending.groups.length)} · `}
            {fr.data.sectionsCount(pending.sections.length)} ·{' '}
            {fr.data.entriesCount(pending.entries.length)}
            {exportedDate && ` · ${fr.data.exportedAt} ${exportedDate}`}
          </p>

          <fieldset className="space-y-2">
            <legend className="mb-1 text-xs font-medium text-neutral-600 dark:text-neutral-300">
              {fr.data.modeLabel}
            </legend>
            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="radio"
                name="import-mode"
                className="mt-0.5 accent-accent"
                checked={mode === 'merge'}
                onChange={() => setMode('merge')}
              />
              <span>
                <span className="block text-sm font-medium text-neutral-800 dark:text-neutral-100">
                  {fr.data.modeMerge}
                </span>
                <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                  {fr.data.modeMergeHint}
                </span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="radio"
                name="import-mode"
                className="mt-0.5 accent-accent"
                checked={mode === 'replace'}
                onChange={() => setMode('replace')}
              />
              <span>
                <span className="block text-sm font-medium text-neutral-800 dark:text-neutral-100">
                  {fr.data.modeReplace}
                </span>
                <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                  {fr.data.modeReplaceHint}
                </span>
              </span>
            </label>
          </fieldset>

          {mode === 'replace' && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-300">
              ⚠️ {fr.data.replaceWarning}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => setPending(null)}
              className="flex-1 rounded-xl border border-neutral-200 py-2 text-sm font-semibold text-neutral-600 transition-colors active:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-300 dark:active:bg-neutral-700"
            >
              {fr.common.cancel}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void onConfirmImport()}
              className={`flex-1 rounded-xl py-2 text-sm font-semibold text-white transition-colors disabled:opacity-50 ${
                mode === 'replace' ? 'bg-red-600 hover:bg-red-500' : 'bg-accent hover:bg-accent-dark'
              }`}
            >
              {fr.data.importConfirm}
            </button>
          </div>
        </div>
      )}

      <div className="my-3 border-t border-neutral-100 dark:border-neutral-800" />

      {/* Réinitialisation (danger zone) */}
      <button
        type="button"
        onClick={() => setResetConfirm(true)}
        className="w-full rounded-xl border border-red-200 px-3 py-2.5 text-left text-sm font-semibold text-red-700 transition-colors active:bg-red-50 dark:border-red-900/60 dark:text-red-300 dark:active:bg-red-900/20"
      >
        🗑 {fr.data.resetBtn}
      </button>
      <p className="mt-2 text-xs text-neutral-400 dark:text-neutral-500">{fr.data.resetHint}</p>

      {resetConfirm && (
        <div className="mt-3 space-y-3 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/60 dark:bg-red-900/20">
          <p className="text-sm font-semibold text-red-800 dark:text-red-200">
            {fr.data.resetConfirmTitle}
          </p>
          <p className="text-xs text-red-700 dark:text-red-300">{fr.data.resetConfirmText}</p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={resetBusy}
              onClick={() => setResetConfirm(false)}
              className="flex-1 rounded-xl border border-neutral-200 py-2 text-sm font-semibold text-neutral-600 transition-colors active:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-300 dark:active:bg-neutral-700"
            >
              {fr.common.cancel}
            </button>
            <button
              type="button"
              disabled={resetBusy}
              onClick={() => void onConfirmReset()}
              className="flex-1 rounded-xl bg-red-600 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-500 disabled:opacity-50"
            >
              {fr.data.resetConfirmBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
