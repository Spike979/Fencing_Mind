import { Play, Square } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ErrorText, Modal } from '../components/controls'
import { playRankingReward, RankingReward } from '../components/RankingReward'
import { createRecordId, writeSession } from '../data/db'
import type { TrainingSession } from '../data/model'
import type { MovementAudio } from './movement-audio'
import { medalPlace, type RankingPlacement } from './ranking-model'
import { formatSchulteTime, type SchulteSeries } from './schulte-engine'
import { watchSessionVisibility } from './session-visibility'
import './schulte.css'

function BoardTimer({ series, running }: { series: SchulteSeries; running: boolean }) {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setNow(performance.now()), 40)
    return () => window.clearInterval(timer)
  }, [running, series])
  return <span className="schulte-timer" role="timer" aria-label="Czas tablicy">{formatSchulteTime(series.timer(now) ?? 0)}</span>
}

export function SchulteSession({ series, audio, onClose }: {
  series: SchulteSeries
  audio?: MovementAudio
  onClose: () => void
}) {
  const [frame, setFrame] = useState(() => series.frame())
  const [confirm, setConfirm] = useState(false)
  const [wrongCell, setWrongCell] = useState<number>()
  const [record, setRecord] = useState<TrainingSession>()
  const [placement, setPlacement] = useState<RankingPlacement>()
  const [storage, setStorage] = useState<'saving' | 'saved' | 'failed'>('saving')
  const dialog = useRef<HTMLDialogElement>(null)
  const feedback = useRef<number>(undefined)
  const size = series.config.boardSize
  const count = series.config.boardCount
  const result = frame.phase === 'result' ? frame.results.at(-1) : undefined
  const seriesComplete = frame.results.length === count
  const paused = frame.phase === 'paused'

  useLayoutEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => { element?.close() }
  }, [])

  useLayoutEffect(() => {
    if (frame.phase === 'ready') {
      const now = performance.now()
      series.start(now)
      if (document.visibilityState === 'hidden') series.pause(now)
      setFrame(series.frame())
    } else if (frame.phase === 'result') {
      dialog.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
    }
  }, [frame.phase, series])

  useEffect(() => {
    const unwatch = watchSessionVisibility(document, window, () => {
      audio?.silence()
      series.pause(performance.now())
      setFrame(series.frame())
    })
    return () => {
      unwatch()
      window.clearTimeout(feedback.current)
    }
  }, [series, audio])

  async function persist(completed: TrainingSession) {
    setStorage('saving')
    try {
      const ranked = await writeSession(completed)
      setPlacement(ranked)
      setStorage('saved')
      if (document.visibilityState === 'visible') playRankingReward(audio, medalPlace(ranked))
    } catch {
      setStorage('failed')
    }
  }

  function tap(value: number, timestamp: number) {
    if (document.visibilityState === 'hidden') return
    const now = performance.now()
    const response = series.press(value, timestamp > 0 && timestamp <= now ? timestamp : now)
    if (response === 'ignored') return
    setFrame(series.frame())
    window.clearTimeout(feedback.current)
    setWrongCell(response === 'error' ? value : undefined)
    if (response === 'error') feedback.current = window.setTimeout(() => setWrongCell(undefined), 220)
    if (typeof response === 'string') return

    const completed = {
      id: createRecordId(),
      module: 'tablice-schultego' as const,
      completedAt: Date.now(),
      elapsedMs: response.elapsedMs,
      metrics: {},
      schulte: { size, errors: response.errors },
    }
    setRecord(completed)
    void persist(completed)
  }

  function requestEnd() {
    series.pause(performance.now())
    setFrame(series.frame())
    setConfirm(true)
  }

  function resume() {
    audio?.unlock()
    series.resume(performance.now())
    setFrame(series.frame())
  }

  function next() {
    if (!series.next()) return
    audio?.unlock()
    setPlacement(undefined)
    setRecord(undefined)
    setFrame(series.frame())
  }

  return createPortal(
    <dialog ref={dialog} className="movement-session schulte-session fm-theme" aria-labelledby="schulte-session-title"
      onCancel={(event) => {
        event.preventDefault()
        if (result && storage !== 'saving') onClose()
        else if (!result) requestEnd()
      }}>
      {result ? (
        <section className="session-summary schulte-summary">
          <h1 id="schulte-session-title" tabIndex={-1}>{seriesComplete && count === 3 ? 'Sesja ukończona' : 'Tablica ukończona'}</h1>
          <p>Tablica {size} × {size}{count === 3 ? ` · ${frame.boardNumber}/3` : ''}</p>
          <strong className="schulte-result-time">{formatSchulteTime(result.elapsedMs)}</strong>
          <p>Błędy {result.errors}</p>
          <RankingReward placement={placement} />
          {seriesComplete && count === 3 && (
            <dl className="movement-stats schulte-results">
              {frame.results.map((item, index) => (
                <div key={index}><dt>Tablica {index + 1}</dt><dd>{formatSchulteTime(item.elapsedMs)}</dd></div>
              ))}
              <div><dt>Średni czas</dt><dd>{formatSchulteTime(frame.results.reduce((sum, item) => sum + item.elapsedMs, 0) / count)}</dd></div>
            </dl>
          )}
          {storage === 'saving' && <p role="status">Zapisywanie wyniku…</p>}
          {storage === 'failed' && record && <>
            <ErrorText>Nie udało się zapisać wyniku.</ErrorText>
            <button className="secondary-button" type="button" onClick={() => void persist(record)}>Ponów zapis</button>
          </>}
          <div className="summary-actions">
            {seriesComplete
              ? <a className="primary-button" href="#/rankingi" aria-disabled={storage === 'saving'}
                  onClick={(event) => { if (storage === 'saving') event.preventDefault() }}>Zobacz TOP 10</a>
              : <button className="primary-button" type="button" disabled={storage !== 'saved'} onClick={next}>Następna tablica</button>}
            <button className="secondary-button" type="button" disabled={storage === 'saving'} onClick={onClose}>Wróć do konfiguracji</button>
          </div>
        </section>
      ) : (
        <div className="schulte-game">
          <header className="schulte-header">
            <h1 id="schulte-session-title">Tablica {size} × {size}{count === 3 ? ` · ${frame.boardNumber}/3` : ''}</h1>
            <p className="schulte-target">Znajdź <strong>{frame.expected}</strong></p>
            {series.config.showTimer && <BoardTimer series={series} running={frame.phase === 'playing'} />}
          </header>
          <div className="schulte-grid-slot">
            {paused ? (
              <div className="schulte-paused">
                <h2>Tablica wstrzymana</h2>
                <button className="primary-button" type="button" onClick={resume}><Play size={18} aria-hidden="true" /> Wznów</button>
              </div>
            ) : (
              <div className="schulte-grid" aria-label={`Tablica ${size} na ${size}`} role="group"
                style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
                {frame.cells.map((cell) => (
                  <button className="schulte-cell" type="button" key={cell} data-found={cell < frame.expected || undefined}
                    data-error={wrongCell === cell || undefined}
                    onPointerDown={(event) => { if (event.isPrimary && event.button === 0) tap(cell, event.timeStamp) }}
                    onClick={(event) => { if (event.detail === 0) tap(cell, event.timeStamp) }}>{cell}</button>
                ))}
              </div>
            )}
          </div>
          <footer className="schulte-footer">
            <span>Błędy {frame.errors}</span>
            <button className="secondary-button" type="button" onClick={requestEnd}><Square size={16} aria-hidden="true" /> Zakończ</button>
          </footer>
        </div>
      )}
      {confirm && (
        <Modal title="Zakończyć tablicę?" onClose={() => setConfirm(false)}>
          <p>Bieżąca próba zostanie przerwana.</p>
          <div className="preset-actions">
            <button className="secondary-button" type="button" onClick={() => setConfirm(false)}>Anuluj</button>
            <button className="danger-button" type="button" onClick={onClose}>Zakończ tablicę</button>
          </div>
        </Modal>
      )}
    </dialog>,
    document.body,
  )
}
