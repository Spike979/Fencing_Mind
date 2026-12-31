import { LogIn, LogOut, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { parseBackup, summarizeBackup, type BackupV1 } from '../data/backup'
import { exportBackup, importBackup, readWarmup, writeWarmup } from '../data/db'
import { validateWarmup, type WarmupCopy } from '../modules/warmup-plan'
import { languageOptions } from '../language'
import { ErrorText, Modal } from './controls'

const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium', timeStyle: 'short' })
const restoredNotice = 'Dane zostały pomyślnie przywrócone.'

export function BackupSettings({ onRestored }: { onRestored: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const noticeElement = useRef<HTMLParagraphElement>(null)
  const [preview, setPreview] = useState<{ backup: BackupV1; filename: string; warmupOnly?: WarmupCopy; currentWarmupPlans?: number; original?:WarmupCopy }>()
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState<'export' | 'read' | 'restore'>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const counts = preview && summarizeBackup(preview.backup)

  useEffect(() => {
    if (notice === restoredNotice) noticeElement.current?.focus()
  }, [notice])

  async function download() {
    setBusy('export')
    setNotice('')
    setError('')
    try {
      const backup = await exportBackup()
      const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `fencing-mind-${backup.exportedAt.slice(0, 10)}.json`
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
      setNotice('Kopia JSON została przekazana do pobrania.')
    } catch {
      setError('Nie udało się przygotować kopii z danych zapisanych na tym urządzeniu.')
    } finally {
      setBusy(undefined)
    }
  }

  async function inspect(file: File) {
    setPreview(undefined)
    setNotice('')
    setError('')
    setBusy('read')
    try {
      if (file.size > 20_000_000) throw new Error('Plik kopii jest za duży.')
      const buffer = await file.arrayBuffer().catch(() => { throw new Error('Nie udało się odczytać pliku.') })
      let text: string
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(buffer)
      } catch {
        throw new Error('Plik kopii musi być zapisany w kodowaniu UTF-8.')
      }
      const raw = JSON.parse(text.replace(/^\uFEFF/, ''))
      const existing = await readWarmup()
      if (raw?.format === 'fm.warmup/1') {
        const warmup = validateWarmup(raw)
        const backup = await exportBackup()
        setPreview({ backup: { ...backup, data: { ...backup.data, warmup } }, filename: file.name, warmupOnly: warmup, original:existing, currentWarmupPlans: existing.plany.length })
      } else setPreview({ backup: parseBackup(text), filename: file.name, original:existing, currentWarmupPlans: existing.plany.length })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Nie udało się sprawdzić kopii zapasowej.')
    } finally {
      setBusy(undefined)
    }
  }

  async function restore() {
    if (!preview || busy) return
    setBusy('restore')
    setError('')
    setNotice('')
    try {
      if (preview.warmupOnly) await writeWarmup(preview.warmupOnly,preview.original,true)
      else await importBackup(preview.backup,Date.now(),preview.original)
      setPreview(undefined)
      setNotice(restoredNotice)
      onRestored()
    } catch {
      setError('Nie udało się przywrócić kopii. Dotychczasowe dane pozostały na urządzeniu.')
    } finally {
      setConfirm(false)
      setBusy(undefined)
    }
  }

  return (
    <section className="panel" aria-labelledby="storage-title" data-preserve-on-update={preview || busy ? '' : undefined}>
      <h2 id="storage-title" className="flex items-center gap-2"><ShieldCheck size={20} aria-hidden="true" /> Dane na urządzeniu</h2>
      <p>Kopia JSON zawiera ustawienia, zestawy, rankingi, historię i Asystenta rozgrzewki. Możesz ją zachować lub przenieść dane na inne urządzenie.</p>
      <div className="preset-actions">
        <button className="secondary-button" type="button" disabled={Boolean(busy)} onClick={() => void download()}>
          <LogOut size={18} aria-hidden="true" /> Eksportuj dane
        </button>
        <button className="secondary-button" type="button" disabled={Boolean(busy)} onClick={() => input.current?.click()}>
          <LogIn className="-scale-x-100" size={18} aria-hidden="true" /> Importuj dane
        </button>
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (file) void inspect(file)
        }} />
      </div>
      {busy === 'read' && <p role="status">Sprawdzanie kopii zapasowej…</p>}
      <ErrorText>{error}</ErrorText>
      {notice && <p ref={noticeElement} className="preset-notice" role="status" tabIndex={-1}>{notice}</p>}
      {preview && counts && (
        <>
          <p className="preset-notice" role="status"><strong>Plik sprawdzony. Dane są gotowe do przywrócenia.</strong></p>
          <section className="backup-preview" aria-labelledby="backup-preview-title">
            <h3 id="backup-preview-title">Podgląd kopii zapasowej</h3>
            <p>{preview.filename} · <time dateTime={preview.backup.exportedAt}>{dateFormat.format(new Date(preview.backup.exportedAt))}</time></p>
            <dl className="backup-counts">
              {!preview.warmupOnly && <><div><dt>Grupy ustawień</dt><dd>{counts.settings}</dd></div>
              <div><dt>Zestawy</dt><dd>{counts.presets}</dd></div>
              <div><dt>Rekordy TOP 10</dt><dd>{counts.rankingEntries}</dd></div>
              <div><dt>Sesje w historii</dt><dd>{counts.sessions}</dd></div>
              {counts.archivedSessions > 0 && <div><dt>Sesje w archiwum kopii</dt><dd>{counts.archivedSessions}</dd></div>}</>}
              {preview.backup.data.warmup && <><div><dt>Rozgrzewki i zapisane plany</dt><dd>{counts.warmupPlans}</dd></div><div><dt>Własne ćwiczenia</dt><dd>{preview.backup.data.warmup.ćwiczenia.length}</dd></div><div><dt>Własne myśli</dt><dd>{preview.backup.data.warmup.myśli.length}</dd></div></>}
            </dl>
            {!preview.warmupOnly && counts.expiredSessions > 0 && <p>Sesje starsze niż 7 dni zostaną pominięte ({counts.expiredSessions}).</p>}
            {!preview.warmupOnly && <p>Forma językowa: {languageOptions.find(option => option.value === preview.backup.data.settings.language?.form)?.label ?? 'bez zmian (brak w kopii)'}</p>}
            {preview.backup.data.warmup ? <p>Zastąpi obecny zestaw danych Asystenta ({preview.currentWarmupPlans} zapisanych planów). Nagrania pozostają do przygotowania.</p> : <p>Kopia nie zawiera Asystenta — jego aktualne dane pozostaną bez zmian.</p>}
            <div className="preset-actions">
              <button type="button" className="primary-button" disabled={Boolean(busy)} onClick={() => setConfirm(true)}>
                Przywróć dane
              </button>
              <button type="button" className="secondary-button" disabled={Boolean(busy)} onClick={() => setPreview(undefined)}>
                Odrzuć plik
              </button>
            </div>
          </section>
        </>
      )}
      {confirm && (
        <Modal title="Zastąpić dane na urządzeniu?" onClose={() => { if (!busy) setConfirm(false) }}>
          <p>{preview?.warmupOnly ? 'Przywrócenie zastąpi wyłącznie dane Asystenta rozgrzewki.' : 'Przywrócenie zastąpi bieżące ustawienia, zestawy, rankingi, historię i archiwum zawartością tej kopii.'} Jeśli chcesz mieć możliwość powrotu, najpierw pobierz kopię obecnych danych.</p>
          {busy === 'restore' && <p role="status">Przywracanie danych…</p>}
          <div className="preset-actions">
            <button type="button" className="secondary-button" disabled={Boolean(busy)} onClick={() => setConfirm(false)}>Anuluj</button>
            <button type="button" className="danger-button" disabled={Boolean(busy)} onClick={() => void restore()}>
              Zastąp dane
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}
