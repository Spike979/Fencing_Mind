import { Check, Play, Square } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { ErrorText, Modal } from '../components/controls'
import { playRankingReward, RankingReward } from '../components/RankingReward'
import { writeSession } from '../data/db'
import type { TrainingSession } from '../data/model'
import type { MovementAudio } from './movement-audio'
import { signalColors } from './movement-model'
import type { ReactionEngine } from './reaction-engine'
import { medalPlace, type RankingPlacement } from './ranking-model'
import { ReactionStats } from './ReactionStats'
import { useWakeLock } from './use-wake-lock'
import { watchSessionVisibility } from './session-visibility'
import type { TrainingNavigation } from './training-navigation'
import './reaction-session.css'

export interface ActiveReactionSession {
  id: string
  engine: ReactionEngine
  audio?: MovementAudio
  rewardAudio?: MovementAudio
  navigation?: TrainingNavigation
}

export function ReactionSession({ session, onClose }: { session: ActiveReactionSession; onClose: () => void }) {
  const { engine, audio, rewardAudio, navigation } = session
  const [frame, setFrame] = useState(() => engine.frame())
  const [confirm, setConfirm] = useState(false)
  const [record, setRecord] = useState<TrainingSession>()
  const [placement, setPlacement] = useState<RankingPlacement>()
  const [storage, setStorage] = useState<'saving' | 'saved' | 'failed'>('saving')
  const dialog = useRef<HTMLDialogElement>(null)
  const paused = frame.phase === 'paused'
  const complete = frame.phase === 'complete'
  const movement = engine.options.mode === 'stop-movement'
  const goNoGo = engine.options.mode === 'go-no-go'
  const modeName = goNoGo ? 'GO / NO-GO' : movement ? 'Stop-Signal · ruchowy' : 'Stop-Signal · ekranowy'
  const wakeUnavailable = useWakeLock(movement && !complete)

  useLayoutEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => { element?.close() }
  }, [])

  useLayoutEffect(() => navigation?.subscribe(() => {
    setFrame(engine.pause(performance.now()))
    setConfirm(true)
  }), [engine, navigation])

  useLayoutEffect(() => {
    const element = dialog.current
    if (complete) element?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
    else if (!movement && !paused) element?.querySelector<HTMLButtonElement>('.reaction-pad')?.focus({ preventScroll: true })
  }, [complete, movement, paused])

  async function persist(completed: TrainingSession) {
    setStorage('saving')
    try {
      const ranked = await writeSession(completed)
      setPlacement(ranked)
      setStorage('saved')
      if (goNoGo && document.visibilityState === 'visible') {
        const place = medalPlace(ranked)
        if (place && rewardAudio) playRankingReward(rewardAudio, place)
        else audio?.play(['session-end'])
      }
    } catch {
      setStorage('failed')
    }
  }

  useEffect(() => {
    if (paused || complete) return
    let raf = 0
    const timeout = window.setTimeout(() => {
      raf = requestAnimationFrame(() => {
        if (document.visibilityState === 'hidden') {
          setFrame(engine.pause(performance.now()))
          return
        }
        const next = engine.advance(performance.now())
        if (next.phase !== 'complete') {
          flushSync(() => setFrame(next))
          if (next.signal && next.signal !== frame.signal) engine.stampPresentation(performance.now())
          return
        }
        const { elapsedMs, details } = engine.result()
        navigation?.finish()
        const options = engine.options
        const completed: TrainingSession = {
          id: session.id,
          module: goNoGo ? 'go-no-go' : 'stop-signal',
          completedAt: Date.now(),
          elapsedMs,
          metrics: {},
          reaction: details,
          ...(options.mode === 'go-no-go' ? {
            goRanking: { difficulty: options.difficulty, trials: options.trials, yellow: options.yellow },
          } : {}),
        }
        setFrame(next)
        setRecord(completed)
        if (!goNoGo) audio?.play(['session-end'])
        if (!movement) void persist(completed)
      })
    }, Math.max(0, Math.ceil(engine.frame().nextAt - performance.now())))
    return () => {
      window.clearTimeout(timeout)
      cancelAnimationFrame(raf)
    }
  }, [audio, complete, engine, frame, goNoGo, movement, navigation, paused, session.id])

  useEffect(() => {
    if (complete) return
    function onHidden() {
      audio?.silence()
      rewardAudio?.silence()
      setFrame(engine.pause(performance.now()))
    }
    function beforeUnload(event: BeforeUnloadEvent) {
      if (navigation && !navigation.isActive()) return
      event.preventDefault()
      event.returnValue = true
    }
    const unwatch = watchSessionVisibility(document, window, onHidden)
    window.addEventListener('beforeunload', beforeUnload)
    return () => {
      unwatch()
      window.removeEventListener('beforeunload', beforeUnload)
    }
  }, [audio, complete, engine, navigation, rewardAudio])

  function requestEnd() {
    setFrame(engine.pause(performance.now()))
    setConfirm(true)
  }

  function resume() {
    audio?.unlock()
    rewardAudio?.unlock()
    setFrame(engine.resume(performance.now()))
  }

  function cancelEnd() {
    navigation?.cancel()
    setConfirm(false)
  }

  function confirmEnd() {
    navigation?.leave()
    onClose()
  }

  function respond(timestamp: number) {
    const now = performance.now()
    if (timestamp > 0 && timestamp <= now) engine.respond(timestamp)
    else if (goNoGo) engine.respond(now)
  }

  const label = frame.signal === 'green' ? 'GO' : frame.signal ? goNoGo ? 'NO-GO' : 'STOP' : ''
  const stimulus = frame.signal ? { backgroundColor: signalColors[frame.signal].hex } : undefined

  return createPortal(
    <dialog ref={dialog} className="movement-session reaction-session fm-theme" aria-labelledby="reaction-session-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!complete) requestEnd()
        else if (movement || storage !== 'saving') onClose()
      }}>
      {record?.reaction ? (
        <section className="session-summary reaction-summary">
          <div className="summary-mark"><Check size={30} aria-hidden="true" /></div>
          <h1 id="reaction-session-title" tabIndex={-1}>Trening ukończony</h1>
          <p>{modeName} · {engine.options.trials} prób</p>
          <ReactionStats details={record.reaction} />
          {goNoGo && <RankingReward placement={placement} />}
          {!movement && storage === 'saving' && <p role="status">Zapisywanie historii…</p>}
          {!movement && storage === 'failed' && <>
            <ErrorText>Nie udało się zapisać sesji w historii.</ErrorText>
            <button type="button" className="secondary-button" onClick={() => void persist(record)}>Ponów zapis</button>
          </>}
          <div className="summary-actions">
            <button type="button" className="secondary-button" onClick={onClose}
              disabled={!movement && storage === 'saving'}>Wróć do konfiguracji</button>
            {!movement && <a className="primary-button" href="#/historia" aria-disabled={storage === 'saving'}
              onClick={(event) => { if (storage === 'saving') event.preventDefault() }}>Historia treningów</a>}
          </div>
        </section>
      ) : (
        <div className="session-layout reaction-layout">
          <header className="session-header">
            <h1 id="reaction-session-title">{modeName}</h1>
            <span>Próba {frame.index}/{engine.options.trials}</span>
          </header>
          {paused ? (
            <div className="session-center phase-copy">
              <h2>Trening wstrzymany</h2>
              <p>Wznów, aby zacząć bieżącą próbę od początku.</p>
            </div>
          ) : movement ? (
            <div className="reaction-pad" data-signal={frame.signal} style={stimulus} aria-live="polite">{label}</div>
          ) : (
            <button className="reaction-pad" type="button" data-signal={frame.signal} style={stimulus}
              aria-label={label ? `Obszar reakcji · ${label}` : 'Obszar reakcji'}
              onPointerDown={(event) => {
                if (event.isPrimary && event.button === 0) respond(event.timeStamp)
              }}
              onClick={(event) => { if (event.detail === 0) respond(event.timeStamp) }}>{label}</button>
          )}
          <footer className="session-footer">
            <div className="session-actions">
              {paused && <button className="primary-button" type="button" onClick={resume}><Play size={18} aria-hidden="true" /> Wznów</button>}
              <button className="secondary-button" type="button" onClick={requestEnd}><Square size={16} aria-hidden="true" /> Zakończ</button>
            </div>
            {wakeUnavailable && <p className="wake-hint" role="status">Aby ekran pozostał aktywny, wydłuż czas jego wygaszania w ustawieniach telefonu.</p>}
          </footer>
        </div>
      )}
      {confirm && (
        <Modal title="Zakończyć trening?" onClose={cancelEnd}>
          <p>Dotychczasowy przebieg sesji zostanie odrzucony.</p>
          <div className="preset-actions">
            <button className="secondary-button" type="button" onClick={cancelEnd}>Anuluj</button>
            <button className="danger-button" type="button" onClick={confirmEnd}>Zakończ trening</button>
          </div>
        </Modal>
      )}
    </dialog>,
    document.body,
  )
}
