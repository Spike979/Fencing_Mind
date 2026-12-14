import { Activity, Check, Pause, Play, Square } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ErrorText, Modal } from '../components/controls'
import { writeSession } from '../data/db'
import type { TrainingSession } from '../data/model'
import type { MovementAudio } from './movement-audio'
import type { MovementEngine } from './movement-engine'
import { signalColors } from './movement-model'
import { formatClock, MovementStats } from './MovementStats'
import { useWakeLock } from './use-wake-lock'
import './movement-session.css'

export interface ActiveMovementSession {
  id: string
  engine: MovementEngine
  audio?: MovementAudio
  presetName?: string
}

const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium', timeStyle: 'short' })
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export function MovementSession({ session, onClose }: {
  session: ActiveMovementSession
  onClose: () => void
}) {
  const { engine, audio } = session
  const [frame, setFrame] = useState(() => engine.frame(performance.now()))
  const [backgroundPause, setBackgroundPause] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [result, setResult] = useState<TrainingSession>()
  const [storage, setStorage] = useState<'saving' | 'saved' | 'failed'>('saving')
  const dialog = useRef<HTMLDialogElement>(null)
  const complete = frame.phase === 'complete'
  const wakeUnavailable = useWakeLock(!complete)

  useLayoutEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => { element?.close() }
  }, [])

  useLayoutEffect(() => {
    const target = complete ? '.session-summary h1' : '.session-actions button'
    dialog.current?.querySelector<HTMLElement>(target)?.focus({ preventScroll: true })
  }, [complete, frame.paused])

  async function persist(record: TrainingSession) {
    setStorage('saving')
    try {
      await writeSession(record)
      setStorage('saved')
    } catch {
      setStorage('failed')
    }
  }

  useEffect(() => {
    if (frame.paused || frame.phase === 'complete') return
    const timer = window.setTimeout(() => {
      const now = performance.now()
      const cues = engine.tick(now)
      const next = engine.frame(now)
      setFrame(next)
      audio?.play(cues)
      if (next.phase === 'complete') {
        const { elapsedMs, ...details } = engine.result()
        const record: TrainingSession = {
          id: session.id,
          module: 'reakcje-ruchowe',
          completedAt: Date.now(),
          elapsedMs,
          metrics: {},
          movement: { ...details, presetName: session.presetName },
        }
        setResult(record)
        void persist(record)
      }
    }, Math.max(0, Math.ceil(frame.nextUpdateAt - performance.now())))
    return () => window.clearTimeout(timer)
  }, [audio, engine, frame, session])

  useEffect(() => {
    if (complete) return
    function onHidden() {
      const now = performance.now()
      if (!engine.frame(now).paused) setBackgroundPause(true)
      engine.pause(now)
      audio?.silence()
      setFrame(engine.frame(now))
    }
    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') onHidden()
    }
    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', onHidden)
    window.addEventListener('beforeunload', beforeUnload)
    onVisibilityChange()
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', onHidden)
      window.removeEventListener('beforeunload', beforeUnload)
    }
  }, [audio, complete, engine])

  function pause() {
    const now = performance.now()
    engine.pause(now)
    audio?.silence()
    setFrame(engine.frame(now))
  }

  function resume() {
    const now = performance.now()
    audio?.unlock()
    engine.resume(now)
    setBackgroundPause(false)
    setFrame(engine.frame(now))
  }

  const round = `Runda ${frame.round}/${engine.config.roundCount}`
  const signal = signalColors[frame.color]
  const exercise = engine.config.colors[frame.color].exercise.name.trim()
  const runningRound = frame.phase === 'round' && !frame.paused
  const title = complete ? 'Trening ukończony' : frame.paused ? 'Pauza' : frame.phase === 'rest' ? 'Przerwa' : 'Reakcje ruchowe'
  const keepAwakeHint = isIOS
    ? 'Aby wydłużyć czas pracy ekranu, wybierz Ustawienia → Ekran i jasność → Autoblokada.'
    : 'Aby ekran pozostał aktywny, wydłuż czas jego wygaszania w ustawieniach telefonu.'

  return createPortal(
    <dialog ref={dialog} className="movement-session" aria-labelledby="movement-session-title"
      data-phase={runningRound ? 'signal' : frame.paused ? 'paused' : frame.phase}
      style={runningRound ? { backgroundColor: signal.hex } : undefined}
      onCancel={(event) => {
        event.preventDefault()
        if (complete && storage !== 'saving') onClose()
        else if (!complete && !frame.paused) pause()
      }}>
      {result?.movement ? (
        <section className="session-summary">
          <div className="summary-mark"><Check size={30} aria-hidden="true" /></div>
          <h1 id="movement-session-title" tabIndex={-1}>{title}</h1>
          <time dateTime={new Date(result.completedAt).toISOString()}>{dateFormat.format(result.completedAt)}</time>
          <MovementStats details={result.movement} elapsedMs={result.elapsedMs} />
          {storage === 'saving' && <p role="status">Zapisywanie historii…</p>}
          {storage === 'failed' && <>
            <ErrorText>Nie udało się zapisać sesji w historii.</ErrorText>
            <button type="button" className="secondary-button" onClick={() => void persist(result)}>Ponów zapis</button>
          </>}
          <div className="summary-actions">
            <button type="button" className="secondary-button" onClick={onClose} disabled={storage === 'saving'}>Wróć do konfiguracji</button>
            <a className="primary-button" href="#/historia" aria-disabled={storage === 'saving'}
              onClick={(event) => { if (storage === 'saving') event.preventDefault() }}>Historia treningów</a>
          </div>
        </section>
      ) : (
        <div className="session-layout">
          <header className="session-header">
            <span>{frame.phase === 'rest' ? `Po rundzie ${frame.round}/${engine.config.roundCount}` : round}</span>
            {frame.phase === 'round' && <span className="round-clock" role="timer" aria-label="Czas do końca rundy">{formatClock(frame.secondsLeft)}</span>}
          </header>
          {runningRound ? (
            <div className="session-center signal-copy" aria-live="polite">
              <h1 id="movement-session-title" className="sr-only">{title}</h1>
              <p>{signal.label}</p>
              {engine.config.showExercise && <strong>{exercise}</strong>}
            </div>
          ) : (
            <div className="session-center phase-copy">
              {frame.paused && <Pause size={28} aria-hidden="true" />}
              {!frame.paused && <Activity size={26} aria-hidden="true" />}
              <h1 id="movement-session-title">{title}</h1>
              {frame.phase === 'rest' && <div className="rest-clock" role="timer" aria-label="Czas do końca przerwy">{formatClock(frame.secondsLeft)}</div>}
              {frame.phase === 'rest' && <p>Następna: runda {frame.round + 1}/{engine.config.roundCount}</p>}
              {frame.paused && backgroundPause && <p>Trening wstrzymano po przejściu aplikacji w tło.</p>}
            </div>
          )}
          <footer className="session-footer">
            <div className="session-actions">
              {frame.paused ? (
                <>
                  <button type="button" className="primary-button" onClick={resume}><Play size={18} aria-hidden="true" /> Wznów</button>
                  <button type="button" className="secondary-button" onClick={() => setConfirm(true)}><Square size={16} aria-hidden="true" /> Zakończ</button>
                </>
              ) : (
                <button type="button" className="session-pause secondary-button" onClick={pause}><Pause size={18} aria-hidden="true" /> Pauza</button>
              )}
            </div>
            {wakeUnavailable && <p className="wake-hint" role="status">{keepAwakeHint}</p>}
          </footer>
        </div>
      )}
      {confirm && (
        <Modal title="Zakończyć trening?" onClose={() => setConfirm(false)}>
          <p>Przerwiesz bieżącą sesję. Jej przebieg zostanie odrzucony.</p>
          <div className="preset-actions">
            <button type="button" className="secondary-button" onClick={() => setConfirm(false)}>Anuluj</button>
            <button type="button" className="danger-button" onClick={onClose}>Zakończ trening</button>
          </div>
        </Modal>
      )}
    </dialog>,
    document.body,
  )
}
